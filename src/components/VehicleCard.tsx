import React, { useEffect, useState } from 'react';
import { Car, Clock, Gavel, Heart } from 'lucide-react';
import { PublishCategory, Vehicle } from '../types';
import { formatCountdown, formatEuro } from '../data/vehicles';
import { computeDocumentalStatus } from '../utils/publishScoring';
import {
  AuctionScheduleRecord,
  computeAuctionProgressSnapshot,
  DEFAULT_AUCTION_DURATION_SECONDS,
} from '../utils/auctionProgress';

interface VehicleCardProps {
  vehicle: Vehicle;
  remainingSeconds: number;
  schedule?: AuctionScheduleRecord;
  nowMs?: number;
  isFavorite: boolean;
  onToggleFavorite: (vehicleId: string) => void;
  onOpenVehicle: (vehicleId: string) => void;
  onBidClick?: (vehicleId: string) => void;
  /** Muestra el distintivo circular documental (verde/naranja/rojo) sobre la foto. Por defecto true. */
  showDocumentalIndicator?: boolean;
}

const CATEGORY_LABELS: Record<PublishCategory, string> = {
  used: 'Usado/Seminuevo',
  classic: 'Clásico',
  project: 'Proyecto',
};

function getCategoryLabel(vehicle: Vehicle): string | null {
  const category = vehicle.listingDraft?.category ?? vehicle.category;
  if (
    category === 'used' ||
    category === 'classic' ||
    category === 'project'
  ) {
    return CATEGORY_LABELS[category];
  }
  return null;
}

