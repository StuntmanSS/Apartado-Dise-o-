import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CameraOff,
  Car,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Gavel,
  Heart,
  Lock,
  MapPin,
  Maximize2,
  Share2,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { PublishDraft, Vehicle } from '../types';
import { formatCountdown, formatEuro, isCountdownUrgent } from '../data/vehicles';
import { PendingDesignNotice } from '../components/PendingDesignNotice';
import { ShareVehicleModal } from '../components/ShareVehicleModal';
import { VehicleInspectionBlueprints } from '../components/VehicleInspectionBlueprints';
import {
  formatCategoryLabel,
  formatEnvironmentalLabel,
  formatFuelLabel,
  formatInteriorState,
  formatIsoDateEs,
  formatItvStatus,
  formatMileageNumber,
  formatMileageType,
  formatOriginLabel,
  formatPreviousUse,
  formatTrafficStatus,
  formatTransmissionLabel,
  formatYesNoUnknown,
  resolveEffectiveItvStatus,
} from '../utils/listingFormatters';
import { computeDocumentalStatus } from '../utils/publishScoring';
import {
  computeSafeScrollTargetY,
  doesScrollIntentMatchButton,
  findVisibleDetailBidButton,
  measureViewportObstructions,
  PendingBidScrollIntent,
} from '../utils/bidShortcutNavigation';

interface VehicleDetailScreenProps {
  vehicle: Vehicle;
  remainingSeconds: number;
  isFavorite: boolean;
  pendingBidScrollIntent?: PendingBidScrollIntent | null;
  onBidScrollHandled?: (requestId: number) => void;
  onToggleFavorite: (vehicleId: string) => void;
  onBidClick: (vehicleId: string) => void;
  onBack: () => void;
  onBackHome: () => void;
}

type GalleryCategory = 'exterior' | 'interior' | 'damages';

interface GalleryItem {
  id: string;
  src: string;
  caption: string;
  category: GalleryCategory;
  categoryLabel: string;
}

const EXTERIOR_LABELS: Record<string, string> = {
  three_quarter_front: 'Tres cuartos delantero (Portada)',
  front: 'Vista delantera',
  left_side: 'Lateral izquierdo',
  right_side: 'Lateral derecho',
  three_quarter_rear: 'Tres cuartos trasero',
  rear: 'Vista trasera',
  other_detail: 'Detalle exterior adicional',
};

const DAMAGE_LABELS: Record<string, string> = {
  damage_1: 'Detalle de daño 1',
  damage_2: 'Detalle de daño 2',
  damage_3: 'Detalle de daño 3',
  damage_4: 'Detalle de daño 4',
  damage_5: 'Detalle de daño 5',
  damage_6: 'Detalle de daño 6',
};

const INTERIOR_PHOTO_LABELS: Record<string, string> = {
  dashboard: 'Salpicadero y puesto de conducción',
  instrument_cluster: 'Cuadro de instrumentos',
  front_seats: 'Asientos delanteros',
  rear_seats: 'Asientos traseros',
  door_panels: 'Paneles de puertas',
  center_console: 'Consola central',
  trunk: 'Maletero',
  headliner: 'Techo interior',
};

const WHEEL_LABELS: { key: keyof PublishDraft['wheels']; label: string }[] = [
  { key: 'front_left', label: 'Delantera izquierda' },
  { key: 'front_right', label: 'Delantera derecha' },
  { key: 'rear_left', label: 'Trasera izquierda' },
  { key: 'rear_right', label: 'Trasera derecha' },
];

const INTERIOR_STATE_LABELS: { key: keyof PublishDraft['interiorStates']; label: string }[] = [
  { key: 'seats', label: 'Asientos' },
  { key: 'upholstery', label: 'Tapicería' },
  { key: 'steeringWheel', label: 'Volante' },
  { key: 'dashboard', label: 'Salpicadero' },
  { key: 'doorPanels', label: 'Paneles de puertas' },
  { key: 'floorMats', label: 'Alfombrillas' },
  { key: 'headliner', label: 'Techo interior' },
  { key: 'controls', label: 'Mandos y botones' },
  { key: 'equipment', label: 'Equipamiento interior' },
];

function buildGalleryFromDraft(vehicle: Vehicle, draft: PublishDraft): GalleryItem[] {
  const items: GalleryItem[] = [];

  for (const [key, label] of Object.entries(EXTERIOR_LABELS)) {
    const ph = draft.exteriorPhotos[key];
    if (ph?.dataUrl) {
      items.push({
        id: `ext-${key}`,
        src: ph.dataUrl,
        caption: label,
        category: 'exterior',
        categoryLabel: 'Vista exterior',
      });
    }
  }

  for (const [key, label] of Object.entries(INTERIOR_PHOTO_LABELS)) {
    const ph = draft.interiorPhotos[key];
    if (ph?.dataUrl) {
      items.push({
        id: `int-${key}`,
        src: ph.dataUrl,
        caption: label,
        category: 'interior',
        categoryLabel: 'Vista interior',
      });
    }
  }

  for (const [key, label] of Object.entries(DAMAGE_LABELS)) {
    const ph = draft.exteriorPhotos[key];
    if (ph?.dataUrl) {
      items.push({
        id: `dmg-${key}`,
        src: ph.dataUrl,
        caption: `${label} · Desperfecto declarado`,
        category: 'damages',
        categoryLabel: 'Daños',
      });
    }
  }

  if (draft.interiorPhotos.interior_defects?.dataUrl) {
    items.push({
      id: 'dmg-interior-defects',
      src: draft.interiorPhotos.interior_defects.dataUrl,
      caption: 'Desgaste o daño en interior',
      category: 'damages',
      categoryLabel: 'Daños',
    });
  }

  if (!items.some((i) => i.category === 'exterior')) {
    items.unshift({
      id: 'cover-fallback',
      src: vehicle.imageUrl,
      caption: vehicle.imageAlt || vehicle.name,
      category: 'exterior',
      categoryLabel: 'Vista exterior',
    });
  }

  return items;
}

