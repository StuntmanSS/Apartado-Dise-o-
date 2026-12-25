import React, { useEffect, useState } from 'react';
import { Car, Clock, FileText, Heart } from 'lucide-react';
import { PublishCategory, Vehicle } from '../types';
import { formatCountdown, formatEuro } from '../data/vehicles';
import { computeDocumentalStatus } from '../utils/publishScoring';

interface VehicleCardProps {
  vehicle: Vehicle;
  remainingSeconds: number;
  isFavorite: boolean;
  onToggleFavorite: (vehicleId: string) => void;
  onOpenVehicle: (vehicleId: string) => void;
}

const ONE_HOUR_SECONDS = 3600;
const TWENTY_FOUR_HOURS_SECONDS = 24 * 3600;

type TimerVisualLevel = 'upcoming' | 'normal' | 'attention' | 'urgent';

const CATEGORY_LABELS: Record<PublishCategory, string> = {
  used: 'Usado/Seminuevo',
  classic: 'Clásico',
  project: 'Proyecto',
};

function getTimerVisualLevel(
  auctionStatus: Vehicle['auctionStatus'],
  totalSeconds: number
): TimerVisualLevel {
  if (auctionStatus === 'upcoming') return 'upcoming';
  const safe = Math.max(0, Math.floor(totalSeconds));
  if (safe < ONE_HOUR_SECONDS) return 'urgent';
  if (safe < TWENTY_FOUR_HOURS_SECONDS) return 'attention';
  return 'normal';
}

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
  isFavorite,
  onToggleFavorite,
  onOpenVehicle,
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
  const timerLevel = getTimerVisualLevel(vehicle.auctionStatus, remainingSeconds);
  const bidCount = vehicle.bidCount ?? 0;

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

  const timerStyles: Record<
    TimerVisualLevel,
    { container: string; icon: string; label: string; value: string }
  > = {
    normal: {
      container: 'bg-[#E6F8F9] border border-[#00B5C2]/20',
      icon: 'text-[#009AA6]',
      label: 'text-[#111315]',
      value: 'text-[#008E99]',
    },
    attention: {
      container: 'bg-[#FEF3C7] border border-[#D97706]/25',
      icon: 'text-[#B45309]',
      label: 'text-[#78350F]',
      value: 'text-[#B45309]',
    },
    urgent: {
      container: 'bg-[#FEE2E2] border border-[#DC2626]/25',
      icon: 'text-[#DC2626]',
      label: 'text-[#7F1D1D]',
      value: 'text-[#DC2626]',
    },
    upcoming: {
      container: 'bg-[#F3F5F7] border border-black/[0.08]',
      icon: 'text-[#4B535C]',
      label: 'text-[#4B535C]',
      value: 'text-[#111315]',
    },
  };

  const activeTimerStyle = timerStyles[timerLevel];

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
      className="group h-full bg-white rounded-[18px] border border-black/[0.06] shadow-[0_2px_10px_rgba(15,23,42,0.06)] hover:shadow-[0_8px_22px_rgba(15,23,42,0.10)] transition-all duration-150 active:scale-[0.985] flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2]"
    >
      {/* 1. Fotografía principal del vehículo + Favoritos + Distintivo documental */}
      <div className="relative w-full aspect-[3/4] rounded-t-[18px] rounded-b-[14px] overflow-hidden bg-[#E6EAEE] shrink-0">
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

        {/* Distintivo documental discreto con icono de documento e interacción original al mantener pulsado */}
        {docIndicator && (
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
              aria-label={`Situación legal del vehículo: ${docTooltipItems.join(', ')}`}
              className="absolute bottom-1 right-1 z-20 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full cursor-pointer select-none touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2D1]"
            >
              <span
                className={`w-[22px] h-[22px] sm:w-[24px] sm:h-[24px] rounded-full ${docIndicator.dotClass} text-white ring-2 ring-white shadow-[0_2px_8px_rgba(0,0,0,0.38)] flex items-center justify-center transition-transform duration-150 ${
                  showStatusLegend ? 'scale-125' : ''
                }`}
              >
                <FileText
                  className="w-3 h-3 sm:w-3.5 sm:h-3.5"
                  strokeWidth={2.4}
                />
              </span>
            </button>

            {showStatusLegend && (
              <div
                role="tooltip"
                className="pointer-events-none absolute bottom-2 left-1.5 right-10 sm:left-2 sm:right-11 z-30 max-w-[205px] rounded-[13px] bg-[#0B0C0E]/92 backdrop-blur-md border border-white/15 px-2.5 py-2 shadow-[0_10px_26px_rgba(0,0,0,0.38)] text-white"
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
          className="absolute top-1 right-1 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8C5]"
        >
          <span className="w-8 h-8 rounded-full bg-black/32 backdrop-blur-[2px] flex items-center justify-center">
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

      {/* Cuerpo de tarjeta: 2. Nombre -> 3. Puja actual + 4. Tiempo restante -> 6/7. Pujas y Categoría */}
      <div className="px-2 sm:px-3 pt-2 pb-2.5 flex-1 flex flex-col gap-2">
        {/* 2. Nombre del vehículo con altura fija reservada para 2 líneas */}
        <div className="h-[34px] sm:h-[40px] shrink-0 flex items-start overflow-hidden">
          <h2 className="w-full text-[13.5px] sm:text-[15.5px] font-extrabold text-[#111315] leading-[1.24] tracking-[-0.01em] line-clamp-2">
            {vehicle.name}
          </h2>
        </div>

        {/* 3. Puja actual (1 línea) y 4. Tiempo restante (dimensiones uniformes) */}
        <div className="flex items-end justify-between gap-1 sm:gap-1.5 min-h-[38px] sm:min-h-[44px]">
          <div className="min-w-0 flex-1 flex flex-col justify-end pb-0.5">
            <span className="text-[7.5px] sm:text-[9.5px] font-bold text-[#5B636B] tracking-tight leading-none uppercase whitespace-nowrap">
              {vehicle.auctionStatus === 'upcoming'
                ? 'PUJA DE SALIDA'
                : 'PUJA ACTUAL'}
            </span>
            <span className="text-[16px] sm:text-[20.5px] font-extrabold text-[#00A5B1] tabular-nums leading-none tracking-[-0.02em] mt-1 whitespace-nowrap">
              {formatEuro(vehicle.currentBid)}
            </span>
          </div>

          <div
            className={`rounded-[10px] px-1.5 sm:px-2 w-[78px] sm:w-[104px] h-[38px] sm:h-[44px] flex flex-col items-center justify-center shrink-0 ${activeTimerStyle.container}`}
          >
            <div className="flex items-center gap-0.5 sm:gap-1">
              <Clock
                className={`w-[9px] h-[9px] sm:w-[11px] sm:h-[11px] shrink-0 ${activeTimerStyle.icon}`}
                strokeWidth={2.5}
              />
              <span
                className={`text-[6.5px] sm:text-[8.2px] font-extrabold tracking-tight leading-none whitespace-nowrap uppercase ${activeTimerStyle.label}`}
              >
                {vehicle.auctionStatus === 'upcoming'
                  ? 'EMPIEZA EN'
                  : 'TIEMPO RESTANTE'}
              </span>
            </div>
            <span
              className={`text-[11.5px] sm:text-[15px] font-extrabold tabular-nums leading-none mt-1 tracking-tight whitespace-nowrap ${activeTimerStyle.value}`}
            >
              {formatCountdown(remainingSeconds)}
            </span>
          </div>
        </div>

        {/* 6. Categoría (si disponible) y 7. Número de pujas alineados en zona inferior */}
        {(categoryLabel || vehicle.auctionStatus !== 'upcoming') && (
          <div className="mt-auto pt-1.5 border-t border-black/[0.05] min-h-[24px] flex items-center justify-between gap-1.5 min-w-0">
            {vehicle.auctionStatus !== 'upcoming' ? (
              <span className="text-[10px] sm:text-[11px] font-semibold text-[#6E7781] tabular-nums leading-none whitespace-nowrap shrink-0">
                {bidCount === 0
                  ? 'Sin pujas'
                  : bidCount === 1
                  ? '1 puja'
                  : `${bidCount} pujas`}
              </span>
            ) : (
              <span className="text-[10px] sm:text-[11px] font-semibold text-[#6E7781] leading-none whitespace-nowrap shrink-0">
                Próximamente
              </span>
            )}

            {categoryLabel && (
              <span className="text-[9.5px] sm:text-[10.5px] font-bold text-[#525A62] leading-none px-1.5 py-[3px] rounded-md bg-[#F4F6F8] border border-black/[0.06] truncate">
                {categoryLabel}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
};

