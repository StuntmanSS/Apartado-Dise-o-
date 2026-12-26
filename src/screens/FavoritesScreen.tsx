import React from 'react';
import { Gavel, Heart } from 'lucide-react';
import { Vehicle } from '../types';
import { VehicleCard } from '../components/VehicleCard';
import { AuctionScheduleMap } from '../utils/auctionProgress';
import favoritosOsoCamaroImg from '../assets/images/favoritos_oso_camaro.jpg';

interface FavoritesScreenProps {
  vehicles: Vehicle[];
  remainingByVehicle: Record<string, number>;
  auctionSchedules: AuctionScheduleMap;
  nowMs: number;
  favoriteIds: string[];
  onToggleFavorite: (vehicleId: string) => void;
  onOpenVehicle: (vehicleId: string) => void;
  onBidClick: (vehicleId: string) => void;
  onOpenDiscoverMatch: () => void;
}

export const FavoritesScreen: React.FC<FavoritesScreenProps> = ({
  vehicles,
  remainingByVehicle,
  auctionSchedules,
  nowMs,
  favoriteIds,
  onToggleFavorite,
  onOpenVehicle,
  onBidClick,
  onOpenDiscoverMatch,
}) => {
  const favoriteVehicles = vehicles.filter((v) => favoriteIds.includes(v.id));

  return (
    <section aria-label="Vehículos favoritos" className="py-3 sm:py-5">
      <div className="flex items-center justify-between gap-2 mb-4 sm:mb-5">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-[22px] sm:text-2xl font-extrabold text-[#111315] tracking-[-0.015em] leading-none truncate">
            Favoritos
          </h1>
          <span
            aria-label={`${favoriteVehicles.length} favoritos`}
            className="inline-flex items-center justify-center min-w-[26px] h-[26px] px-1.5 rounded-full bg-[#00A8B5] text-white text-sm font-extrabold tabular-nums leading-none shrink-0"
          >
            {favoriteVehicles.length}
          </span>
        </div>

        {favoriteVehicles.length > 0 && (
          <button
            type="button"
            onClick={onOpenDiscoverMatch}
            className="h-8 sm:h-9 px-3 sm:px-3.5 rounded-full bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.98] text-white font-extrabold text-[11px] sm:text-xs tracking-normal transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2]"
          >
            Seguir descubriendo
          </button>
        )}
      </div>

      {favoriteVehicles.length === 0 ? (
        <div className="w-full max-w-[430px] mx-auto pt-1 sm:pt-2">
          {/* Capas superiores apiladas sutiles estilo mazo de tarjetas */}
          <div
            aria-hidden="true"
            className="mx-7 sm:mx-8 h-3 rounded-t-[18px] bg-[#ECEFF3] border border-b-0 border-[#CFD6DF]"
          />
          <div
            aria-hidden="true"
            className="mx-3.5 sm:mx-4 -mt-1.5 h-3.5 rounded-t-[20px] bg-[#F5F7FA] border border-b-0 border-[#C8D0DA]"
          />

          {/* Tarjeta principal del estado vacío */}
          <div className="-mt-1.5 bg-white rounded-[24px] px-5 sm:px-7 pt-5 sm:pt-6 pb-7 sm:pb-8 border border-[#D4DBE4] shadow-[0_10px_28px_rgba(15,23,42,0.09)] flex flex-col items-center justify-center text-center">
            <img
              src={favoritosOsoCamaroImg}
              alt="Osito triste sentado en el capó de un Camaro negro bajo un cielo estrellado con un corazón partido"
              referrerPolicy="no-referrer"
              className="w-full max-w-[330px] sm:max-w-[360px] h-auto object-contain select-none"
            />

            <h2 className="mt-3 sm:mt-4 text-[22px] sm:text-[26px] font-extrabold text-[#111315] tracking-[-0.02em] leading-tight">
              Aún no tienes favoritos
            </h2>

            <p className="mt-2.5 text-[14.5px] sm:text-[15.5px] font-medium text-[#2A3138] leading-snug max-w-[310px]">
              ¡Haz match con el coche de tus sueños!
              <br />
              Dale{' '}
              <Heart
                aria-label="corazón"
                className="inline-block w-4 h-4 fill-[#EF3B39] text-[#EF3B39] align-[-2px] mx-0.5"
                strokeWidth={2}
              />{' '}
              a las subastas que te enamoren.
            </p>

            <button
              type="button"
              onClick={onOpenDiscoverMatch}
              className="mt-6 w-full max-w-[330px] min-h-[54px] px-5 py-3 rounded-full bg-gradient-to-b from-[#23C4D0] to-[#12A9B7] hover:from-[#1DB9C5] hover:to-[#0E9BA8] active:scale-[0.985] text-white font-extrabold text-[13.5px] sm:text-[15px] tracking-[0.02em] uppercase shadow-[0_8px_22px_rgba(0,180,197,0.34)] transition-all cursor-pointer inline-flex items-center justify-center gap-2.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2] focus-visible:ring-offset-2"
            >
              <Gavel className="w-5 h-5 shrink-0 text-white" strokeWidth={2.2} />
              <span>DESCUBRE TU PRÓXIMO MATCH</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-x-2.5 gap-y-4 sm:gap-4">
          {favoriteVehicles.map((vehicle) => (
            <VehicleCard
              key={vehicle.id}
              vehicle={vehicle}
              remainingSeconds={
                remainingByVehicle[vehicle.id] ?? vehicle.initialRemainingSeconds
              }
              schedule={auctionSchedules[vehicle.id]}
              nowMs={nowMs}
              isFavorite={true}
              showDocumentalIndicator={false}
              onToggleFavorite={onToggleFavorite}
              onOpenVehicle={onOpenVehicle}
              onBidClick={onBidClick}
            />
          ))}
        </div>
      )}
    </section>
  );
};