const ToneText: React.FC<{
  tone: 'ok' | 'warn' | 'bad' | 'neutral';
  text: string;
}> = ({ tone, text }) => {
  const color =
    tone === 'ok'
      ? 'text-[#0F766E]'
      : tone === 'warn'
      ? 'text-[#B45309]'
      : tone === 'bad'
      ? 'text-[#B91C1C]'
      : 'text-[#111315]';

  return (
    <span className={`inline-flex items-center gap-1.5 font-bold ${color}`}>
      {tone === 'ok' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
      {(tone === 'warn' || tone === 'bad') && (
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
      )}
      <span>{text}</span>
    </span>
  );
};

export const VehicleDetailScreen: React.FC<VehicleDetailScreenProps> = ({
  vehicle,
  remainingSeconds,
  isFavorite,
  pendingBidScrollIntent = null,
  onBidScrollHandled,
  onToggleFavorite,
  onBidClick,
  onBack,
  onBackHome,
}) => {
  const [imageError, setImageError] = useState(false);
  const [activeCategory, setActiveCategory] = useState<GalleryCategory>('exterior');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const lastConsumedScrollRequestIdRef = useRef<number>(0);

  const draft = vehicle.listingDraft;
  const isAuctionEnded =
    vehicle.auctionStatus !== 'upcoming' &&
    (!Number.isFinite(remainingSeconds) || remainingSeconds <= 0);

  const allPhotos = useMemo(
    () => (draft ? buildGalleryFromDraft(vehicle, draft) : []),
    [vehicle, draft]
  );

  const filteredPhotos = useMemo(
    () => allPhotos.filter((p) => p.category === activeCategory),
    [allPhotos, activeCategory]
  );

  const currentPhoto = filteredPhotos[activePhotoIndex] ?? filteredPhotos[0];

  const scrollCarouselTo = useCallback((index: number, behavior: ScrollBehavior = 'smooth') => {
    setActivePhotoIndex(index);
    const el = carouselRef.current;
    if (!el) return;
    el.scrollTo({
      left: index * el.clientWidth,
      behavior,
    });
  }, []);

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el || el.clientWidth <= 0) return;
    const nextIndex = Math.round(el.scrollLeft / el.clientWidth);
    if (
      nextIndex >= 0 &&
      nextIndex < filteredPhotos.length &&
      nextIndex !== activePhotoIndex
    ) {
      setActivePhotoIndex(nextIndex);
    }
  };

  useEffect(() => {
    setActiveCategory('exterior');
    setActivePhotoIndex(0);
    setLightboxOpen(false);
    setShowShareModal(false);
    setImageError(false);
    if (carouselRef.current) {
      carouselRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [vehicle.id]);

  useEffect(() => {
    setActivePhotoIndex(0);
    if (carouselRef.current) {
      carouselRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [activeCategory]);

  useEffect(() => {
    if (activePhotoIndex >= filteredPhotos.length && filteredPhotos.length > 0) {
      setActivePhotoIndex(0);
    }
  }, [filteredPhotos.length, activePhotoIndex]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight' && filteredPhotos.length > 1) {
        scrollCarouselTo((activePhotoIndex + 1) % filteredPhotos.length);
      }
      if (e.key === 'ArrowLeft' && filteredPhotos.length > 1) {
        scrollCarouselTo(
          (activePhotoIndex - 1 + filteredPhotos.length) % filteredPhotos.length
        );
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxOpen, filteredPhotos.length, activePhotoIndex, scrollCarouselTo]);

  // Desplazamiento automático robusto hasta el botón real «Pujar por este vehículo»
  // Solo se ejecuta cuando el botón existe, está visible en pantalla y coincide con vehicle.id.
  // Se cancela automáticamente si el usuario navega fuera o cambia el vehículo antes de completarse.
  useEffect(() => {
    if (!pendingBidScrollIntent) return;
    if (pendingBidScrollIntent.vehicleId !== vehicle.id) return;
    if (
      pendingBidScrollIntent.requestId <= lastConsumedScrollRequestIdRef.current
    ) {
      return;
    }

    let cancelled = false;
    let rafId: number | null = null;
    let settleRafId: number | null = null;
    let attempts = 0;
    const MAX_ANIMATION_FRAMES = 30;

    const tryScrollToRealBidButton = () => {
      if (cancelled) return;
      attempts += 1;

      const button = findVisibleDetailBidButton(
        sectionRef.current,
        pendingBidScrollIntent.vehicleId
      );

      if (
        button &&
        doesScrollIntentMatchButton({
          intent: pendingBidScrollIntent,
          activeVehicleId: vehicle.id,
          buttonVehicleId: button.dataset.bidVehicleId,
          isButtonVisible: true,
          lastConsumedRequestId: lastConsumedScrollRequestIdRef.current,
        })
      ) {
        // Esperar un frame de pintura adicional para que el layout finalice antes de medir
        settleRafId = window.requestAnimationFrame(() => {
          if (cancelled) return;
          const liveButton = findVisibleDetailBidButton(
            sectionRef.current,
            pendingBidScrollIntent.vehicleId
          );
          if (!liveButton) return;

          const rect = liveButton.getBoundingClientRect();
          const { topObstructionPx, bottomObstructionPx } =
            measureViewportObstructions();
          const { targetScrollY } = computeSafeScrollTargetY({
            elementTopInViewport: rect.top,
            elementHeight: rect.height,
            currentScrollY: window.scrollY,
            viewportHeight: window.innerHeight,
            documentScrollHeight: document.documentElement.scrollHeight,
            topObstructionPx,
            bottomObstructionPx,
          });

          const prefersReducedMotion =
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

          lastConsumedScrollRequestIdRef.current =
            pendingBidScrollIntent.requestId;
          window.scrollTo({
            top: targetScrollY,
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
          });
          onBidScrollHandled?.(pendingBidScrollIntent.requestId);
        });
        return;
      }

      if (attempts < MAX_ANIMATION_FRAMES) {
        rafId = window.requestAnimationFrame(tryScrollToRealBidButton);
      } else {
        onBidScrollHandled?.(pendingBidScrollIntent.requestId);
      }
    };

    rafId = window.requestAnimationFrame(tryScrollToRealBidButton);

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (settleRafId !== null) window.cancelAnimationFrame(settleRafId);
    };
  }, [pendingBidScrollIntent, vehicle.id, onBidScrollHandled]);

  const urgent = isCountdownUrgent(remainingSeconds);

  // Vista provisional para los demás anuncios sin ficha completa todavía
  if (!draft) {
    return (
      <section
        ref={sectionRef}
        aria-label={`Ficha provisional de ${vehicle.name}`}
        className="py-3 sm:py-5 max-w-2xl mx-auto"
      >
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 h-10 px-3.5 rounded-xl bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)] text-[#111315] font-bold text-sm hover:bg-[#EDF1F4] active:scale-[0.98] transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={2.4} />
            Volver
          </button>
        </div>

        <div className="bg-white rounded-[22px] p-3.5 sm:p-5 shadow-[0_2px_14px_rgba(15,23,42,0.07)]">
          <div className="relative w-full aspect-[4/3] rounded-[18px] overflow-hidden bg-[#E6EAEE]">
            {!imageError ? (
              <img
                src={vehicle.imageUrl}
                alt={vehicle.imageAlt}
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#E2E8EC] to-[#CFD8DF] text-[#47525C]">
                <Car className="w-10 h-10 opacity-65" />
                <span className="text-sm font-bold">{vehicle.name}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => onToggleFavorite(vehicle.id)}
              aria-label={
                isFavorite
                  ? `Quitar ${vehicle.name} de favoritos`
                  : `Guardar ${vehicle.name} en favoritos`
              }
              aria-pressed={isFavorite}
              className="absolute top-3 right-3 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
            >
              <span className="w-10 h-10 rounded-full bg-black/35 backdrop-blur-[2px] flex items-center justify-center">
                <Heart
                  className={`w-[22px] h-[22px] ${
                    isFavorite
                      ? 'fill-[#00C2D1] text-white'
                      : 'fill-transparent text-white'
                  }`}
                  strokeWidth={2.3}
                />
              </span>
            </button>
          </div>

          <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold text-[#111315] leading-tight">
            {vehicle.name}
          </h1>

          <div className="mt-4 grid grid-cols-2 gap-3 items-stretch">
            <div className="rounded-[16px] bg-[#F5F7F9] px-4 py-3 flex flex-col justify-center">
              <span className="text-[11px] font-bold text-[#4B535C] tracking-tight">
                Puja actual
              </span>
              <span className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#00A8B5] tabular-nums leading-none">
                {vehicle.auctionStatus === 'upcoming'
                  ? '—'
                  : formatEuro(vehicle.currentBid)}
              </span>
              {vehicle.auctionStatus === 'upcoming' ? (
                <span className="mt-1 text-[11px] font-semibold text-[#B45309]">
                  Apertura programada
                </span>
              ) : (
                typeof vehicle.bidCount === 'number' && (
                  <span className="mt-1 text-[11px] font-semibold text-[#5B636B] tabular-nums">
                    {vehicle.bidCount} pujas registradas
                  </span>
                )
              )}
            </div>

            <div className="rounded-[16px] bg-[#D7F5F7] px-3.5 py-3 flex flex-col items-center justify-center">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#111315]" strokeWidth={2.5} />
                <span className="text-[10px] sm:text-[11px] font-extrabold text-[#111315] tracking-tight whitespace-nowrap">
                  Tiempo restante
                </span>
              </div>
              <span
                className={`mt-1 text-xl sm:text-2xl font-extrabold tabular-nums leading-none ${
                  urgent ? 'text-[#DC2626]' : 'text-[#009AA6]'
                }`}
              >
                {formatCountdown(remainingSeconds)}
              </span>
            </div>
          </div>

          <button
            type="button"
            data-bid-cta="true"
            data-bid-vehicle-id={vehicle.id}
            disabled={vehicle.auctionStatus === 'upcoming' || isAuctionEnded}
            onClick={() => {
              if (vehicle.auctionStatus === 'upcoming' || isAuctionEnded) return;
              onBidClick(vehicle.id);
            }}
            className={`mt-4 w-full h-12 rounded-xl font-extrabold text-sm tracking-wide flex items-center justify-center gap-2 transition-all ${
              vehicle.auctionStatus === 'upcoming' || isAuctionEnded
                ? 'bg-[#E5EAEF] text-[#7A848E] cursor-not-allowed'
                : 'bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.985] text-white shadow-[0_6px_16px_rgba(0,181,194,0.28)] cursor-pointer'
            }`}
          >
            <Gavel
              className={`w-4 h-4 ${
                vehicle.auctionStatus === 'upcoming' || isAuctionEnded
                  ? 'text-[#7A848E]'
                  : 'text-white'
              }`}
              strokeWidth={2.4}
            />
            {isAuctionEnded
              ? 'Subasta finalizada'
              : vehicle.auctionStatus === 'upcoming'
              ? 'Subasta programada'
              : 'Pujar por este vehículo'}
          </button>
        </div>

        <div className="mt-4">
          <PendingDesignNotice
            subtitle="Esta es una vista provisional. Puedes abrir el Pontiac Firebird 3.4 V6 en portada para ver el diseño de ficha completa de solo lectura."
            onBackHome={onBackHome}
          />
        </div>
      </section>
    );
  }

  // ============================================================================
  // FICHA PÚBLICA COMPLETA DE SOLO LECTURA (COMPRADORES Y USUARIOS)
  // ============================================================================
  const docIndicator = computeDocumentalStatus(draft);
  const itvInfo = formatItvStatus(draft.itvStatus, draft.itvExpiryDate);

  const categoryTabs: { id: GalleryCategory; label: string; count: number }[] = [
    {
      id: 'exterior',
      label: 'Vista exterior',
      count: allPhotos.filter((p) => p.category === 'exterior').length,
    },
    {
      id: 'interior',
      label: 'Vista interior',
      count: allPhotos.filter((p) => p.category === 'interior').length,
    },
    {
      id: 'damages',
      label: 'Daños',
      count: allPhotos.filter((p) => p.category === 'damages').length,
    },
  ];

  const powerCombined =
    draft.powerHp && draft.powerKw
      ? `${draft.powerHp} CV / ${draft.powerKw} kW`
      : draft.powerHp
      ? `${draft.powerHp} CV`
      : draft.powerKw
      ? `${draft.powerKw} kW`
      : 'No indicada';

  const transmissionCombined = draft.gearsCount
    ? `${formatTransmissionLabel(draft.transmissionType)} · ${draft.gearsCount} vel.`
    : formatTransmissionLabel(draft.transmissionType);

  const technicalSpecs: { label: string; value: string }[] = [
    { label: 'Marca', value: draft.make || 'No indicada' },
    { label: 'Modelo', value: draft.model || 'No indicado' },
    { label: 'Generación', value: draft.generation || 'No indicada' },
    { label: 'Versión', value: draft.version || 'No indicada' },
    { label: 'Motor', value: draft.engineName || 'No indicado' },
    { label: 'Código de motor', value: draft.engineCode || 'No indicado' },
    {
      label: 'Cilindrada',
      value: draft.displacementCc
        ? `${Number(draft.displacementCc).toLocaleString('es-ES')} cc`
        : 'No indicada',
    },
    { label: 'Potencia', value: powerCombined },
    { label: 'Combustible', value: formatFuelLabel(draft.fuelType) },
    { label: 'Caja de cambios', value: transmissionCombined },
    { label: 'Año de fabricación', value: draft.manufactureYear || 'No indicado' },
    {
      label: 'Primera matriculación',
      value: draft.firstRegistrationYear || 'No indicada',
    },
    {
      label: 'Procedencia',
      value: formatOriginLabel(draft.origin, draft.originCountry),
    },
    {
      label: 'Carrocería / Plazas',
      value: [
        draft.bodyType,
        draft.seatsCount ? `${draft.seatsCount} plazas` : '',
        draft.doorsCount ? `${draft.doorsCount} puertas` : '',
      ]
        .filter(Boolean)
        .join(' · ') || 'No indicado',
    },
    {
      label: 'Kilometraje declarado',
      value: `${formatMileageNumber(draft.mileageKm)}${
        draft.mileageType ? ` · ${formatMileageType(draft.mileageType)}` : ''
      }`,
    },
    {
      label: 'Propietarios anteriores',
      value: draft.previousOwners || 'No indicado',
    },
    {
      label: 'Llaves y cierre',
      value: [
        draft.totalKeys ? `${draft.totalKeys} llaves` : '',
        draft.remoteKeys ? `${draft.remoteKeys} con mando` : '',
        draft.centralLocking === 'si' ? 'Cierre centralizado' : '',
        draft.alarm === 'si' ? 'Alarma' : '',
      ]
        .filter(Boolean)
        .join(' · ') || 'No indicado',
    },
  ];

  const maintenanceItems: { label: string; value: string; detail?: string }[] = [
    draft.lastServiceYear || draft.lastServiceType
      ? {
          label: 'Último mantenimiento',
          value: [
            draft.lastServiceYear,
            draft.lastServiceKm
              ? formatMileageNumber(draft.lastServiceKm)
              : '',
          ]
            .filter(Boolean)
            .join(' · '),
          detail: draft.lastServiceType || undefined,
        }
      : null,
    draft.serviceBook || draft.invoices
      ? {
          label: 'Libro y facturas',
          value: `Libro: ${formatYesNoUnknown(draft.serviceBook)} · Facturas: ${formatYesNoUnknown(draft.invoices)}`,
        }
      : null,
    draft.timingBeltChanged
      ? {
          label: 'Distribución',
          value: draft.timingBeltChanged,
          detail: [draft.timingBeltYear, draft.timingBeltKm ? formatMileageNumber(draft.timingBeltKm) : '']
            .filter(Boolean)
            .join(' · ') || undefined,
        }
      : null,
    draft.clutchReplaced
      ? {
          label: 'Embrague',
          value:
            draft.clutchReplaced === 'si'
              ? `Sustituido${draft.clutchYear ? ` (${draft.clutchYear})` : ''}`
              : formatYesNoUnknown(draft.clutchReplaced),
          detail: [
            draft.clutchKm ? formatMileageNumber(draft.clutchKm) : '',
            draft.flywheelType,
            draft.flywheelKitDetail,
          ]
            .filter(Boolean)
            .join(' · ') || undefined,
        }
      : null,
    draft.brakesStatus || draft.brakesDiscs || draft.brakesPads
      ? {
          label: 'Frenos',
          value: draft.brakesStatus || [draft.brakesDiscs, draft.brakesPads].filter(Boolean).join(' · '),
          detail: [
            draft.brakesYear,
            draft.brakesKm ? formatMileageNumber(draft.brakesKm) : '',
            draft.brakesNotes,
          ]
            .filter(Boolean)
            .join(' · ') || undefined,
        }
      : null,
    draft.coolingStatus || draft.coolingNotes
      ? {
          label: 'Refrigeración',
          value: draft.coolingStatus || 'Revisada',
          detail: draft.coolingNotes || undefined,
        }
      : null,
    draft.batteryReplaced || draft.electricalStatus
      ? {
          label: 'Batería y sistema eléctrico',
          value: [
            draft.batteryReplaced === 'si'
              ? `Batería sustituida${draft.batteryYear ? ` (${draft.batteryYear})` : ''}`
              : '',
            draft.electricalStatus,
          ]
            .filter(Boolean)
            .join(' · '),
          detail: draft.electricalNotes || undefined,
        }
      : null,
    draft.suspensionStatus || draft.suspensionRepairs.length > 0
      ? {
          label: 'Suspensión y dirección',
          value: draft.suspensionStatus || draft.suspensionRepairs.join(', '),
          detail: [
            draft.suspensionRepairs.join(', '),
            draft.suspensionYear,
          ]
            .filter(Boolean)
            .join(' · ') || undefined,
        }
      : null,
    draft.exhaustModification || draft.exhaustStatus
      ? {
          label: 'Sistema de escape',
          value: draft.exhaustStatus || 'Correcto',
          detail: draft.exhaustModification || undefined,
        }
      : null,
    draft.acType || draft.acWorking
      ? {
          label: 'Climatización / A/A',
          value: [draft.acType, draft.acWorking].filter(Boolean).join(' · '),
          detail: draft.acNotes || undefined,
        }
      : null,
    draft.bodyworkWorks.length > 0 || draft.bodyworkNotes
      ? {
          label: 'Carrocería y pintura',
          value: draft.bodyworkWorks.join(' · ') || 'Declarado por el vendedor',
          detail: draft.bodyworkNotes || undefined,
        }
      : null,
    draft.hasModifications === 'si'
      ? {
          label: 'Modificaciones',
          value: draft.modificationAreas.join(' · ') || 'Sí declaradas',
          detail: [draft.modificationNotes, draft.modificationHomologation]
            .filter(Boolean)
            .join(' · ') || undefined,
        }
      : null,
    draft.category === 'classic' && draft.classicOriginality
      ? {
          label: 'Originalidad (Clásico)',
          value: draft.classicOriginality,
          detail: draft.classicRestorationSummary || undefined,
        }
      : null,
  ].filter((x): x is { label: string; value: string; detail?: string } => Boolean(x));

  const goPrevPhoto = () => {
    if (filteredPhotos.length <= 1) return;
    scrollCarouselTo((activePhotoIndex - 1 + filteredPhotos.length) % filteredPhotos.length);
  };

  const goNextPhoto = () => {
    if (filteredPhotos.length <= 1) return;
    scrollCarouselTo((activePhotoIndex + 1) % filteredPhotos.length);
  };

  const jumpToDamagePhotos = () => {
    setActiveCategory('damages');
    setActivePhotoIndex(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderAuctionSummaryPanel = (isMobileVariant: boolean) => (
    <div
      className={`bg-white rounded-[20px] border border-black/[0.08] ${
        isMobileVariant ? 'p-4' : 'p-5'
      } space-y-4`}
    >
      {/* Metadatos limpios sin cápsulas */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-[#5B636B]">
          <span>{formatCategoryLabel(draft.category)}</span>
          {vehicle.auctionCode && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Lote {vehicle.auctionCode}</span>
            </>
          )}
        </div>

        <h1 className="text-xl sm:text-2xl font-extrabold text-[#111315] leading-tight [text-wrap:balance]">
          {vehicle.name}
        </h1>

        <p className="text-xs sm:text-[13px] font-semibold text-[#5B636B]">
          {[
            draft.version,
            draft.manufactureYear,
            formatMileageNumber(draft.mileageKm),
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>

        {(vehicle.location || vehicle.sellerHandle) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs font-medium text-[#4B535C]">
            {vehicle.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#009AA6]" />
                {vehicle.location}
              </span>
            )}
            {vehicle.sellerHandle && (
              <span className="inline-flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-[#5B636B]" />
                {vehicle.sellerHandle}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Puja actual + cuenta atrás en tiempo real (sin exponer precio orientativo ni precio de salida) */}
      <div className="grid grid-cols-2 gap-2.5 items-stretch pt-1 border-t border-black/[0.06]">
        <div className="rounded-[14px] bg-[#F5F7F9] px-3.5 py-3 flex flex-col justify-center">
          <span className="text-[11px] font-bold text-[#5B636B]">
            Puja actual
          </span>
          <span className="mt-1 text-2xl font-extrabold text-[#00A8B5] tabular-nums leading-none">
            {vehicle.auctionStatus === 'upcoming'
              ? '—'
              : formatEuro(vehicle.currentBid)}
          </span>
          {vehicle.auctionStatus === 'upcoming' ? (
            <span className="mt-1 text-[11px] font-semibold text-[#B45309]">
              Apertura programada
            </span>
          ) : (
            typeof vehicle.bidCount === 'number' && (
              <span className="mt-1 text-[11px] font-semibold text-[#5B636B] tabular-nums">
                {vehicle.bidCount} pujas registradas
              </span>
            )
          )}
        </div>

        <div
          className={`rounded-[14px] px-3 py-3 flex flex-col items-center justify-center text-center ${
            vehicle.auctionStatus === 'upcoming'
              ? 'bg-[#FEF3C7]'
              : 'bg-[#E8F8F9]'
          }`}
        >
          <div className="flex items-center gap-1 text-[11px] font-bold text-[#111315]">
            <Clock className="w-3.5 h-3.5" strokeWidth={2.4} />
            <span>
              {vehicle.auctionStatus === 'upcoming'
                ? 'Empieza en'
                : 'Tiempo restante'}
            </span>
          </div>
          <span
            className={`mt-1.5 text-xl sm:text-[22px] font-extrabold tabular-nums leading-none ${
              vehicle.auctionStatus === 'upcoming'
                ? 'text-[#B45309]'
                : urgent
                ? 'text-[#DC2626]'
                : 'text-[#009AA6]'
            }`}
          >
            {formatCountdown(remainingSeconds)}
          </span>
          <span className="mt-1 text-[10px] font-semibold text-[#5B636B]">
            {vehicle.auctionStatus === 'upcoming'
              ? 'Próximamente'
              : urgent
              ? 'Últimas 24 horas'
              : 'Subasta activa'}
          </span>
        </div>
      </div>

      {/* CTA principal + favorito */}
      <div className="space-y-2">
        {vehicle.auctionStatus === 'upcoming' ? (
          <div className="w-full h-12 px-4 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/30 text-[#92400E] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 text-center">
            <Clock className="w-4 h-4 shrink-0" strokeWidth={2.4} />
            Subasta programada · Próxima apertura
          </div>
        ) : (
          <button
            type="button"
            data-bid-cta="true"
            data-bid-vehicle-id={vehicle.id}
            data-bid-variant={isMobileVariant ? 'mobile' : 'desktop'}
            disabled={isAuctionEnded}
            onClick={() => {
              if (isAuctionEnded) return;
              onBidClick(vehicle.id);
            }}
            className={`w-full h-12 px-4 rounded-xl font-extrabold text-sm tracking-wide flex items-center justify-center gap-2 transition-all ${
              isAuctionEnded
                ? 'bg-[#E5EAEF] text-[#7A848E] cursor-not-allowed'
                : 'bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.985] text-white shadow-[0_6px_16px_rgba(0,181,194,0.28)] cursor-pointer'
            }`}
          >
            <Gavel
              className={`w-4 h-4 ${isAuctionEnded ? 'text-[#7A848E]' : 'text-white'}`}
              strokeWidth={2.4}
            />
            {isAuctionEnded ? 'Subasta finalizada' : 'Pujar por este vehículo'}
          </button>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onToggleFavorite(vehicle.id)}
            aria-pressed={isFavorite}
            className="w-full h-10 px-3 rounded-xl bg-[#F4F6F8] hover:bg-[#E9EEF2] text-[#111315] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 shrink-0 ${
                isFavorite ? 'fill-[#00B5C2] text-[#00B5C2]' : 'text-[#4B535C]'
              }`}
            />
            <span className="truncate">
              {isFavorite ? 'En favoritos' : 'Favoritos'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowShareModal(true)}
            className="w-full h-10 px-3 rounded-xl bg-[#F4F6F8] hover:bg-[#E9EEF2] text-[#111315] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-[#009AA6] shrink-0" strokeWidth={2.3} />
            <span className="truncate">Compartir</span>
          </button>
        </div>
      </div>

      {/* Resumen rápido verificable para el comprador */}
      <div className="pt-3 border-t border-black/[0.06] space-y-2 text-xs text-[#3D454D]">
        <div className="space-y-2 pb-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-[#111315]">
              Situación legal del vehículo
            </span>
            <span className="inline-flex items-center gap-1.5 font-extrabold shrink-0">
              <span
                aria-hidden="true"
                className={`w-2.5 h-2.5 rounded-full ${docIndicator.dotClass} shrink-0`}
              />
              <span
                className={
                  docIndicator.tone === 'ok'
                    ? 'text-[#15803D]'
                    : docIndicator.tone === 'warn'
                    ? 'text-[#C2410C]'
                    : 'text-[#B91C1C]'
                }
              >
                {docIndicator.color === 'verde'
                  ? 'Verde'
                  : docIndicator.color === 'naranja'
                  ? 'Naranja'
                  : 'Rojo'}
              </span>
            </span>
          </div>

          <div className="rounded-xl bg-[#F8FAFB] border border-black/[0.06] px-3 py-2 space-y-1 text-[11.5px]">
            {docIndicator.facts.map((fact) => (
              <div
                key={fact.id}
                className="flex items-center justify-between gap-2"
              >
                <span className="text-[#5B636B]">{fact.label}</span>
                <span
                  className={`font-extrabold text-right ${
                    fact.status === 'ok'
                      ? 'text-[#15803D]'
                      : fact.status === 'warn'
                      ? 'text-[#C2410C]'
                      : 'text-[#B91C1C]'
                  }`}
                >
                  {fact.value}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[#5B636B]">ITV</span>
          <ToneText tone={itvInfo.tone} text={itvInfo.label} />
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[#5B636B]">Testigos en cuadro</span>
          <ToneText
            tone={draft.hasWarningLights === 'no' ? 'ok' : 'warn'}
            text={draft.hasWarningLights === 'no' ? 'Sin testigos' : 'Sí declarados'}
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[#5B636B]">Integridad de ficha</span>
          <span className="inline-flex items-center gap-1 font-bold text-[#111315]">
            <Lock className="w-3.5 h-3.5 text-[#5B636B]" />
            Solo lectura
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <section
      ref={sectionRef}
      aria-label={`Ficha completa de subasta de ${vehicle.name}`}
      className="py-3 sm:py-5 max-w-6xl mx-auto"
    >
      {/* Barra superior de retorno y contexto */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 h-10 px-3.5 rounded-xl bg-white border border-black/[0.08] text-[#111315] font-bold text-sm hover:bg-[#F4F6F8] active:scale-[0.98] transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2.4} />
          Volver a subastas
        </button>

        <div className="flex items-center gap-2 text-xs font-semibold text-[#5B636B]">
          <Lock className="w-3.5 h-3.5 text-[#009AA6]" />
          <span>Ficha pública bloqueada · Datos declarados por el vendedor</span>
        </div>
      </div>

      {/* Layout principal de 2 columnas en escritorio y 1 columna fluida en móvil */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.55fr)_370px] gap-6 items-start">
        {/* COLUMNA IZQUIERDA: Galería categorizada + Ficha técnica completa */}
        <div className="min-w-0 space-y-6">
          {/* 1. VISUALIZACIÓN SUPERIOR: VISTA EXTERIOR · VISTA INTERIOR · DAÑOS (DESLIZABLE) */}
          <div className="space-y-3">
            {/* Selector de los 3 apartados fotográficos */}
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#F2F4F7] rounded-xl">
              {categoryTabs.map((tab) => {
                const active = activeCategory === tab.id;
                const isDamageTab = tab.id === 'damages';
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveCategory(tab.id)}
                    className={`px-2.5 sm:px-3.5 py-2 rounded-lg text-xs sm:text-[13px] font-extrabold whitespace-nowrap transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      active
                        ? isDamageTab
                          ? 'bg-white text-[#DC2626] shadow-sm'
                          : 'bg-white text-[#111315] shadow-sm'
                        : 'text-[#5B636B] hover:text-[#111315]'
                    }`}
                  >
                    {isDamageTab && (
                      <span className="w-2 h-2 rounded-full bg-[#DC2626] shrink-0" />
                    )}
                    <span className="truncate">{tab.label}</span>
                    <span className="tabular-nums opacity-75">({tab.count})</span>
                  </button>
                );
              })}
            </div>

            {/* Visor deslizable horizontalmente (swipe táctil + flechas + miniaturas) */}
            <div className="relative w-full aspect-[4/3] rounded-[20px] overflow-hidden bg-[#111315]">
              {filteredPhotos.length > 0 ? (
                <div
                  ref={carouselRef}
                  onScroll={handleCarouselScroll}
                  className="flex w-full h-full overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {filteredPhotos.map((item) => (
                    <div
                      key={item.id}
                      className="w-full h-full shrink-0 snap-center relative"
                    >
                      <img
                        src={item.src}
                        alt={item.caption}
                        draggable={false}
                        referrerPolicy="no-referrer"
                        onClick={() => setLightboxOpen(true)}
                        className="w-full h-full object-cover cursor-zoom-in select-none"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2.5 px-6 text-center bg-[#FFF7ED] text-[#9A3412]">
                  <span className="w-12 h-12 rounded-2xl bg-[#F97316] text-white flex items-center justify-center">
                    <CameraOff className="w-6 h-6" />
                  </span>
                  <span className="text-sm font-extrabold">
                    El vendedor no ha incluido imágenes en este apartado
                  </span>
                </div>
              )}

              {/* Círculo de situación documental y tráfico sobre la foto portada */}
              {activeCategory === 'exterior' && activePhotoIndex === 0 && (
                <span
                  role="img"
                  aria-label={`${docIndicator.shortLabel}. ${docIndicator.description}`}
                  title={`${docIndicator.shortLabel}: ${docIndicator.description}`}
                  className={`absolute top-3.5 left-3.5 z-10 w-4 h-4 rounded-full ${docIndicator.dotClass} ring-2 ring-white shadow-[0_2px_8px_rgba(0,0,0,0.45)]`}
                />
              )}

              {/* Controles superior derecho: ampliar + compartir + favorito */}
              <div className="absolute top-3 right-3 flex items-center gap-2 z-10">
                {currentPhoto && (
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label="Ampliar fotografía a pantalla completa"
                    className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-xs text-white flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowShareModal(true)}
                  aria-label={`Compartir ${vehicle.name}`}
                  className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-xs text-white flex items-center justify-center cursor-pointer active:scale-90 transition-all"
                >
                  <Share2 className="w-4 h-4" strokeWidth={2.3} />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(vehicle.id)}
                  aria-label={
                    isFavorite
                      ? `Quitar ${vehicle.name} de favoritos`
                      : `Guardar ${vehicle.name} en favoritos`
                  }
                  aria-pressed={isFavorite}
                  className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-xs text-white flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
                >
                  <Heart
                    className={`w-5 h-5 ${
                      isFavorite
                        ? 'fill-[#00C2D1] text-white'
                        : 'fill-transparent text-white'
                    }`}
                    strokeWidth={2.2}
                  />
                </button>
              </div>

              {/* Flechas anterior / siguiente */}
              {filteredPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrevPhoto}
                    aria-label="Fotografía anterior"
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={goNextPhoto}
                    aria-label="Fotografía siguiente"
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              {/* Pie de foto con contraste garantizado */}
              {currentPhoto && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-4 pt-8 pb-3 flex items-end justify-between gap-3 text-white">
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-semibold ${
                        currentPhoto.category === 'damages'
                          ? 'text-[#FCA5A5]'
                          : 'text-[#67E8F9]'
                      }`}
                    >
                      {currentPhoto.categoryLabel}
                    </p>
                    <p className="text-sm font-bold truncate">
                      {currentPhoto.caption}
                    </p>
                  </div>
                  <span className="text-xs font-bold tabular-nums shrink-0 text-white/90">
                    {activePhotoIndex + 1} / {filteredPhotos.length}
                  </span>
                </div>
              )}
            </div>

            {/* Tira deslizable de miniaturas del apartado activo */}
            {filteredPhotos.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {filteredPhotos.map((item, idx) => {
                  const selected = idx === activePhotoIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => scrollCarouselTo(idx)}
                      aria-label={`Ver ${item.caption}`}
                      className={`relative w-20 h-15 sm:w-24 sm:h-[72px] rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                        selected
                          ? activeCategory === 'damages'
                            ? 'border-[#DC2626] opacity-100'
                            : 'border-[#00B5C2] opacity-100'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={item.src}
                        alt={item.caption}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Panel de puja en móvil (visible bajo galería antes de los detalles) */}
          <div className="lg:hidden">{renderAuctionSummaryPanel(true)}</div>

          {/* 2. TIRA DE ESPECIFICACIONES CLAVE */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-px bg-black/[0.08] rounded-[16px] overflow-hidden border border-black/[0.08]">
            {[
              { label: 'Año', value: draft.manufactureYear || '—' },
              { label: 'Kilómetros', value: formatMileageNumber(draft.mileageKm) },
              { label: 'Combustible', value: formatFuelLabel(draft.fuelType) },
              { label: 'Cambio', value: formatTransmissionLabel(draft.transmissionType) },
              {
                label: 'Potencia',
                value: draft.powerHp ? `${draft.powerHp} CV` : '—',
              },
              {
                label: 'ITV',
                value:
                  resolveEffectiveItvStatus(draft.itvStatus, draft.itvExpiryDate) ===
                  'en_vigor'
                    ? 'En vigor'
                    : itvInfo.label,
              },
            ].map((item) => (
              <div key={item.label} className="bg-white px-3.5 py-3">
                <span className="block text-[11px] font-semibold text-[#5B636B]">
                  {item.label}
                </span>
                <span className="mt-0.5 block text-sm font-extrabold text-[#111315] tabular-nums truncate">
                  {item.value}
                </span>
              </div>
            ))}
          </div>

          {/* 2B. MAPA INTERACTIVO CON SILUETAS CAMARO 4ª GEN. (VISTA GENERAL + RUEDAS/DAÑOS/INTERIOR) */}
          <VehicleInspectionBlueprints draft={draft} vehicleName={vehicle.name} />

          {/* 2C. ESTADO ESPECÍFICO DEL PROYECTO (SOLO PARA FICHAS DE PROYECTO) */}
          {draft.category === 'project' && (
            <div className="bg-white rounded-[20px] border border-[#F59E0B]/35 p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-[#111315]">
                  Estado actual del proyecto
                </h2>
                <p className="text-xs text-[#5B636B]">
                  Información específica declarada por el vendedor sobre el grado de
                  desmontaje, piezas y operatividad.
                </p>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 text-sm">
                {[
                  { label: '¿Vehículo completo?', value: draft.projectState.isComplete },
                  { label: '¿Desmontado?', value: draft.projectState.isDisassembled },
                  { label: '¿Arranca?', value: draft.projectState.starts },
                  {
                    label: '¿Se mueve por sí solo?',
                    value: draft.projectState.movesByItself,
                  },
                  {
                    label: 'Estado de restauración',
                    value: draft.projectState.inRestoration,
                  },
                  { label: '¿Modificado?', value: draft.projectState.isModified },
                ]
                  .filter((row) => Boolean(row.value))
                  .map((row) => (
                    <div
                      key={row.label}
                      className="py-2.5 border-b border-black/[0.06] space-y-0.5"
                    >
                      <dt className="text-xs font-semibold text-[#5B636B]">
                        {row.label}
                      </dt>
                      <dd className="text-sm font-bold text-[#111315]">
                        {row.value}
                      </dd>
                    </div>
                  ))}
              </dl>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 text-sm text-[#3D454D] leading-relaxed">
                {draft.projectState.includedParts && (
                  <div className="rounded-2xl bg-[#F4FBF9] border border-[#0F766E]/15 p-3.5">
                    <h3 className="text-xs font-extrabold text-[#0F766E]">
                      Piezas y elementos incluidos
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-[#1F2933]">
                      {draft.projectState.includedParts}
                    </p>
                  </div>
                )}

                {draft.projectState.missingParts && (
                  <div className="rounded-2xl bg-[#FFF7ED] border border-[#EA580C]/20 p-3.5">
                    <h3 className="text-xs font-extrabold text-[#C2410C]">
                      Piezas faltantes declaradas
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-[#1F2933]">
                      {draft.projectState.missingParts}
                    </p>
                  </div>
                )}

                {draft.projectState.completedWorks && (
                  <div>
                    <h3 className="text-xs font-extrabold text-[#5B636B]">
                      Trabajos ya realizados
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm">
                      {draft.projectState.completedWorks}
                    </p>
                  </div>
                )}

                {draft.projectState.pendingWorks && (
                  <div>
                    <h3 className="text-xs font-extrabold text-[#5B636B]">
                      Trabajos pendientes estimados
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm">
                      {draft.projectState.pendingWorks}
                    </p>
                  </div>
                )}
              </div>

              {draft.projectState.notes && (
                <p className="text-xs sm:text-sm text-[#4B535C] pt-1 border-t border-black/[0.06]">
                  <strong className="text-[#111315]">Observaciones del proyecto: </strong>
                  {draft.projectState.notes}
                </p>
              )}
            </div>
          )}

          {/* 3. DESCRIPCIÓN DEL VENDEDOR */}
          <div className="bg-white rounded-[20px] border border-black/[0.08] p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="text-lg font-extrabold text-[#111315]">
                Descripción del vendedor
              </h2>
              <p className="mt-2 text-sm sm:text-[15px] text-[#2C333A] leading-relaxed">
                {draft.descriptionGeneral}
              </p>
            </div>

            {draft.descriptionCurrentState && (
              <div className="pt-4 border-t border-black/[0.06]">
                <h3 className="text-xs font-extrabold text-[#5B636B]">
                  Estado actual general
                </h3>
                <p className="mt-1.5 text-sm text-[#2C333A] leading-relaxed">
                  {draft.descriptionCurrentState}
                </p>
              </div>
            )}

            {draft.descriptionKnownDefects && (
              <div className="pt-4 border-t border-black/[0.06]">
                <h3 className="text-xs font-extrabold text-[#B45309]">
                  Defectos conocidos declarados con transparencia
                </h3>
                <p className="mt-1.5 text-sm text-[#2C333A] leading-relaxed">
                  {draft.descriptionKnownDefects}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-black/[0.06]">
              {draft.descriptionRepairs && (
                <div>
                  <h3 className="text-xs font-extrabold text-[#5B636B]">
                    Trabajos y mantenimiento realizados
                  </h3>
                  <p className="mt-1.5 text-sm text-[#2C333A] leading-relaxed">
                    {draft.descriptionRepairs}
                  </p>
                </div>
              )}

              {draft.descriptionBuyerCircumstances && (
                <div>
                  <h3 className="text-xs font-extrabold text-[#5B636B]">
                    Entrega y condiciones de recogida
                  </h3>
                  <p className="mt-1.5 text-sm text-[#2C333A] leading-relaxed">
                    {draft.descriptionBuyerCircumstances}
                  </p>
                </div>
              )}
            </div>

            {(draft.descriptionExtraEquipment || draft.descriptionAdditionalNotes) && (
              <div className="pt-4 border-t border-black/[0.06] space-y-2 text-sm text-[#3D454D] leading-relaxed">
                {draft.descriptionExtraEquipment && (
                  <p>
                    <strong className="text-[#111315]">Equipamiento incluido: </strong>
                    {draft.descriptionExtraEquipment}
                  </p>
                )}
                {draft.descriptionAdditionalNotes && (
                  <p>
                    <strong className="text-[#111315]">Nota del vendedor: </strong>
                    {draft.descriptionAdditionalNotes}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 4. FICHA TÉCNICA E IDENTIFICACIÓN */}
          <div className="bg-white rounded-[20px] border border-black/[0.08] p-5 sm:p-6">
            <h2 className="text-lg font-extrabold text-[#111315]">
              Ficha técnica e identificación
            </h2>
            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-8">
              {technicalSpecs.map((spec) => (
                <div
                  key={spec.label}
                  className="py-2.5 border-b border-black/[0.06] flex items-baseline justify-between gap-4 text-sm"
                >
                  <dt className="text-[#5B636B] font-medium shrink-0">
                    {spec.label}
                  </dt>
                  <dd className="text-[#111315] font-bold text-right tabular-nums">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* 5. DOCUMENTACIÓN, ITV Y SITUACIÓN ADMINISTRATIVA */}
          <div className="bg-white rounded-[20px] border border-black/[0.08] p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-[#111315]">
              Documentación, ITV y situación administrativa
            </h2>

            {/* Situación legal del vehículo: color asignado y sus 5 variables */}
            <div
              className={`rounded-2xl border p-4 space-y-3 ${docIndicator.cardClass}`}
            >
              <div className="flex items-center justify-between gap-2.5 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className={`w-4 h-4 rounded-full ${docIndicator.dotClass} ring-2 ring-white shadow-xs shrink-0`}
                  />
                  <div>
                    <h3 className="text-sm sm:text-[15px] font-extrabold leading-tight">
                      Situación legal del vehículo · Color{' '}
                      {docIndicator.color.toUpperCase()}
                    </h3>
                    <p className="text-[11px] font-bold opacity-85 mt-0.5">
                      {docIndicator.color === 'verde'
                        ? 'Todo favorable para circular'
                        : docIndicator.color === 'naranja'
                        ? 'Incapacitante leve para circular'
                        : 'Incapacitante para circular'}
                    </p>
                  </div>
                </div>
              </div>

              <p className="text-xs sm:text-[13px] font-semibold leading-relaxed">
                {docIndicator.description}
              </p>

              {/* Las 5 variables de la situación legal del vehículo */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {docIndicator.facts.map((fact) => (
                  <div
                    key={fact.id}
                    className="rounded-xl bg-white/90 border border-black/[0.06] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {fact.status === 'ok' ? (
                        <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                      ) : fact.status === 'warn' ? (
                        <AlertTriangle className="w-4 h-4 text-[#C2410C] shrink-0" />
                      ) : (
                        <X className="w-4 h-4 text-[#B91C1C] shrink-0" strokeWidth={2.8} />
                      )}
                      <span className="font-bold text-[#3D454D] truncate">
                        {fact.label}
                      </span>
                    </div>
                    <span
                      className={`font-extrabold shrink-0 ${
                        fact.status === 'ok'
                          ? 'text-[#15803D]'
                          : fact.status === 'warn'
                          ? 'text-[#C2410C]'
                          : 'text-[#B91C1C]'
                      }`}
                    >
                      {fact.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 text-sm">
              <div className="py-2.5 border-b border-black/[0.06] flex items-center justify-between gap-3">
                <dt className="text-[#5B636B] font-medium">Ficha técnica</dt>
                <dd className="text-right">
                  <ToneText
                    tone={
                      draft.fichaTecnica === 'si'
                        ? 'ok'
                        : draft.fichaTecnica === 'no'
                        ? 'bad'
                        : 'warn'
                    }
                    text={formatYesNoUnknown(draft.fichaTecnica)}
                  />
                </dd>
              </div>
              <div className="py-2.5 border-b border-black/[0.06] flex items-center justify-between gap-3">
                <dt className="text-[#5B636B] font-medium">Permiso de circulación</dt>
                <dd className="text-right">
                  <ToneText
                    tone={
                      draft.permisoCirculacion === 'si'
                        ? 'ok'
                        : draft.permisoCirculacion === 'no'
                        ? 'bad'
                        : 'warn'
                    }
                    text={formatYesNoUnknown(draft.permisoCirculacion)}
                  />
                </dd>
              </div>
              <div className="py-2.5 border-b border-black/[0.06] flex items-center justify-between gap-3">
                <dt className="text-[#5B636B] font-medium">Situación en Tráfico (DGT)</dt>
                <dd className="text-right">
                  <ToneText
                    tone={
                      draft.trafficStatus === 'alta'
                        ? 'ok'
                        : draft.trafficStatus === 'baja_temporal'
                        ? 'warn'
                        : 'bad'
                    }
                    text={formatTrafficStatus(draft.trafficStatus)}
                  />
                </dd>
              </div>
              <div className="py-2.5 border-b border-black/[0.06] flex items-center justify-between gap-3">
                <dt className="text-[#5B636B] font-medium">Seguro en vigor</dt>
                <dd className="text-right">
                  <ToneText
                    tone={draft.insuranceStatus === 'si' ? 'ok' : 'warn'}
                    text={formatYesNoUnknown(draft.insuranceStatus)}
                  />
                </dd>
              </div>
              <div className="py-2.5 border-b border-black/[0.06] flex items-center justify-between gap-3">
                <dt className="text-[#5B636B] font-medium">ITV</dt>
                <dd className="text-right">
                  <ToneText tone={itvInfo.tone} text={itvInfo.label} />
                </dd>
              </div>
              {draft.category === 'used' && draft.environmentalLabel && (
                <div className="py-2.5 border-b border-black/[0.06] flex items-center justify-between gap-3">
                  <dt className="text-[#5B636B] font-medium">
                    Etiqueta ambiental DGT
                  </dt>
                  <dd className="font-bold text-[#111315] text-right">
                    {formatEnvironmentalLabel(draft.environmentalLabel)}
                  </dd>
                </div>
              )}
            </dl>

            {(draft.documentationNotes || draft.trafficNotes || draft.itvNotes) && (
              <div className="space-y-2 pt-1 text-sm text-[#3D454D] leading-relaxed">
                {draft.documentationNotes && <p>{draft.documentationNotes}</p>}
                {draft.trafficNotes && <p>{draft.trafficNotes}</p>}
                {draft.itvNotes && (
                  <p>
                    <strong className="text-[#111315]">Observaciones ITV: </strong>
                    {draft.itvNotes}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 6. EXTERIOR, NEUMÁTICOS Y DAÑOS DECLARADOS */}
          <div className="bg-white rounded-[20px] border border-black/[0.08] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-extrabold text-[#111315]">
                Neumáticos y daños exteriores declarados
              </h2>
              <span className="text-xs font-semibold text-[#5B636B]">
                Rueda de repuesto: {formatYesNoUnknown(draft.hasSpareWheel)}
              </span>
            </div>

            {/* Tabla limpia de las 4 ruedas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
              {WHEEL_LABELS.map((wheel) => {
                const spec = draft.wheels[wheel.key];
                return (
                  <div
                    key={wheel.key}
                    className="py-3 border-b border-black/[0.06] space-y-1"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#111315]">
                        {wheel.label}
                      </span>
                      <span className="text-xs font-bold text-[#009AA6]">
                        {spec.condition || 'No indicado'}
                      </span>
                    </div>
                    <p className="text-xs text-[#4B535C]">
                      {[spec.treadDepth, spec.notes].filter(Boolean).join(' · ')}
                    </p>
                    {spec.damages && (
                      <p className="text-xs text-[#5B636B]">
                        Observación: {spec.damages}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {draft.hasSpareWheel === 'si' && draft.wheels.spare.notes && (
              <p className="text-xs text-[#4B535C]">
                <strong className="text-[#111315]">Rueda de repuesto: </strong>
                {[draft.wheels.spare.condition, draft.wheels.spare.notes]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}

            {/* Daños exteriores */}
            <div className="pt-4 border-t border-black/[0.06] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#111315]">
                  Defectos exteriores señalados
                </h3>
                {allPhotos.some((p) => p.category === 'damages') && (
                  <button
                    type="button"
                    onClick={jumpToDamagePhotos}
                    className="text-xs font-extrabold text-[#009AA6] hover:underline cursor-pointer"
                  >
                    Ver fotos de daños en la galería
                  </button>
                )}
              </div>

              {draft.exteriorDamageTypes.length > 0 && (
                <p className="text-sm font-bold text-[#B45309]">
                  {draft.exteriorDamageTypes.join(' · ')}
                </p>
              )}
              {draft.exteriorDamagesNotes && (
                <p className="text-sm text-[#3D454D] leading-relaxed">
                  {draft.exteriorDamagesNotes}
                </p>
              )}
            </div>
          </div>

          {/* 7. INTERIOR Y HABITÁCULO */}
          <div className="bg-white rounded-[20px] border border-black/[0.08] p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-[#111315]">
              Estado del interior y habitáculo
            </h2>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 text-sm">
              {INTERIOR_STATE_LABELS.map((item) => {
                const state = formatInteriorState(draft.interiorStates[item.key]);
                return (
                  <div
                    key={item.key}
                    className="py-2.5 border-b border-black/[0.06] flex items-center justify-between gap-3"
                  >
                    <dt className="text-[#5B636B] font-medium">{item.label}</dt>
                    <dd className="text-right">
                      <ToneText tone={state.tone} text={state.label} />
                    </dd>
                  </div>
                );
              })}
            </dl>

            {draft.interiorNotes && (
              <p className="text-sm text-[#3D454D] leading-relaxed pt-1">
                {draft.interiorNotes}
              </p>
            )}
          </div>

          {/* 8. MOTOR, MECÁNICA Y MANTENIMIENTO */}
          <div className="bg-white rounded-[20px] border border-black/[0.08] p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-[#111315]">
              Motor, mecánica y mantenimiento declarado
            </h2>

            <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
              {maintenanceItems.map((item) => (
                <div
                  key={item.label}
                  className="py-3 border-b border-black/[0.06] space-y-0.5"
                >
                  <dt className="text-xs font-semibold text-[#5B636B]">
                    {item.label}
                  </dt>
                  <dd className="text-sm font-bold text-[#111315]">{item.value}</dd>
                  {item.detail && (
                    <dd className="text-xs text-[#4B535C] leading-relaxed">
                      {item.detail}
                    </dd>
                  )}
                </div>
              ))}
            </dl>

            {draft.engineStepNotes && (
              <p className="text-sm text-[#3D454D] leading-relaxed pt-1">
                <strong className="text-[#111315]">Nota mecánica: </strong>
                {draft.engineStepNotes}
              </p>
            )}
          </div>

          {/* 9. AVERÍAS ACTUALES, ACCIDENTES Y USO ANTERIOR */}
          <div className="bg-white rounded-[20px] border border-black/[0.08] p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-[#111315]">
              Averías actuales, accidentes y uso anterior
            </h2>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 text-sm">
              <div className="py-2.5 border-b border-black/[0.06] flex items-center justify-between gap-3">
                <dt className="text-[#5B636B] font-medium">
                  Fallos o averías actuales
                </dt>
                <dd>
                  <ToneText
                    tone={draft.hasCurrentFaults === 'no' ? 'ok' : 'warn'}
                    text={
                      draft.hasCurrentFaults === 'si'
                        ? 'Sí declarados'
                        : formatYesNoUnknown(draft.hasCurrentFaults)
                    }
                  />
                </dd>
              </div>

              <div className="py-2.5 border-b border-black/[0.06] flex items-center justify-between gap-3">
                <dt className="text-[#5B636B] font-medium">
                  ¿Afecta a la conducción?
                </dt>
                <dd className="font-bold text-[#111315]">
                  {formatYesNoUnknown(draft.faultAffectsDriving)}
                </dd>
              </div>

              <div className="py-2.5 border-b border-black/[0.06] flex items-center justify-between gap-3">
                <dt className="text-[#5B636B] font-medium">
                  Testigos encendidos en cuadro
                </dt>
                <dd>
                  <ToneText
                    tone={draft.hasWarningLights === 'no' ? 'ok' : 'bad'}
                    text={formatYesNoUnknown(draft.hasWarningLights)}
                  />
                </dd>
              </div>

              <div className="py-2.5 border-b border-black/[0.06] flex items-center justify-between gap-3">
                <dt className="text-[#5B636B] font-medium">
                  Accidentes anteriores conocidos
                </dt>
                <dd>
                  <ToneText
                    tone={draft.hasPastAccidents === 'no' ? 'ok' : 'warn'}
                    text={formatYesNoUnknown(draft.hasPastAccidents)}
                  />
                </dd>
              </div>

              <div className="py-2.5 border-b border-black/[0.06] flex items-center justify-between gap-3 sm:col-span-2">
                <dt className="text-[#5B636B] font-medium">Uso anterior</dt>
                <dd className="font-bold text-[#111315] text-right">
                  {formatPreviousUse(draft.previousUse)}
                </dd>
              </div>
            </dl>

            {draft.faultSymptoms && (
              <p className="text-sm text-[#3D454D] leading-relaxed">
                <strong className="text-[#111315]">Detalle de fallos declarados: </strong>
                {draft.faultSymptoms}
              </p>
            )}
            {draft.accidentNotes && (
              <p className="text-sm text-[#3D454D] leading-relaxed">
                <strong className="text-[#111315]">Historial de carrocería / golpes: </strong>
                {draft.accidentNotes}
              </p>
            )}
            {draft.previousUseNotes && (
              <p className="text-sm text-[#3D454D] leading-relaxed">
                <strong className="text-[#111315]">Historial de uso: </strong>
                {draft.previousUseNotes}
              </p>
            )}
          </div>

          {/* 10. DECLARACIÓN DE VERACIDAD Y BLOQUEO DE SOLO LECTURA */}
          <div className="rounded-[20px] bg-[#F5F7F9] border border-black/[0.07] p-5 flex items-start gap-3.5">
            <ShieldCheck className="w-5 h-5 text-[#009AA6] shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs text-[#4B535C] leading-relaxed">
              <p className="font-extrabold text-[#111315] text-sm">
                Declaración de veracidad del vendedor · Ficha en modo solo lectura
              </p>
              <p>
                Todos los datos técnicos, estado de conservación y fotografías de esta
                ficha han sido declarados por el vendedor bajo declaración de
                veracidad y permanecen bloqueados sin posibilidad de modificación por
                parte de compradores o usuarios.
              </p>
              <p className="font-semibold text-[#5B636B] tabular-nums pt-0.5">
                {draft.veracityAcceptedAt
                  ? `Declarada el ${formatIsoDateEs(draft.veracityAcceptedAt)}`
                  : 'Declarada antes de publicación'}
                {draft.veracityDigest ? ` · Ref. ${draft.veracityDigest}` : ''}
              </p>
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA STICKY EN ESCRITORIO: Módulo contiguo de puja */}
        <aside className="hidden lg:block lg:sticky lg:top-[76px] space-y-4">
          {renderAuctionSummaryPanel(false)}
        </aside>
      </div>

      {/* LIGHTBOX A PANTALLA COMPLETA PARA INSPECCIONAR FOTOGRAFÍAS */}
      {lightboxOpen && currentPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Vista ampliada: ${currentPhoto.caption}`}
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-black/92 flex flex-col justify-between p-4 sm:p-6"
        >
          <div className="flex items-center justify-between gap-4 text-white">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#67E8F9]">
                {currentPhoto.categoryLabel}
              </p>
              <p className="text-sm sm:text-base font-bold truncate">
                {currentPhoto.caption}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs font-bold tabular-nums text-white/80">
                {activePhotoIndex + 1} / {filteredPhotos.length}
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Cerrar vista ampliada"
                className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex-1 flex items-center justify-center my-4 min-h-0"
          >
            <img
              src={currentPhoto.src}
              alt={currentPhoto.caption}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-full object-contain rounded-xl"
            />
            {filteredPhotos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrevPhoto}
                  aria-label="Fotografía anterior"
                  className="absolute left-1 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={goNextPhoto}
                  aria-label="Fotografía siguiente"
                  className="absolute right-1 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal de compartir subasta (enlace directo, WhatsApp, Instagram, Telegram y menú nativo) */}
      {showShareModal && (
        <ShareVehicleModal
          vehicle={vehicle}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </section>
  );
};
