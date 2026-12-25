import { useEffect, useMemo, useState } from 'react';
import {
  AdminSubmission,
  DemoUser,
  PublishCategory,
  PublishDraft,
  ScreenId,
  VerificationStatus,
} from './types';
import { INITIAL_VEHICLES } from './data/vehicles';
import {
  createEmptyPublishDraft,
  createSeedAdminSubmission,
  VERACITY_TEXT_VERSION,
} from './data/catalogData';
import { computeVeracityDigest } from './utils/publishScoring';
import {
  buildPrivatePricingDossier,
  calculateStartingPrice,
  lockPricingDossierOnActivation,
  normalizeLegacyPricingDossier,
  resolveDraftOrientativePrice,
  sanitizeVehicleForPublicView,
} from './utils/auctionPricing';
import {
  clearSellerIntroRecord,
  getResumeSellerIntroStep,
  markSellerIntroCompleted,
  saveSellerIntroStep,
  SellerIntroStep,
  shouldShowSellerIntro,
} from './utils/sellerIntroStorage';
import { TopHeader } from './components/TopHeader';
import {
  countActiveHomeFilters,
  DEFAULT_HOME_FILTERS,
  HomeFiltersState,
} from './components/HomeFiltersSheet';
import { DemoSessionBar } from './components/DemoSessionBar';
import { BottomNav, NavTabId } from './components/BottomNav';
import { LoginPromptModal } from './components/LoginPromptModal';
import { VerificationGateModal } from './components/publish/VerificationGateModal';
import { HomeScreen } from './screens/HomeScreen';
import { FavoritesScreen } from './screens/FavoritesScreen';
import { SearchScreen } from './screens/SearchScreen';
import { VehicleDetailScreen } from './screens/VehicleDetailScreen';
import { BidsScreen } from './screens/BidsScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { LoginScreen } from './screens/LoginScreen';
import { PendingScreen } from './screens/PendingScreen';
import { CategorySelectionScreen } from './screens/publish/CategorySelectionScreen';
import { SellerIntroScreen } from './screens/publish/SellerIntroScreen';
import { PublishWizardScreen } from './screens/publish/PublishWizardScreen';
import { PublishSubmittedScreen } from './screens/publish/PublishSubmittedScreen';
import { AdminReviewScreen } from './screens/AdminReviewScreen';
import { AdminAdjudicationScreen } from './screens/AdminAdjudicationScreen';
import {
  ReceiptPortalUploadPayload,
  ReceiptPortalValidationState,
  ReceiptUploadPortalScreen,
} from './screens/ReceiptUploadPortalScreen';
import { AdjudicationCase } from './types/adjudication';
import { createInitialSeat131AdjudicationCase } from './data/adjudicationSeed';
import {
  buildReceiptPortalScopedContext,
  DEFAULT_MAX_RECEIPT_PDF_BYTES,
  migrateLegacyAdjudicationCase,
  receiveParticipantPdfReceipt,
  verifyFinalPriceIntegrity,
} from './utils/adjudicationEngine';

const STORAGE_USER_KEY = 'shitbid_proto_user_v1';
const STORAGE_FAVORITES_KEY = 'shitbid_proto_favorites_v1';
const STORAGE_DRAFT_KEY = 'shitbid_proto_draft_v1';
const STORAGE_SUBMISSIONS_KEY = 'shitbid_proto_submissions_v1';
const STORAGE_ADJUDICATION_LEGACY_KEY = 'shitbid_proto_adjudication_v2';
const STORAGE_ADJUDICATIONS_KEY = 'shitbid_proto_adjudications_v3';
const STORAGE_ADMIN_SESSION_KEY = 'shitbid_proto_admin_session_v1';

const DEFAULT_DEMO_USER: DemoUser = {
  email: 'usuario.demo@shitbid.es',
  displayName: 'Usuario Demo',
  keepSignedIn: true,
  verificationStatus: 'verified',
};

const PRIVATE_SCREENS: ScreenId[] = [
  'favorites',
  'publish',
  'publish-category',
  'publish-intro',
  'publish-wizard',
  'publish-submitted',
  'bids',
  'profile',
  'bid-pending',
];

type PendingIntent =
  | { type: 'navigate'; screen: ScreenId }
  | { type: 'favorite'; vehicleId: string }
  | { type: 'start-publish'; forceNew: boolean }
  | null;

