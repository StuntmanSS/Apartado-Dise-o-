import React, { useState } from 'react';
import { Car, Clock, Heart } from 'lucide-react';
import { Vehicle } from '../types';
import { formatCountdown, formatEuro, isCountdownUrgent } from '../data/vehicles';

interface VehicleCardProps {
  vehicle: Vehicle;
  remainingSeconds: number;
  isFavorite: boolean;
  onToggleFavorite: (vehicleId: string) => void;
  onOpenVehicle: (vehicleId: string) => void;
}

export const VehicleCard: React.FC<VehicleCardProps> = ({
  vehicle,
  remainingSeconds,
  isFavorite,
  onToggleFavorite,
  onOpenVehicle,
}) => {
  const [imageError, setImageError] = useState(false);

  const handleFavoriteClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onToggleFavorite(vehicle.id);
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
      className="group bg-white rounded-[18px] border border-black/[0.05] shadow-[0_2px_10px_rgba(15,23,42,0.07)] hover:shadow-[0_6px_18px_rgba(15,23,42,0.11)] transition-all duration-150 active:scale-[0.985] flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2]"
    >
      {/* 1. Fotografía principal alta estilo Wallapop con esquinas redondeadas + 2. Corazón superpuesto */}
      <div className="relative w-full aspect-[3/4] rounded-[18px] overflow-hidden bg-[#E6EAEE]">
        {!imageError ? (
          <img
            src={vehicle.imageUrl}
            alt={vehicle.imageAlt}
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#E2E8EC] to-[#CFD8DF] text-[#47525C] p-3 text-center">
            <Car className="w-8 h-8 opacity-65" />
            <span className="text-xs font-bold">{vehicle.name}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleFavoriteClick}
          aria-label={
            isFavorite
              ? `Quitar ${vehicle.name} de favoritos`
              : `Guardar ${vehicle.name} en favoritos`
          }
          aria-pressed={isFavorite}
          className="absolute top-1.5 right-1.5 min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8C5]"
        >
          <span className="w-8 h-8 rounded-full bg-black/30 backdrop-blur-[2px] flex items-center justify-center">
            <Heart
              className={`w-[19px] h-[19px] transition-colors ${
                isFavorite
                  ? 'fill-[#00C2D1] text-white'
                  : 'fill-transparent text-white'
              }`}
              strokeWidth={2.3}
            />
          </span>
        </button>
      </div>

      {/* Contenido inferior exacto: 3. Nombre + 4/5. Puja actual + 6. Panel de tiempo restante */}
      <div className="px-2 sm:px-3 pt-2 pb-2 sm:pb-2.5 flex flex-col gap-1.5">
        <h2 className="text-[13.5px] sm:text-[15.5px] font-extrabold text-[#111315] leading-tight truncate">
          {vehicle.name}
        </h2>

        <div className="flex items-end justify-between gap-1.5">
          {/* Puja actual o puja de salida */}
          <div className="min-w-0 flex flex-col justify-end pb-0.5">
            <span className="text-[8.5px] sm:text-[10px] font-bold text-[#4B535C] tracking-tight leading-none uppercase">
              {vehicle.auctionStatus === 'upcoming'
                ? 'PUJA DE SALIDA'
                : 'PUJA ACTUAL'}
            </span>
            <span className="text-[15.5px] sm:text-[20px] font-extrabold text-[#00A8B5] tabular-nums leading-none mt-1 whitespace-nowrap">
              {formatEuro(vehicle.currentBid)}
            </span>
          </div>

          {/* Panel de tiempo restante o inicio programado */}
          <div
            className={`rounded-[10px] px-1.5 sm:px-2.5 py-1.5 flex flex-col items-center justify-center shrink-0 ${
              vehicle.auctionStatus === 'upcoming'
                ? 'bg-[#FEF3C7]'
                : 'bg-[#D7F5F7]'
            }`}
          >
            <div className="flex items-center gap-0.5 sm:gap-1">
              <Clock
                className="w-[10px] h-[10px] sm:w-[11px] sm:h-[11px] text-[#111315] shrink-0"
                strokeWidth={2.6}
              />
              <span className="text-[7px] sm:text-[8.5px] font-extrabold text-[#111315] tracking-tight leading-none whitespace-nowrap uppercase">
                {vehicle.auctionStatus === 'upcoming'
                  ? 'EMPIEZA EN'
                  : 'TIEMPO RESTANTE'}
              </span>
            </div>
            <span
              className={`text-[12.5px] sm:text-[15.5px] font-extrabold tabular-nums leading-none mt-1 tracking-tight whitespace-nowrap ${
                vehicle.auctionStatus === 'upcoming'
                  ? 'text-[#B45309]'
                  : isCountdownUrgent(remainingSeconds)
                  ? 'text-[#DC2626]'
                  : 'text-[#00A0AD]'
              }`}
            >
              {formatCountdown(remainingSeconds)}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
};