export const VehicleCard: React.FC<VehicleCardProps> = ({
  vehicle,
  remainingSeconds,
  schedule,
  nowMs,
  isFavorite,
  onToggleFavorite,
  onOpenVehicle,
  onBidClick,
  showDocumentalIndicator = true,
}) => {
  const [imageError, setImageError] = useState(false);
  const [showStatusLegend, setShowStatusLegend] = useState(false);

  const docIndicator = vehicle.listingDraft
    ? computeDocumentalStatus(vehicle.listingDraft)
    : null;
  const docTooltipItems = docIndicator
    ? docIndicator.color === 'rojo' && docIndicator.missingItems.length > 0
      ? docIndicator.missingItems
      : docIndicator.legendItems
    : [];
  const categoryLabel = getCategoryLabel(vehicle);
  const bidCount = vehicle.bidCount ?? 0;

  // Cálculo real y reactivo de progreso y fase a partir de las fechas efectivas del vehículo
  const effectiveNowMs = nowMs ?? Date.now();
  const fallbackTotalDurationMs =
    Math.max(DEFAULT_AUCTION_DURATION_SECONDS, vehicle.initialRemainingSeconds) *
    1000;
  const effectiveStartAtMs =
    schedule?.startAtMs ??
    (vehicle.auctionStatus === 'upcoming'
      ? effectiveNowMs + Math.max(0, remainingSeconds) * 1000
      : effectiveNowMs +
        Math.max(0, remainingSeconds) * 1000 -
        fallbackTotalDurationMs);
  const effectiveEndAtMs =
    schedule?.effectiveEndAtMs ??
    (vehicle.auctionStatus === 'upcoming'
      ? effectiveStartAtMs + fallbackTotalDurationMs
      : effectiveNowMs + Math.max(0, remainingSeconds) * 1000);

  const progressSnapshot = computeAuctionProgressSnapshot({
    startAtMs: effectiveStartAtMs,
    effectiveEndAtMs,
    nowMs: effectiveNowMs,
    auctionStatus: vehicle.auctionStatus,
  });

  const isBidUnavailable =
    progressSnapshot.isUpcoming || progressSnapshot.isEnded;

  // Clases visuales del círculo documental translúcido con «i» blanca:
  // misma opacidad (/85), mismo tamaño y mismo borde en los 3 colores (verde, naranja y rojo)
  const DOC_CIRCLE_BG_BY_COLOR = {
    verde: 'bg-[#1FA855]/85',
    naranja: 'bg-[#EA6B10]/85',
    rojo: 'bg-[#DC2626]/85',
  } as const;
  const docCircleBgClass = docIndicator
    ? DOC_CIRCLE_BG_BY_COLOR[docIndicator.color]
    : DOC_CIRCLE_BG_BY_COLOR.rojo;

  useEffect(() => {
    if (!showStatusLegend) return;
    const hideLegend = () => setShowStatusLegend(false);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowStatusLegend(false);
    };
    window.addEventListener('pointerup', hideLegend);
    window.addEventListener('pointercancel', hideLegend);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerup', hideLegend);
      window.removeEventListener('pointercancel', hideLegend);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showStatusLegend]);

  const handleFavoriteClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onToggleFavorite(vehicle.id);
  };

  const handleBidButtonClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (isBidUnavailable) return;
    onBidClick?.(vehicle.id);
  };

  const handleStatusPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignorar si el navegador no soporta captura de puntero
    }
    setShowStatusLegend(true);
  };

  const handleStatusPointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setShowStatusLegend(false);
  };

  const handleStatusClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
  };

  const handleStatusKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.stopPropagation();
      e.preventDefault();
      setShowStatusLegend((prev) => !prev);
    }
  };

  return (
    <article
      onClick={() => onOpenVehicle(vehicle.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenVehicle(vehicle.id);
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`Ver anuncio de ${vehicle.name}, puja actual ${formatEuro(vehicle.currentBid)}`}
      className="group h-full bg-white rounded-[20px] border border-black/[0.08] shadow-[0_3px_14px_rgba(15,23,42,0.07)] hover:shadow-[0_10px_26px_rgba(15,23,42,0.11)] transition-all duration-150 overflow-hidden flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2]"
    >
      {/* 1. Fotografía principal a ancho completo aprovechando al máximo el espacio visual */}
      <div className="relative w-full aspect-[4/4.65] sm:aspect-[4/4.3] rounded-t-[19px] rounded-b-[12px] overflow-hidden bg-[#E6EAEE] shrink-0">
        {!imageError ? (
          <img
            src={vehicle.imageUrl}
            alt={vehicle.imageAlt}
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-[#E6EAEE] text-[#47525C] p-3 text-center">
            <Car className="w-8 h-8 opacity-65" />
            <span className="text-xs font-bold">{vehicle.name}</span>
          </div>
        )}

        {/* Círculo de información documental con dimensiones, borde y opacidad idénticas en verde, naranja y rojo */}
        {showDocumentalIndicator && docIndicator && (
          <>
            <button
              type="button"
              onPointerDown={handleStatusPointerDown}
              onPointerUp={handleStatusPointerEnd}
              onPointerCancel={handleStatusPointerEnd}
              onLostPointerCapture={() => setShowStatusLegend(false)}
              onClick={handleStatusClick}
              onKeyDown={handleStatusKeyDown}
              onBlur={() => setShowStatusLegend(false)}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              aria-label={`Situación documental y legal del vehículo: ${docTooltipItems.join(', ')}`}
              className="absolute bottom-1 right-1 z-20 w-[38px] h-[38px] flex items-center justify-center rounded-full cursor-pointer select-none touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2D1]"
            >
              <span
                className={`w-[28px] h-[28px] sm:w-[30px] sm:h-[30px] shrink-0 box-border rounded-full ${docCircleBgClass} backdrop-blur-[4px] border-[1.5px] border-white/75 shadow-[0_2px_8px_rgba(0,0,0,0.34)] flex items-center justify-center transition-transform duration-150 ${
                  showStatusLegend ? 'scale-115' : ''
                }`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className="w-[15px] h-[15px] sm:w-[16px] sm:h-[16px] shrink-0 text-white fill-current"
                >
                  <circle cx="8" cy="4.1" r="1.45" />
                  <rect x="6.75" y="6.8" width="2.5" height="6.1" rx="1.15" />
                </svg>
              </span>
            </button>

            {showStatusLegend && (
              <div
                role="tooltip"
                className="pointer-events-none absolute bottom-2 left-1.5 right-10 sm:left-2 sm:right-11 z-30 max-w-[215px] rounded-[13px] bg-[#0B0C0E]/92 backdrop-blur-md border border-white/15 px-2.5 py-2 shadow-[0_10px_26px_rgba(0,0,0,0.38)] text-white"
              >
                <div className="flex items-center gap-1.5 pb-1.5 mb-1.5 border-b border-white/10">
                  <span
                    aria-hidden="true"
                    className={`w-2 h-2 rounded-full ${docIndicator.dotClass} shrink-0`}
                  />
                  <span
                    className={`text-[9px] sm:text-[9.5px] font-extrabold uppercase tracking-wider leading-none ${
                      docIndicator.color === 'verde'
                        ? 'text-[#4ADE80]'
                        : docIndicator.color === 'naranja'
                        ? 'text-[#FDBA74]'
                        : 'text-[#FCA5A5]'
                    }`}
                  >
                    Situación legal
                  </span>
                </div>

                <ul className="space-y-1">
                  {docTooltipItems.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-1.5 text-[10.5px] sm:text-[11px] font-bold leading-snug text-white/95"
                    >
                      <span
                        aria-hidden="true"
                        className={`w-1.5 h-1.5 rounded-full mt-[4.5px] shrink-0 ${
                          docIndicator.color === 'verde'
                            ? 'bg-[#4ADE80]'
                            : docIndicator.color === 'naranja'
                            ? 'bg-[#FB923C]'
                            : 'bg-[#F87171]'
                        }`}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        {/* Botón de favoritos en esquina superior derecha */}
        <button
          type="button"
          onClick={handleFavoriteClick}
          aria-label={
            isFavorite
              ? `Quitar ${vehicle.name} de favoritos`
              : `Guardar ${vehicle.name} en favoritos`
          }
          aria-pressed={isFavorite}
          className="absolute top-1 right-1 min-w-[42px] min-h-[42px] rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8C5]"
        >
          <span className="w-8 h-8 rounded-full bg-black/38 backdrop-blur-[2px] flex items-center justify-center">
            <Heart
              className={`w-[18px] h-[18px] transition-colors ${
                isFavorite
                  ? 'fill-[#00C2D1] text-white'
                  : 'fill-transparent text-white'
              }`}
              strokeWidth={2.3}
            />
          </span>
        </button>
      </div>

      {/* Cuerpo compacto y aprovechado de la plantilla matriz */}
      <div className="px-2 sm:px-3 pt-2 pb-2 sm:pb-2.5 flex-1 flex flex-col gap-1.5 sm:gap-2 min-w-0">
        {/* 2. Modelo / título compacto sin espacio en blanco sobrante */}
        <h2 className="w-full text-[13.5px] sm:text-[16px] font-extrabold text-[#111315] leading-[1.2] tracking-[-0.015em] line-clamp-2">
          {vehicle.name}
        </h2>

        {/* 3. Bloque inferior alineado: progreso + precio/PUJAR + metadata discreta */}
        <div className="mt-auto flex flex-col gap-1.5 sm:gap-2 min-w-0">
          {/* Indicador de tiempo restante + Barra de progreso temporal dinámica de 5 fases */}
          <div className="space-y-1 sm:space-y-1.5 min-w-0">
            <div className="flex items-center min-w-0">
              <div
                className={`inline-flex items-center gap-1 sm:gap-1.5 max-w-full rounded-full px-2 sm:px-2.5 py-[3px] sm:py-1 transition-colors duration-300 ${progressSnapshot.timerPillClass}`}
              >
                <Clock
                  className={`w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0 ${progressSnapshot.timerIconClass}`}
                  strokeWidth={2.4}
                />
                <span className="text-[8.5px] min-[390px]:text-[9.5px] sm:text-[11.5px] font-semibold leading-none whitespace-nowrap truncate">
                  {progressSnapshot.isEnded ? (
                    <strong className="font-extrabold">Subasta finalizada</strong>
                  ) : (
                    <>
                      {progressSnapshot.isUpcoming ? 'Empieza en:' : 'Tiempo restante:'}{' '}
                      <strong className="font-extrabold tabular-nums">
                        {formatCountdown(progressSnapshot.remainingSeconds)}
                      </strong>
                    </>
                  )}
                </span>
              </div>
            </div>

            {/* Barra continua verde -> amarillo -> naranja -> rojo con punto animado suavemente */}
            <div className="space-y-0.5 sm:space-y-1">
              <div
                role="progressbar"
                aria-label={`Progreso de la subasta de ${vehicle.name}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progressSnapshot.progressPercent)}
                aria-valuetext={`${progressSnapshot.message} (${Math.round(progressSnapshot.progressPercent)}%)`}
                className="relative h-3 sm:h-3.5 flex items-center"
              >
                <div className="w-full h-[5px] sm:h-[6px] rounded-full bg-[linear-gradient(90deg,#22C55E_0%,#84CC16_28%,#EAB308_52%,#F97316_76%,#DC2626_100%)]" />
                <span
                  aria-hidden="true"
                  style={{
                    left: `clamp(6px, ${progressSnapshot.progressPercent.toFixed(2)}%, calc(100% - 6px))`,
                  }}
                  className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-[11px] h-[11px] sm:w-[13px] sm:h-[13px] rounded-full border-2 border-white shadow-[0_1px_4px_rgba(0,0,0,0.32)] transition-[left,background-color] duration-500 ease-out ${progressSnapshot.markerBgClass}`}
                />
              </div>

              <div className="grid grid-cols-[auto_1fr_auto] items-baseline gap-1 min-h-[14px] sm:min-h-[16px]">
                <span className="text-[8.5px] sm:text-[10.5px] font-semibold text-[#4B535C] leading-none">
                  Inicio
                </span>
                <span
                  className={`text-[8.5px] sm:text-[10.5px] font-extrabold text-center leading-[1.15] transition-colors duration-300 ${progressSnapshot.messageTextClass}`}
                >
                  {progressSnapshot.message}
                </span>
                <span
                  className={`text-[8.5px] sm:text-[10.5px] font-semibold leading-none transition-colors duration-300 ${progressSnapshot.finTextClass}`}
                >
                  Fin
                </span>
              </div>
            </div>
          </div>

          {/* 4. Bloque principal de conversión: Precio actual + Botón destacado PUJAR */}
          <div className="flex items-center justify-between gap-1.5 sm:gap-2 min-w-0">
            <div className="min-w-0 flex-1 flex flex-col justify-center">
              <span className="text-[7.5px] sm:text-[9.5px] font-extrabold text-[#008C99] tracking-[0.02em] leading-none uppercase whitespace-nowrap">
                {progressSnapshot.isUpcoming ? 'PUJA DE SALIDA' : 'PUJA ACTUAL'}
              </span>
              <div className="mt-1 flex items-center gap-1 min-w-0">
                <span className="text-[15.5px] min-[390px]:text-[17px] sm:text-[21px] font-extrabold text-[#008F9C] tabular-nums leading-none tracking-[-0.02em] whitespace-nowrap">
                  {formatEuro(vehicle.currentBid)}
                </span>
                <Gavel
                  aria-hidden="true"
                  className="hidden sm:inline-block w-4 h-4 text-[#009AA6] shrink-0"
                  strokeWidth={2.2}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleBidButtonClick}
              disabled={isBidUnavailable}
              aria-label={
                isBidUnavailable
                  ? `Puja no disponible para ${vehicle.name}`
                  : `Pujar por ${vehicle.name}`
              }
              className={`shrink-0 h-8 sm:h-10 px-2.5 sm:px-4 rounded-full inline-flex items-center justify-center gap-1 sm:gap-1.5 font-extrabold text-[11px] sm:text-[13.5px] tracking-[0.01em] whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2] focus-visible:ring-offset-1 ${
                isBidUnavailable
                  ? 'bg-[#E5EAEF] text-[#7A848E] cursor-not-allowed'
                  : 'bg-gradient-to-b from-[#0FAFC0] to-[#0094A3] hover:from-[#0DA3B3] hover:to-[#008492] active:scale-[0.96] text-white shadow-[0_4px_12px_rgba(0,154,166,0.28)] cursor-pointer'
              }`}
            >
              <Gavel className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" strokeWidth={2.4} />
              <span>PUJAR</span>
            </button>
          </div>

          {/* 5. Información secundaria discreta: número de pujas y categoría */}
          {(categoryLabel || !progressSnapshot.isUpcoming) && (
            <div className="pt-1.5 border-t border-black/[0.06] flex items-center justify-between gap-1.5 min-w-0">
              {!progressSnapshot.isUpcoming ? (
                <span className="text-[9.5px] sm:text-[10.5px] font-semibold text-[#646E78] bg-[#F4F6F8] px-1.5 sm:px-2 py-[3px] rounded-md tabular-nums leading-none whitespace-nowrap shrink-0">
                  {bidCount === 0
                    ? 'Sin pujas'
                    : bidCount === 1
                    ? '1 puja'
                    : `${bidCount} pujas`}
                </span>
              ) : (
                <span className="text-[9.5px] sm:text-[10.5px] font-semibold text-[#646E78] bg-[#F4F6F8] px-1.5 sm:px-2 py-[3px] rounded-md leading-none whitespace-nowrap shrink-0">
                  Próximamente
                </span>
              )}

              {categoryLabel && (
                <span className="text-[9px] sm:text-[10.5px] font-semibold text-[#5E6770] bg-[#F6F8FA] border border-black/[0.08] px-1.5 sm:px-2 py-[3px] rounded-md leading-none truncate">
                  {categoryLabel}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