function loadStoredUser(): DemoUser | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DemoUser>;
    if (parsed && typeof parsed.email === 'string') {
      const vStatus: VerificationStatus =
        parsed.verificationStatus === 'verified' ||
        parsed.verificationStatus === 'pending' ||
        parsed.verificationStatus === 'unverified'
          ? parsed.verificationStatus
          : 'verified';
      return {
        email: parsed.email,
        displayName: parsed.displayName || 'Usuario Demo',
        keepSignedIn: Boolean(parsed.keepSignedIn ?? true),
        verificationStatus: vStatus,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function loadStoredFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

function loadStoredDraft(): PublishDraft | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PublishDraft;
    if (parsed && typeof parsed.id === 'string') {
      const orientativePrice = resolveDraftOrientativePrice(parsed);
      return {
        ...parsed,
        orientativePrice,
        calculatedStartingPrice: calculateStartingPrice(orientativePrice),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function loadStoredSubmissions(): AdminSubmission[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_SUBMISSIONS_KEY);
    if (!raw) return [createSeedAdminSubmission()];
    const parsed = JSON.parse(raw) as AdminSubmission[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((sub) => {
        const normalizedDossier = sub.pricingDossier
          ? normalizeLegacyPricingDossier(sub.pricingDossier)
          : undefined;
        const orientativePrice =
          normalizedDossier?.orientativePrice ?? resolveDraftOrientativePrice(sub.draft);
        return {
          ...sub,
          pricingDossier: normalizedDossier,
          draft: {
            ...sub.draft,
            orientativePrice,
            calculatedStartingPrice:
              normalizedDossier?.startingPrice ??
              calculateStartingPrice(orientativePrice),
          },
        };
      });
    }
    return [createSeedAdminSubmission()];
  } catch {
    return [createSeedAdminSubmission()];
  }
}

function hasSubstantialDraftData(draft: PublishDraft | null): boolean {
  if (!draft) return false;
  return Boolean(
    draft.make ||
      draft.model ||
      draft.manufactureYear ||
      draft.mileageKm ||
      draft.descriptionGeneral ||
      draft.projectPhotos.length > 0 ||
      Object.values(draft.exteriorPhotos).some(Boolean)
  );
}

function loadStoredAdminSession(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_ADMIN_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Carga múltiples expedientes con migración controlada v2 -> v3 sin eliminar datos históricos.
 */
function loadStoredAdjudicationCases(): AdjudicationCase[] {
  try {
    const rawV3 = window.localStorage.getItem(STORAGE_ADJUDICATIONS_KEY);
    if (rawV3) {
      const parsed = JSON.parse(rawV3);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const migrated = parsed
          .map((item) => migrateLegacyAdjudicationCase(item))
          .filter((item): item is AdjudicationCase => item !== null);
        if (migrated.length > 0) {
          return migrated;
        }
      }
    }

    // Migración controlada desde la clave histórica v2 (un solo expediente)
    const rawLegacy = window.localStorage.getItem(
      STORAGE_ADJUDICATION_LEGACY_KEY
    );
    if (rawLegacy) {
      const parsedLegacy = JSON.parse(rawLegacy);
      const migratedLegacy = migrateLegacyAdjudicationCase(parsedLegacy);
      if (migratedLegacy) {
        return [migratedLegacy];
      }
    }

    return [createInitialSeat131AdjudicationCase()];
  } catch {
    return [createInitialSeat131AdjudicationCase()];
  }
}

function stripLargePdfBytesForQuotaFallback(
  cases: AdjudicationCase[]
): AdjudicationCase[] {
  const MAX_PERSIST_DATA_URL_LEN = 250_000;
  return cases.map((c) => ({
    ...c,
    buyer: {
      ...c.buyer,
      receiptUploads: c.buyer.receiptUploads.map((u) =>
        u.pdfDataUrl.length > MAX_PERSIST_DATA_URL_LEN
          ? { ...u, pdfDataUrl: '', sessionOnlyBytes: true }
          : u
      ),
    },
    seller: {
      ...c.seller,
      receiptUploads: c.seller.receiptUploads.map((u) =>
        u.pdfDataUrl.length > MAX_PERSIST_DATA_URL_LEN
          ? { ...u, pdfDataUrl: '', sessionOnlyBytes: true }
          : u
      ),
    },
  }));
}

export default function App() {
  const [user, setUser] = useState<DemoUser | null>(() => loadStoredUser());
  const [isAdminSession, setIsAdminSession] = useState<boolean>(() =>
    loadStoredAdminSession()
  );
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    loadStoredFavorites()
  );
  const [publishDraft, setPublishDraft] = useState<PublishDraft | null>(() =>
    loadStoredDraft()
  );
  const [submissions, setSubmissions] = useState<AdminSubmission[]>(() =>
    loadStoredSubmissions()
  );
  const [adjudicationCases, setAdjudicationCases] = useState<
    AdjudicationCase[]
  >(() => loadStoredAdjudicationCases());
  const [activeAdjudicationId, setActiveAdjudicationId] = useState<string>(
    () => loadStoredAdjudicationCases()[0]?.id ?? 'SB-2026-00125'
  );
  const [storageQuotaWarning, setStorageQuotaWarning] = useState<string | null>(
    null
  );
  const [activeReceiptToken, setActiveReceiptToken] = useState<string | null>(
    null
  );
  const [editingSubmissionId, setEditingSubmissionId] = useState<string | null>(
    null
  );
  const [lastSubmittedId, setLastSubmittedId] = useState<string | null>(null);

  const initialSharedVehicleId = (() => {
    try {
      const param = new URLSearchParams(window.location.search).get('vehiculo');
      if (param && INITIAL_VEHICLES.some((v) => v.id === param)) {
        return param;
      }
    } catch {
      // Ignorar si no hay acceso a location.search
    }
    return null;
  })();

  const [activeScreen, setActiveScreen] = useState<ScreenId>(
    initialSharedVehicleId ? 'vehicle-detail' : 'home'
  );
  const [previousScreen, setPreviousScreen] = useState<ScreenId>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [homeFilters, setHomeFilters] =
    useState<HomeFiltersState>(DEFAULT_HOME_FILTERS);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    initialSharedVehicleId ?? INITIAL_VEHICLES[0].id
  );

  const [authModalReason, setAuthModalReason] = useState<string | null>(null);
  const [pendingIntent, setPendingIntent] = useState<PendingIntent>(null);
  const [showVerificationGate, setShowVerificationGate] = useState(false);
  const [pendingPublishForceNew, setPendingPublishForceNew] = useState(false);

  const [remainingByVehicle, setRemainingByVehicle] = useState<
    Record<string, number>
  >(() => {
    const initial: Record<string, number> = {};
    for (const vehicle of INITIAL_VEHICLES) {
      initial[vehicle.id] =
        vehicle.auctionStatus === 'upcoming'
          ? vehicle.startsInSeconds ?? vehicle.initialRemainingSeconds
          : vehicle.initialRemainingSeconds;
    }
    return initial;
  });

  const isAuthenticated = user !== null;

  // Cuenta atrás funcional en directo cada segundo
  useEffect(() => {
    const interval = window.setInterval(() => {
      setRemainingByVehicle((prev) => {
        const next: Record<string, number> = {};
        for (const key of Object.keys(prev)) {
          next[key] = prev[key] > 0 ? prev[key] - 1 : 0;
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, []);

  // Sincronizar enlace directo ?vehiculo=<id> al abrir o salir de una ficha
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (activeScreen === 'vehicle-detail' && selectedVehicleId) {
        if (url.searchParams.get('vehiculo') !== selectedVehicleId) {
          url.searchParams.set('vehiculo', selectedVehicleId);
          window.history.replaceState({}, '', url.toString());
        }
      } else if (url.searchParams.has('vehiculo')) {
        url.searchParams.delete('vehiculo');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // Ignorar errores de historial en entornos restringidos
    }
  }, [activeScreen, selectedVehicleId]);

  // Persistencia local simulada para usuario
  useEffect(() => {
    try {
      if (user && user.keepSignedIn) {
        window.localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
      } else {
        window.localStorage.removeItem(STORAGE_USER_KEY);
      }
    } catch {
      // Ignorar errores de almacenamiento local
    }
  }, [user]);

  // Persistencia local simulada para favoritos
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_FAVORITES_KEY,
        JSON.stringify(favoriteIds)
      );
    } catch {
      // Ignorar errores de almacenamiento local
    }
  }, [favoriteIds]);

  // Persistencia local simulada para borrador
  useEffect(() => {
    try {
      if (publishDraft) {
        window.localStorage.setItem(
          STORAGE_DRAFT_KEY,
          JSON.stringify(publishDraft)
        );
      } else {
        window.localStorage.removeItem(STORAGE_DRAFT_KEY);
      }
    } catch {
      // Ignorar límite de cuota si hay fotos grandes en base64
    }
  }, [publishDraft]);

  // Persistencia local simulada para bandeja de revisión administrativa
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_SUBMISSIONS_KEY,
        JSON.stringify(submissions)
      );
    } catch {
      // Ignorar límite de cuota si hay fotos grandes en base64
    }
  }, [submissions]);

  // Persistencia local simulada para sesión admin demo
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_ADMIN_SESSION_KEY,
        isAdminSession ? 'true' : 'false'
      );
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, [isAdminSession]);

  // Persistencia local multi-expediente con protección ante cuota excedida por PDFs pesados
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_ADJUDICATIONS_KEY,
        JSON.stringify(adjudicationCases)
      );
      setStorageQuotaWarning(null);
    } catch {
      try {
        const lightCopy = stripLargePdfBytesForQuotaFallback(adjudicationCases);
        window.localStorage.setItem(
          STORAGE_ADJUDICATIONS_KEY,
          JSON.stringify(lightCopy)
        );
        setStorageQuotaWarning(
          'Aviso de almacenamiento local: los PDFs grandes se mantienen en la memoria de esta sesión porque se alcanzó la cuota de localStorage del navegador (~5 MB). Los metadatos y el historial siguen guardados; en producción los archivos se almacenan en servidor privado.'
        );
      } catch {
        setStorageQuotaWarning(
          'Aviso de almacenamiento local: no se pudo guardar el estado en localStorage por límite de cuota del navegador. Los cambios permanecen activos en memoria durante esta sesión.'
        );
      }
    }
  }, [adjudicationCases]);

  const activeAdjudicationCase = useMemo(
    () =>
      adjudicationCases.find((c) => c.id === activeAdjudicationId) ??
      adjudicationCases[0] ??
      createInitialSeat131AdjudicationCase(),
    [adjudicationCases, activeAdjudicationId]
  );

  const handleUpdateAdjudicationCase = (next: AdjudicationCase) => {
    setAdjudicationCases((prev) =>
      prev.map((item) => {
        if (item.id !== next.id) return item;
        // Garantía de inmutabilidad de finalPrice tras cierre de subasta
        if (
          item.finalPrice !== next.finalPrice ||
          !verifyFinalPriceIntegrity(next)
        ) {
          return item;
        }
        return next;
      })
    );
  };

  const handleAddAdjudicationCase = (next: AdjudicationCase) => {
    setAdjudicationCases((prev) => {
      if (
        prev.some(
          (c) =>
            c.auctionId.trim().toLowerCase() ===
            next.auctionId.trim().toLowerCase()
        )
      ) {
        return prev;
      }
      return [next, ...prev];
    });
    setActiveAdjudicationId(next.id);
  };

  const receiptPortalResolution = useMemo((): {
    dossierId: string | null;
    portalState: ReceiptPortalValidationState;
  } => {
    const token = (activeReceiptToken ?? '').trim();
    if (!token) {
      return {
        dossierId: null,
        portalState: {
          valid: false,
          code: 'TOKEN_INVALID',
          reason: 'Enlace de carga inválido o incompleto.',
        },
      };
    }

    for (const c of adjudicationCases) {
      if (
        c.buyer.uploadToken.token === token ||
        c.seller.uploadToken.token === token
      ) {
        return {
          dossierId: c.id,
          portalState: buildReceiptPortalScopedContext(c, token),
        };
      }
    }

    return {
      dossierId: null,
      portalState: {
        valid: false,
        code: 'TOKEN_INVALID',
        reason:
          'Enlace no reconocido o manipulado: no coincide con ningún pago autorizado en los expedientes.',
      },
    };
  }, [adjudicationCases, activeReceiptToken]);

  const handlePortalSubmitReceipt = (payload: ReceiptPortalUploadPayload) => {
    const token = (activeReceiptToken ?? '').trim();
    const targetDossier = adjudicationCases.find(
      (c) => c.id === receiptPortalResolution.dossierId
    );
    if (!targetDossier || !token) {
      return {
        ok: false as const,
        code: 'TOKEN_INVALID',
        error: 'Enlace no válido o expediente no encontrado.',
      };
    }
    const result = receiveParticipantPdfReceipt({
      dossier: targetDossier,
      token,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      bytes: payload.bytes,
      maxBytes: DEFAULT_MAX_RECEIPT_PDF_BYTES,
      attemptedCaseId: payload.attemptedCaseId,
      attemptedRole: payload.attemptedRole,
    });
    if (!result.ok) {
      return {
        ok: false as const,
        code: result.code,
        error: result.error,
      };
    }
    handleUpdateAdjudicationCase(result.dossier);
    return {
      ok: true as const,
      upload: result.upload,
    };
  };

  const navigateTo = (target: ScreenId) => {
    setPreviousScreen(activeScreen);
    setActiveScreen(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const goHome = () => {
    if (activeScreen === 'home') return;
    setActiveScreen('home');
    setPreviousScreen('home');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const requireAuth = (reason: string, intent: PendingIntent) => {
    setAuthModalReason(reason);
    setPendingIntent(intent);
  };

  const enterPublishFlow = (currentUser: DemoUser, forceNew: boolean) => {
    if (currentUser.verificationStatus !== 'verified') {
      setPendingPublishForceNew(forceNew);
      setShowVerificationGate(true);
      return;
    }

    if (forceNew || !publishDraft) {
      setEditingSubmissionId(null);
      setPublishDraft(createEmptyPublishDraft(null));
      navigateTo('publish-category');
      return;
    }

    if (publishDraft.category) {
      const needsIntro = shouldShowSellerIntro(publishDraft, {
        isEditingExistingSubmission: editingSubmissionId !== null,
        hasSubstantialData: hasSubstantialDraftData(publishDraft),
      });
      navigateTo(needsIntro ? 'publish-intro' : 'publish-wizard');
    } else {
      navigateTo('publish-category');
    }
  };

  const applyPendingIntent = (loggedUser: DemoUser) => {
    const intent = pendingIntent;
    setPendingIntent(null);
    setAuthModalReason(null);

    if (!intent) {
      if (activeScreen === 'login') {
        setActiveScreen('home');
      }
      return;
    }

    if (intent.type === 'favorite') {
      setFavoriteIds((prev) =>
        prev.includes(intent.vehicleId) ? prev : [...prev, intent.vehicleId]
      );
      if (activeScreen === 'login') {
        setActiveScreen(previousScreen === 'login' ? 'home' : previousScreen);
      }
      return;
    }

    if (intent.type === 'start-publish') {
      enterPublishFlow(loggedUser, intent.forceNew);
      return;
    }

    if (intent.type === 'navigate') {
      setActiveScreen(intent.screen);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleToggleFavorite = (vehicleId: string) => {
    if (!isAuthenticated) {
      requireAuth(
        'Inicia sesión para guardar vehículos en tus favoritos y consultarlos cuando quieras.',
        { type: 'favorite', vehicleId }
      );
      return;
    }

    setFavoriteIds((prev) =>
      prev.includes(vehicleId)
        ? prev.filter((id) => id !== vehicleId)
        : [...prev, vehicleId]
    );
  };

  const handleAddVehicleAction = (forceNew: boolean) => {
    if (!user) {
      requireAuth(
        'Inicia sesión con una cuenta verificada para poder publicar un vehículo en SHITBID AUTOSUBASTAS.',
        { type: 'start-publish', forceNew }
      );
      return;
    }
    enterPublishFlow(user, forceNew);
  };

  const handleSelectNavTab = (tab: NavTabId) => {
    if (tab === 'home') {
      if (activeScreen === 'home') return;
      goHome();
      return;
    }

    if (tab === 'publish') {
      if (
        activeScreen === 'publish-category' ||
        activeScreen === 'publish-intro' ||
        activeScreen === 'publish-wizard'
      ) {
        return;
      }
      handleAddVehicleAction(false);
      return;
    }

    if (!isAuthenticated) {
      const reasons: Record<Exclude<NavTabId, 'home' | 'publish'>, string> = {
        favorites:
          'Inicia sesión para ver y gestionar tu lista de vehículos favoritos.',
        bids: 'Inicia sesión para consultar el estado de tus pujas.',
        profile: 'Inicia sesión para acceder a tu perfil de usuario.',
      };
      requireAuth(reasons[tab], { type: 'navigate', screen: tab });
      return;
    }

    if (activeScreen === tab) return;
    navigateTo(tab);
  };

  const handleOpenVehicle = (vehicleId: string) => {
    setSelectedVehicleId(vehicleId);
    navigateTo('vehicle-detail');
  };

  const handleBidClick = () => {
    if (!isAuthenticated) {
      requireAuth(
        'Inicia sesión para poder pujar por este vehículo en SHITBID AUTOSUBASTAS.',
        { type: 'navigate', screen: 'bid-pending' }
      );
      return;
    }
    navigateTo('bid-pending');
  };

  const handleLoginSubmit = (email: string, keepSignedIn: boolean) => {
    const cleanName =
      email.split('@')[0]?.replace(/[._-]+/g, ' ') || 'Usuario Demo';
    const displayName = cleanName.replace(/\b\w/g, (c) => c.toUpperCase());

    const nextUser: DemoUser = {
      email,
      displayName,
      keepSignedIn,
      verificationStatus: 'verified',
    };
    setUser(nextUser);
    applyPendingIntent(nextUser);
  };

  const handleQuickDemoLogin = () => {
    setUser(DEFAULT_DEMO_USER);
    applyPendingIntent(DEFAULT_DEMO_USER);
  };

  const handleLogout = () => {
    setUser(null);
    setPendingIntent(null);
    setAuthModalReason(null);
    setShowVerificationGate(false);
    setActiveScreen('home');
    setPreviousScreen('home');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSelectDemoRole = (mode: 'guest' | 'user' | 'admin') => {
    if (mode === 'admin') {
      setIsAdminSession(true);
      setUser({
        email: 'admin.demo@shitbid.es',
        displayName: 'Admin SHITBID (Demo)',
        keepSignedIn: true,
        verificationStatus: 'verified',
      });
      return;
    }

    setIsAdminSession(false);
    if (mode === 'user') {
      setUser(DEFAULT_DEMO_USER);
      if (
        activeScreen === 'login' ||
        activeScreen === 'register' ||
        activeScreen === 'recover-password' ||
        activeScreen === 'admin-review' ||
        activeScreen === 'admin-adjudications'
      ) {
        setActiveScreen('home');
      }
    } else {
      setUser(null);
      setShowVerificationGate(false);
      if (
        PRIVATE_SCREENS.includes(activeScreen) ||
        activeScreen === 'admin-review' ||
        activeScreen === 'admin-adjudications'
      ) {
        setActiveScreen('home');
      }
    }
  };

  const handleChangeVerification = (status: VerificationStatus) => {
    setUser((prev) => {
      if (!prev) return prev;
      return { ...prev, verificationStatus: status };
    });

    if (
      status !== 'verified' &&
      (activeScreen === 'publish-category' ||
        activeScreen === 'publish-intro' ||
        activeScreen === 'publish-wizard')
    ) {
      setActiveScreen('profile');
      setShowVerificationGate(true);
    }
  };

  const handleSimulateVerifiedFromGate = () => {
    setShowVerificationGate(false);
    if (!user) return;
    const verifiedUser: DemoUser = { ...user, verificationStatus: 'verified' };
    setUser(verifiedUser);
    enterPublishFlow(verifiedUser, pendingPublishForceNew);
  };

  // Actualización del borrador con control automático de re-aceptación de veracidad (Sección 13)
  const handleUpdateDraft = (patch: Partial<PublishDraft>) => {
    setPublishDraft((prev) => {
      const base = prev ?? createEmptyPublishDraft(null);
      const prevDigest = computeVeracityDigest(base);
      const merged: PublishDraft = {
        ...base,
        ...patch,
        updatedAt: new Date().toISOString(),
      };

      // Cálculo autoritativo de SHITBID: precio orientativo independiente de la reserva y precio de salida = 20 %
      const nextOrientative = resolveDraftOrientativePrice(merged);
      const orientativeChanged = base.orientativePrice !== nextOrientative;
      merged.orientativePrice = nextOrientative;
      merged.calculatedStartingPrice = calculateStartingPrice(nextOrientative);

      if (orientativeChanged && !('reserveAboveOrientativeConfirmed' in patch)) {
        merged.reserveAboveOrientativeConfirmed = false;
        merged.reserveAboveOrientativeConfirmedAt = null;
      }

      if (merged.reserveChoice === 'with_reserve') {
        merged.hasReservePrice = true;
        merged.noReserveAccepted = false;
        merged.noReserveAcceptedAt = null;
      } else if (merged.reserveChoice === 'without_reserve') {
        merged.hasReservePrice = false;
        merged.reservePrice = '';
        merged.reserveAboveOrientativeConfirmed = false;
        merged.reserveAboveOrientativeConfirmedAt = null;
      }

      const nextDigest = computeVeracityDigest(merged);

      const isSubstantialEdit =
        prevDigest !== nextDigest && !('veracityAccepted' in patch);

      if (base.veracityAccepted && isSubstantialEdit) {
        merged.veracityAccepted = false;
        merged.veracityAcceptedAt = null;
      }

      if (merged.veracityAccepted) {
        merged.veracityDigest = nextDigest;
      }

      return merged;
    });
  };

  const handleSelectCategory = (category: PublishCategory) => {
    const patch: Partial<PublishDraft> = { category };
    if (category === 'classic') {
      if (
        publishDraft?.fuelType &&
        publishDraft.fuelType !== 'gasolina' &&
        publishDraft.fuelType !== 'diesel'
      ) {
        patch.fuelType = '';
      }
      if (
        publishDraft?.transmissionType &&
        publishDraft.transmissionType !== 'manual' &&
        publishDraft.transmissionType !== 'automatic'
      ) {
        patch.transmissionType = '';
      }
    }
    if (category !== 'used') {
      patch.environmentalLabel = '';
    }
    handleUpdateDraft(patch);
  };

  const handleContinueFromCategory = () => {
    if (!publishDraft?.category) return;

    const needsIntro = shouldShowSellerIntro(publishDraft, {
      isEditingExistingSubmission: editingSubmissionId !== null,
      hasSubstantialData: hasSubstantialDraftData(publishDraft),
    });

    if (needsIntro) {
      const resumeStep = getResumeSellerIntroStep(publishDraft);
      saveSellerIntroStep(publishDraft.id, resumeStep);
      handleUpdateDraft({
        sellerIntroCompleted: false,
        sellerIntroStep: resumeStep,
      });
      navigateTo('publish-intro');
      return;
    }

    handleUpdateDraft({ currentStep: publishDraft.currentStep || 1 });
    navigateTo('publish-wizard');
  };

  const handleSellerIntroStepChange = (step: SellerIntroStep) => {
    if (!publishDraft) return;
    saveSellerIntroStep(publishDraft.id, step);
    handleUpdateDraft({ sellerIntroStep: step });
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSellerIntroBackToCategory = () => {
    navigateTo('publish-category');
  };

  const handleCompleteSellerIntro = () => {
    if (!publishDraft || activeScreen !== 'publish-intro') return;
    markSellerIntroCompleted(publishDraft.id);
    handleUpdateDraft({
      sellerIntroCompleted: true,
      sellerIntroStep: 4,
      currentStep: publishDraft.currentStep || 1,
    });
    navigateTo('publish-wizard');
  };

  const handleSaveDraftManually = () => {
    if (!publishDraft) return;
    try {
      window.localStorage.setItem(
        STORAGE_DRAFT_KEY,
        JSON.stringify({
          ...publishDraft,
          updatedAt: new Date().toISOString(),
        })
      );
    } catch {
      // Ignorar errores de cuota
    }
  };

  const handleSubmitDraft = () => {
    if (!publishDraft || !user || !publishDraft.veracityAccepted) return;

    const now = new Date().toISOString();
    // Validación en capa de confianza del 20 % automático, reserva privada y aceptación sin reserva
    const pricingResult = buildPrivatePricingDossier({
      draft: publishDraft,
      sellerEmail: user.email,
      clientStartingPrice: publishDraft.calculatedStartingPrice,
      nowIso: now,
    });
    if (!pricingResult.ok) return;

    const finalDigest = computeVeracityDigest({
      ...publishDraft,
      orientativePrice: pricingResult.dossier.orientativePrice,
      calculatedStartingPrice: pricingResult.dossier.startingPrice,
    });
    const finalizedDraft: PublishDraft = {
      ...publishDraft,
      orientativePrice: pricingResult.dossier.orientativePrice,
      calculatedStartingPrice: pricingResult.dossier.startingPrice,
      hasReservePrice: pricingResult.dossier.hasReservePrice,
      reserveAboveOrientativeConfirmed:
        pricingResult.dossier.reserveAboveOrientativeConfirmed,
      reserveAboveOrientativeConfirmedAt:
        pricingResult.dossier.reserveAboveOrientativeConfirmedAt,
      finalPrice: null,
      sellerIntroCompleted: true,
      sellerIntroStep: 4,
      updatedAt: now,
      veracityAcceptedAt: publishDraft.veracityAcceptedAt ?? now,
      veracityTextVersion: VERACITY_TEXT_VERSION,
      veracityDigest: finalDigest,
      correctionFromAdmin: undefined,
    };

    const existingId = editingSubmissionId;
    const submissionId = existingId ?? finalizedDraft.id;
    markSellerIntroCompleted(submissionId);

    const newVeracityRecord = {
      userEmail: user.email,
      acceptedAt: finalizedDraft.veracityAcceptedAt ?? now,
      textVersion: VERACITY_TEXT_VERSION,
      publicationId: submissionId,
    };

    if (existingId) {
      setSubmissions((prev) =>
        prev.map((item) =>
          item.id === existingId
            ? {
                ...item,
                draft: finalizedDraft,
                pricingDossier: pricingResult.dossier,
                status: 'pending',
                submittedAt: now,
                correctionReason: '',
                veracityRecord: newVeracityRecord,
              }
            : item
        )
      );
    } else {
      const newSubmission: AdminSubmission = {
        id: submissionId,
        draft: finalizedDraft,
        pricingDossier: pricingResult.dossier,
        status: 'pending',
        submittedByEmail: user.email,
        submittedByName: user.displayName,
        submittedAt: now,
        veracityRecord: newVeracityRecord,
        adminNotes: '',
        correctionReason: '',
        verifiedChecks: [
          {
            id: 'chk-docs',
            label: 'Coincidencia de documentación declarada',
            source: 'declarado',
            checked: false,
          },
          {
            id: 'chk-plates',
            label: 'Ocultación de matrícula y datos personales',
            source: 'observado_documento',
            checked: false,
          },
          {
            id: 'chk-catalog',
            label: 'Revisión de datos de identificación del vehículo',
            source: 'comprobado_shitbid',
            checked: false,
          },
        ],
      };

      setSubmissions((prev) => [newSubmission, ...prev]);
    }

    setLastSubmittedId(submissionId);
    setEditingSubmissionId(null);
    setPublishDraft(null);
    navigateTo('publish-submitted');
  };

  const handleUpdateSubmission = (
    id: string,
    patch: Partial<AdminSubmission>
  ) => {
    setSubmissions((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextItem: AdminSubmission = { ...item, ...patch };
        if (patch.status === 'approved') {
          let dossier = nextItem.pricingDossier;
          if (!dossier) {
            const built = buildPrivatePricingDossier({
              draft: nextItem.draft,
              sellerEmail: nextItem.submittedByEmail,
            });
            if (built.ok) {
              dossier = built.dossier;
            }
          }
          if (dossier) {
            nextItem.pricingDossier = lockPricingDossierOnActivation(dossier);
          }
        }
        return nextItem;
      })
    );
  };

  const handleOpenSellerCorrection = (submission: AdminSubmission) => {
    if (!user || user.verificationStatus !== 'verified') {
      setUser(DEFAULT_DEMO_USER);
    }

    markSellerIntroCompleted(submission.draft.id);
    setEditingSubmissionId(submission.id);
    setPublishDraft({
      ...submission.draft,
      sellerIntroCompleted: true,
      sellerIntroStep: 4,
      currentStep: 1,
      veracityAccepted: false,
      veracityAcceptedAt: null,
      correctionFromAdmin:
        submission.correctionReason ||
        'SHITBID solicita revisar la ficha antes de aprobarla.',
      updatedAt: new Date().toISOString(),
    });
    navigateTo('publish-wizard');
  };

  // Proyección pública sanitizada: ningún dato privado (precio deseado ni reserva) llega a vistas de compradores
  const publicVehicles = useMemo(
    () => INITIAL_VEHICLES.map(sanitizeVehicleForPublicView),
    []
  );

  const selectedVehicle =
    publicVehicles.find((v) => v.id === selectedVehicleId) ??
    publicVehicles[0];

  const visibleFavorites = isAuthenticated ? favoriteIds : [];
  const lastSubmission =
    submissions.find((s) => s.id === lastSubmittedId) ?? submissions[0] ?? null;

  const adminPendingCount = submissions.filter(
    (s) => s.status === 'pending' || s.status === 'in_review'
  ).length;

  const isWhiteBgScreen =
    activeScreen === 'home' || activeScreen === 'favorites';

  return (
    <div
      className={`min-h-screen flex flex-col text-[#111315] ${
        isWhiteBgScreen ? 'bg-white' : 'bg-[#F2F4F6]'
      }`}
    >
      <TopHeader
        isAuthenticated={isAuthenticated}
        isSearchActive={activeScreen === 'search'}
        searchQuery={searchQuery}
        onSearchChange={(value) => {
          setSearchQuery(value);
          if (activeScreen !== 'search') {
            navigateTo('search');
          }
        }}
        onSearchFocus={() => {
          if (activeScreen !== 'search') {
            navigateTo('search');
          }
        }}
        onSearchClear={() => setSearchQuery('')}
        onSearchBack={() => {
          setSearchQuery('');
          if (previousScreen && previousScreen !== 'search') {
            setActiveScreen(previousScreen);
          } else {
            goHome();
          }
        }}
        onLoginClick={() => {
          setPendingIntent(null);
          if (activeScreen !== 'login') {
            navigateTo('login');
          }
        }}
        showFilterButton={activeScreen === 'home' || activeScreen === 'search'}
        activeFilterCount={countActiveHomeFilters(homeFilters)}
        onOpenFilters={() => {
          if (activeScreen !== 'home') {
            setSearchQuery('');
            setActiveScreen('home');
          }
          setIsFiltersOpen(true);
        }}
      />

      <DemoSessionBar
        isAuthenticated={isAuthenticated}
        isAdminSession={isAdminSession}
        verificationStatus={user?.verificationStatus ?? 'unverified'}
        adminPendingCount={adminPendingCount}
        isAdminActive={activeScreen === 'admin-review'}
        isAdjudicationActive={activeScreen === 'admin-adjudications'}
        onSelectRole={handleSelectDemoRole}
        onChangeVerification={handleChangeVerification}
        onOpenAdminReview={() => navigateTo('admin-review')}
        onOpenAdjudications={() => navigateTo('admin-adjudications')}
      />

      <main
        className={`flex-1 w-full ${
          activeScreen === 'vehicle-detail' ||
          activeScreen === 'admin-adjudications'
            ? 'max-w-6xl'
            : 'max-w-5xl'
        } mx-auto px-2.5 sm:px-6 pb-[calc(6.25rem+env(safe-area-inset-bottom))]`}
      >
        {activeScreen === 'home' && (
          <HomeScreen
            vehicles={publicVehicles}
            remainingByVehicle={remainingByVehicle}
            favoriteIds={visibleFavorites}
            filters={homeFilters}
            isFiltersOpen={isFiltersOpen}
            onOpenFilters={() => setIsFiltersOpen(true)}
            onCloseFilters={() => setIsFiltersOpen(false)}
            onApplyFilters={setHomeFilters}
            onClearFilters={() => setHomeFilters(DEFAULT_HOME_FILTERS)}
            onToggleFavorite={handleToggleFavorite}
            onOpenVehicle={handleOpenVehicle}
          />
        )}

        {activeScreen === 'favorites' && isAuthenticated && (
          <FavoritesScreen
            vehicles={publicVehicles}
            remainingByVehicle={remainingByVehicle}
            favoriteIds={visibleFavorites}
            onToggleFavorite={handleToggleFavorite}
            onOpenVehicle={handleOpenVehicle}
            onBackHome={goHome}
          />
        )}

        {activeScreen === 'search' && (
          <SearchScreen
            query={searchQuery}
            onQueryChange={setSearchQuery}
            vehicles={publicVehicles}
            remainingByVehicle={remainingByVehicle}
            onSelectVehicle={handleOpenVehicle}
          />
        )}

        {activeScreen === 'vehicle-detail' && (
          <VehicleDetailScreen
            vehicle={selectedVehicle}
            remainingSeconds={
              remainingByVehicle[selectedVehicle.id] ??
              selectedVehicle.initialRemainingSeconds
            }
            isFavorite={visibleFavorites.includes(selectedVehicle.id)}
            onToggleFavorite={handleToggleFavorite}
            onBidClick={handleBidClick}
            onBack={() => {
              if (
                previousScreen === 'search' ||
                (previousScreen === 'favorites' && isAuthenticated)
              ) {
                setActiveScreen(previousScreen);
              } else {
                goHome();
              }
            }}
            onBackHome={goHome}
          />
        )}

        {activeScreen === 'publish-category' && isAuthenticated && user && (
          <CategorySelectionScreen
            selectedCategory={publishDraft?.category ?? null}
            hasExistingDraftData={hasSubstantialDraftData(publishDraft)}
            onSelectCategory={handleSelectCategory}
            onContinue={handleContinueFromCategory}
            onCancel={() => navigateTo('profile')}
          />
        )}

        {activeScreen === 'publish-intro' &&
          isAuthenticated &&
          user &&
          publishDraft &&
          publishDraft.category && (
            <SellerIntroScreen
              draftId={publishDraft.id}
              category={publishDraft.category}
              currentStep={getResumeSellerIntroStep(publishDraft)}
              onStepChange={handleSellerIntroStepChange}
              onBackToCategory={handleSellerIntroBackToCategory}
              onComplete={handleCompleteSellerIntro}
            />
          )}

        {activeScreen === 'publish-wizard' &&
          isAuthenticated &&
          user &&
          publishDraft && (
            <PublishWizardScreen
              draft={publishDraft}
              user={user}
              onUpdateDraft={handleUpdateDraft}
              onSaveDraftManually={handleSaveDraftManually}
              onBackToCategory={() => navigateTo('publish-category')}
              onSubmitDraft={handleSubmitDraft}
            />
          )}

        {activeScreen === 'publish-submitted' && lastSubmission && (
          <PublishSubmittedScreen
            submission={lastSubmission}
            onOpenAdminReview={() => navigateTo('admin-review')}
            onOpenProfile={() => navigateTo('profile')}
            onBackHome={goHome}
          />
        )}

        {(activeScreen === 'admin-review' ||
          activeScreen === 'admin-adjudications') &&
          !isAdminSession && (
            <section
              aria-label="Acceso administrativo restringido"
              className="py-10 max-w-xl mx-auto"
            >
              <div className="bg-white rounded-2xl border border-[#DC2626]/30 p-6 space-y-4 shadow-[0_12px_32px_rgba(11,12,14,0.08)]">
                <p className="text-xs font-black text-[#B91C1C]">
                  ACCESO DENEGADO · SOLO ADMINISTRACIÓN
                </p>
                <h1 className="text-xl font-black text-[#0B0C0E]">
                  Esta sección requiere rol de administrador
                </h1>
                <p className="text-xs sm:text-sm text-[#4B535C] leading-relaxed">
                  Los datos personales de compradores y vendedores, los justificantes bancarios y el control de comisiones no están disponibles para visitantes ni usuarios estándar.
                </p>
                <p className="text-[11.5px] text-[#7C2D12] bg-[#FFF7ED] border border-[#F97316]/35 rounded-xl p-3">
                  <strong>Nota honesta del prototipo:</strong> este bloqueo actúa en la interfaz SPA. En producción el acceso debe validarse siempre en backend con autenticación real y control de permisos por rol (RBAC).
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleSelectDemoRole('admin')}
                    className="h-10 px-4 rounded-xl bg-[#0B0C0E] hover:bg-[#23272B] text-[#00C2D1] text-xs font-extrabold cursor-pointer"
                  >
                    Activar sesión Admin (Demo)
                  </button>
                  <button
                    type="button"
                    onClick={goHome}
                    className="h-10 px-4 rounded-xl bg-[#F2F4F6] hover:bg-[#E5E9EE] text-[#111315] text-xs font-extrabold cursor-pointer"
                  >
                    Volver a portada
                  </button>
                </div>
              </div>
            </section>
          )}

        {activeScreen === 'admin-review' && isAdminSession && (
          <AdminReviewScreen
            submissions={submissions}
            onUpdateSubmission={handleUpdateSubmission}
            onOpenSellerCorrection={handleOpenSellerCorrection}
            onOpenAdjudications={() => navigateTo('admin-adjudications')}
            onBackHome={goHome}
          />
        )}

        {activeScreen === 'admin-adjudications' && isAdminSession && (
          <AdminAdjudicationScreen
            dossiers={adjudicationCases}
            dossier={activeAdjudicationCase}
            adminName={user?.displayName || 'Admin SHITBID (Demo)'}
            adminPendingReviewCount={adminPendingCount}
            storageQuotaWarning={storageQuotaWarning}
            onSelectDossier={(caseId) => setActiveAdjudicationId(caseId)}
            onAddDossier={handleAddAdjudicationCase}
            onUpdateDossier={handleUpdateAdjudicationCase}
            onResetSimulation={() => {
              const fresh = createInitialSeat131AdjudicationCase();
              setAdjudicationCases([fresh]);
              setActiveAdjudicationId(fresh.id);
              setStorageQuotaWarning(null);
            }}
            onOpenReceiptPortal={(token) => {
              setActiveReceiptToken(token);
              navigateTo('receipt-upload-portal');
            }}
            onOpenAdminReview={() => navigateTo('admin-review')}
            onBackHome={goHome}
          />
        )}

        {activeScreen === 'receipt-upload-portal' && (
          <ReceiptUploadPortalScreen
            portalState={receiptPortalResolution.portalState}
            onSubmitReceipt={handlePortalSubmitReceipt}
            onBackToAdmin={() =>
              isAdminSession ? navigateTo('admin-adjudications') : goHome()
            }
          />
        )}

        {activeScreen === 'bids' && isAuthenticated && (
          <BidsScreen onBackHome={goHome} />
        )}

        {activeScreen === 'profile' && isAuthenticated && user && (
          <ProfileScreen
            user={user}
            savedDraft={publishDraft}
            submissions={submissions}
            onAddVehicle={() => handleAddVehicleAction(true)}
            onResumeDraft={() => {
              if (user.verificationStatus !== 'verified') {
                setPendingPublishForceNew(false);
                setShowVerificationGate(true);
                return;
              }
              if (publishDraft?.category) {
                const needsIntro = shouldShowSellerIntro(publishDraft, {
                  isEditingExistingSubmission: editingSubmissionId !== null,
                  hasSubstantialData: hasSubstantialDraftData(publishDraft),
                });
                navigateTo(needsIntro ? 'publish-intro' : 'publish-wizard');
              } else {
                navigateTo('publish-category');
              }
            }}
            onDiscardDraft={() => {
              if (publishDraft) {
                clearSellerIntroRecord(publishDraft.id);
              }
              setPublishDraft(null);
              setEditingSubmissionId(null);
            }}
            onCorrectSubmission={handleOpenSellerCorrection}
            onOpenAdminReview={() => navigateTo('admin-review')}
            onChangeVerification={handleChangeVerification}
            onLogout={handleLogout}
            onBackHome={goHome}
          />
        )}

        {activeScreen === 'login' && (
          <LoginScreen
            onLoginSuccess={handleLoginSubmit}
            onOpenRecoverPassword={() => navigateTo('recover-password')}
            onOpenRegister={() => navigateTo('register')}
            onBack={() => {
              setPendingIntent(null);
              goHome();
            }}
          />
        )}

        {activeScreen === 'bid-pending' && isAuthenticated && (
          <PendingScreen
            title={`Proceso de puja · ${selectedVehicle.name}`}
            subtitle="El flujo definitivo para realizar pujas está pendiente de diseño funcional."
            onBackHome={goHome}
            secondaryAction={{
              label: 'Volver al anuncio',
              onClick: () => setActiveScreen('vehicle-detail'),
            }}
          />
        )}

        {activeScreen === 'recover-password' && (
          <PendingScreen
            title="Recuperar contraseña"
            subtitle="El flujo de recuperación de contraseña está pendiente de diseño funcional."
            onBackHome={goHome}
            secondaryAction={{
              label: 'Volver al acceso',
              onClick: () => setActiveScreen('login'),
            }}
          />
        )}

        {activeScreen === 'register' && (
          <PendingScreen
            title="Registro"
            subtitle="El formulario definitivo de registro está pendiente de diseño funcional."
            onBackHome={goHome}
            secondaryAction={{
              label: 'Volver al acceso',
              onClick: () => setActiveScreen('login'),
            }}
          />
        )}
      </main>

      <BottomNav
        activeScreen={activeScreen}
        onSelectTab={handleSelectNavTab}
      />

      <LoginPromptModal
        isOpen={authModalReason !== null}
        reason={authModalReason ?? ''}
        onClose={() => {
          setAuthModalReason(null);
          setPendingIntent(null);
        }}
        onGoToLogin={() => {
          setAuthModalReason(null);
          navigateTo('login');
        }}
        onQuickDemoLogin={handleQuickDemoLogin}
      />

      <VerificationGateModal
        isOpen={showVerificationGate}
        verificationStatus={user?.verificationStatus ?? 'unverified'}
        onClose={() => setShowVerificationGate(false)}
        onSimulateVerified={handleSimulateVerifiedFromGate}
      />
    </div>
  );
}
