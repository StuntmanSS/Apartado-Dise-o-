import React, { useMemo } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Vehicle } from '../types';
import { VehicleCard } from '../components/VehicleCard';
import { AuctionScheduleMap } from '../utils/auctionProgress';
import {
  applyHomeFilters,
  countActiveHomeFilters,
  HomeFiltersSheet,
  HomeFiltersState,
} from '../components/HomeFiltersSheet';

interface HomeScreenProps {
  vehicles: Vehicle[];
  remainingByVehicle: Record<string, number>;
  auctionSchedules: AuctionScheduleMap;
  nowMs: number;
  favoriteIds: string[];
  filters: HomeFiltersState;
  isFiltersOpen: boolean;
  onOpenFilters: () => void;
  onCloseFilters: () => void;
  onApplyFilters: (next: HomeFiltersState) => void;
  onClearFilters: () => void;
  onToggleFavorite: (vehicleId: string) => void;
  onOpenVehicle: (vehicleId: string) => void;
  onBidClick: (vehicleId: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  vehicles,
  remainingByVehicle,
  auctionSchedules,
  nowMs,
  favoriteIds,
  filters,
  isFiltersOpen,
  onOpenFilters,
  onCloseFilters,
  onApplyFilters,
  onClearFilters,
  onToggleFavorite,
  onOpenVehicle,
  onBidClick,
}) => {
  const displayedVehicles = useMemo(
    () => applyHomeFilters(vehicles, filters, remainingByVehicle),
    [vehicles, filters, remainingByVehicle]
  );

  const activeFilterCount = countActiveHomeFilters(filters);

  return (
    <section aria-label="Subastas activas" className="pt-2.5 pb-4 sm:py-5 space-y-3">
      {/* Barra discreta únicamente cuando hay filtros u ordenación personalizada activos */}
      {activeFilterCount > 0 && (
        <div className="flex items-center justify-between gap-2 px-0.5 text-xs">
          <button
            type="button"
            onClick={onOpenFilters}
            className="inline-flex items-center gap-1.5 font-extrabold text-[#111315] hover:text-[#009AA6] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#00A5B1]" strokeWidth={2.4} />
            <span className="tabular-nums">
              {displayedVehicles.length}{' '}
              {displayedVehicles.length === 1
                ? 'resultado'
                : 'resultados'}
            </span>
            <span className="text-[#6B747E] font-bold">
              · {activeFilterCount}{' '}
              {activeFilterCount === 1 ? 'filtro activo' : 'filtros activos'}
            </span>
          </button>

          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex items-center gap-1 text-xs font-extrabold text-[#009AA6] hover:underline cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.4} />
            <span>Limpiar filtros</span>
          </button>
        </div>
      )}

      {/* Cuadrícula principal de vehículos activos (2 columnas en móvil) */}
      {displayedVehicles.length === 0 ? (
        <div className="rounded-[20px] bg-[#F6F8FA] border border-black/[0.06] px-5 py-12 text-center space-y-3.5">
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-[#111315]">
              No hay vehículos activos con estos filtros
            </p>
            <p className="text-xs text-[#5B636B]">
              Prueba a ampliar los criterios o limpia los filtros para ver todas las subastas activas.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClearFilters}
              className="h-10 px-4 rounded-full bg-[#00B8C5] hover:bg-[#00A5B1] text-white text-xs font-extrabold transition-colors cursor-pointer"
            >
              Limpiar filtros
            </button>
            <button
              type="button"
              onClick={onOpenFilters}
              className="h-10 px-4 rounded-full bg-white border border-black/[0.12] hover:bg-[#EEF2F5] text-[#111315] text-xs font-extrabold transition-colors cursor-pointer"
            >
              Ajustar filtros
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-x-2.5 gap-y-4 sm:gap-4">
          {displayedVehicles.map((vehicle) => (
            <VehicleCard
              key={vehicle.id}
              vehicle={vehicle}
              remainingSeconds={
                remainingByVehicle[vehicle.id] ?? vehicle.initialRemainingSeconds
              }
              schedule={auctionSchedules[vehicle.id]}
              nowMs={nowMs}
              isFavorite={favoriteIds.includes(vehicle.id)}
              onToggleFavorite={onToggleFavorite}
              onOpenVehicle={onOpenVehicle}
              onBidClick={onBidClick}
            />
          ))}
        </div>
      )}

      <HomeFiltersSheet
        isOpen={isFiltersOpen}
        vehicles={vehicles}
        remainingByVehicle={remainingByVehicle}
        appliedFilters={filters}
        onClose={onCloseFilters}
        onApply={onApplyFilters}
        onClear={onClearFilters}
      />
    </section>
  );
};

