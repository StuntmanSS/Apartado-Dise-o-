import { useEffect, useState } from 'react';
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
import { TopHeader } from './components/TopHeader';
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
import { PublishWizardScreen } from './screens/publish/PublishWizardScreen';
import { PublishSubmittedScreen } from './screens/publish/PublishSubmittedScreen';
import { AdminReviewScreen } from './screens/AdminReviewScreen';

const STORAGE_USER_KEY = 'shitbid_proto_user_v1';
const STORAGE_FAVORITES_KEY = 'shitbid_proto_favorites_v1';
const STORAGE_DRAFT_KEY = 'shitbid_proto_draft_v1';
const STORAGE_SUBMISSIONS_KEY = 'shitbid_proto_submissions_v1';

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
      return parsed;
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
      return parsed;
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

export default function App() {
  const [user, setUser] = useState<DemoUser | null>(() => loadStoredUser());
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    loadStoredFavorites()
  );
  const [publishDraft, setPublishDraft] = useState<PublishDraft | null>(() =>
    loadStoredDraft()
  );
  const [submissions, setSubmissions] = useState<AdminSubmission[]>(() =>
    loadStoredSubmissions()
  );
  const [editingSubmissionId, setEditingSubmissionId] = useState<string | null>(
    null
  );
  const [lastSubmittedId, setLastSubmittedId] = useState<string | null>(null);

  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [previousScreen, setPreviousScreen] = useState<ScreenId>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    INITIAL_VEHICLES[0].id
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
      navigateTo('publish-wizard');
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

  const handleSwitchDemoMode = (authenticated: boolean) => {
    if (authenticated) {
      setUser(DEFAULT_DEMO_USER);
      if (
        activeScreen === 'login' ||
        activeScreen === 'register' ||
        activeScreen === 'recover-password'
      ) {
        setActiveScreen('home');
      }
    } else {
      setUser(null);
      setShowVerificationGate(false);
      if (PRIVATE_SCREENS.includes(activeScreen)) {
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
      (activeScreen === 'publish-category' || activeScreen === 'publish-wizard')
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
    handleUpdateDraft({ currentStep: 1 });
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
    const finalDigest = computeVeracityDigest(publishDraft);
    const finalizedDraft: PublishDraft = {
      ...publishDraft,
      updatedAt: now,
      veracityAcceptedAt: publishDraft.veracityAcceptedAt ?? now,
      veracityTextVersion: VERACITY_TEXT_VERSION,
      veracityDigest: finalDigest,
      correctionFromAdmin: undefined,
    };

    const existingId = editingSubmissionId;
    const submissionId = existingId ?? finalizedDraft.id;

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
                status: 'pending',
                submittedAt: now,
                correctionReason: '',
                veracityRecord: newVeracityRecord,
              }
            : item
        )
      );
    } else {
      const manualItems: string[] = [];
      if (finalizedDraft.makeIsManual && finalizedDraft.make)
        manualItems.push(`Marca: ${finalizedDraft.make}`);
      if (finalizedDraft.modelIsManual && finalizedDraft.model)
        manualItems.push(`Modelo: ${finalizedDraft.model}`);
      if (finalizedDraft.generationIsManual && finalizedDraft.generation)
        manualItems.push(`Generación: ${finalizedDraft.generation}`);
      if (finalizedDraft.versionIsManual && finalizedDraft.version)
        manualItems.push(`Versión: ${finalizedDraft.version}`);
      if (finalizedDraft.engineIsManual && finalizedDraft.engineName)
        manualItems.push(`Motor: ${finalizedDraft.engineName}`);

      const newSubmission: AdminSubmission = {
        id: submissionId,
        draft: finalizedDraft,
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
            label:
              manualItems.length > 0
                ? `Validación manual en catálogo (${manualItems.join(', ')})`
                : 'Datos técnicos consistentes con catálogo',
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
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleOpenSellerCorrection = (submission: AdminSubmission) => {
    if (!user || user.verificationStatus !== 'verified') {
      setUser(DEFAULT_DEMO_USER);
    }

    setEditingSubmissionId(submission.id);
    setPublishDraft({
      ...submission.draft,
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

  const selectedVehicle =
    INITIAL_VEHICLES.find((v) => v.id === selectedVehicleId) ??
    INITIAL_VEHICLES[0];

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
      />

      <DemoSessionBar
        isAuthenticated={isAuthenticated}
        verificationStatus={user?.verificationStatus ?? 'unverified'}
        adminPendingCount={adminPendingCount}
        isAdminActive={activeScreen === 'admin-review'}
        onSwitchMode={handleSwitchDemoMode}
        onChangeVerification={handleChangeVerification}
        onOpenAdminReview={() => navigateTo('admin-review')}
      />

      <main
        className={`flex-1 w-full ${
          activeScreen === 'vehicle-detail' ? 'max-w-6xl' : 'max-w-5xl'
        } mx-auto px-2.5 sm:px-6 pb-24`}
      >
        {activeScreen === 'home' && (
          <HomeScreen
            vehicles={INITIAL_VEHICLES}
            remainingByVehicle={remainingByVehicle}
            favoriteIds={visibleFavorites}
            onToggleFavorite={handleToggleFavorite}
            onOpenVehicle={handleOpenVehicle}
          />
        )}

        {activeScreen === 'favorites' && isAuthenticated && (
          <FavoritesScreen
            vehicles={INITIAL_VEHICLES}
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
            vehicles={INITIAL_VEHICLES}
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

        {activeScreen === 'admin-review' && (
          <AdminReviewScreen
            submissions={submissions}
            onUpdateSubmission={handleUpdateSubmission}
            onOpenSellerCorrection={handleOpenSellerCorrection}
            onBackHome={goHome}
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
                navigateTo('publish-wizard');
              } else {
                navigateTo('publish-category');
              }
            }}
            onDiscardDraft={() => {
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
