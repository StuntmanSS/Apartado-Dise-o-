import React from 'react';
import { Vehicle } from '../types';
import { VehicleCard } from '../components/VehicleCard';
import favoritosOsoCamaroImg from '../assets/images/favoritos_oso_camaro.jpg';

interface FavoritesScreenProps {
  vehicles: Vehicle[];
  remainingByVehicle: Record<string, number>;
  favoriteIds: string[];
  onToggleFavorite: (vehicleId: string) => void;
  onOpenVehicle: (vehicleId: string) => void;
  onBackHome: () => void;
}

export const FavoritesScreen: React.FC<FavoritesScreenProps> = ({
  vehicles,
  remainingByVehicle,
  favoriteIds,
  onToggleFavorite,
  onOpenVehicle,
  onBackHome,
}) => {
  const favoriteVehicles = vehicles.filter((v) => favoriteIds.includes(v.id));

  return (
    <section aria-label="Vehículos favoritos" className="py-3 sm:py-5">
      <h1 className="text-lg sm:text-xl font-extrabold text-[#111315] mb-3 sm:mb-4">
        Favoritos
      </h1>

      {favoriteVehicles.length === 0 ? (
        <div className="bg-white rounded-[20px] py-8 sm:py-10 px-6 border border-black/[0.05] shadow-[0_2px_12px_rgba(15,23,42,0.06)] flex flex-col items-center justify-center text-center">
          <img
            src={favoritosOsoCamaroImg}
            alt="Osito triste sentado en el capó de un Camaro negro bajo un cielo estrellado con un corazón partido"
            referrerPolicy="no-referrer"
            className="w-72 sm:w-80 max-w-full h-auto object-contain select-none"
          />
          <p className="mt-3 text-lg font-extrabold text-[#111315]">
            Aún no tienes favoritos
          </p>
          <button
            type="button"
            onClick={onBackHome}
            className="mt-5 h-11 px-6 rounded-xl bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.98] text-white font-extrabold text-sm tracking-wide transition-all cursor-pointer"
          >
            VOLVER A INICIO
          </button>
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
              isFavorite={true}
              onToggleFavorite={onToggleFavorite}
              onOpenVehicle={onOpenVehicle}
            />
          ))}
        </div>
      )}
    </section>
  );
};
