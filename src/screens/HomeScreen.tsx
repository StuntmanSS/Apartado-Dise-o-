import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  CalendarClock,
  Check,
  Clock,
  Flame,
  ListFilter,
  Sparkles,
} from 'lucide-react';
import { PublishCategory, Vehicle } from '../types';
import { VehicleCard } from '../components/VehicleCard';

type AuctionFilterId =
  | 'ending_soon'
  | 'upcoming'
  | 'newest'
  | 'lowest_bid'
  | 'highest_bid'
  | 'most_bids';

interface FilterOption {
  id: AuctionFilterId;
  label: string;
  description: string;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
}

const CATEGORY_TABS: { id: PublishCategory; label: string }[] = [
  { id: 'used', label: 'Usados' },
  { id: 'classic', label: 'Clásicos' },
  { id: 'project', label: 'Proyectos' },
];

const FILTER_OPTIONS: FilterOption[] = [
  {
    id: 'ending_soon',
    label: 'Primeras en terminar',
    description: 'Subastas activas con menor tiempo restante',
    icon: Clock,
  },
  {
    id: 'upcoming',
    label: 'Próximamente',
    description: 'Vehículos programados para iniciar subasta',
    icon: CalendarClock,
  },
  {
    id: 'newest',
    label: 'Recién publicadas',
    description: 'Subastas activas con más tiempo por delante',
    icon: Sparkles,
  },
  {
    id: 'lowest_bid',
    label: 'Puja más baja',
    description: 'Ordenadas de menor a mayor importe actual',
    icon: ArrowUpNarrowWide,
  },
  {
    id: 'highest_bid',
    label: 'Puja más alta',
    description: 'Ordenadas de mayor a menor importe actual',
    icon: ArrowDownWideNarrow,
  },
  {
    id: 'most_bids',
    label: 'Más pujas',
    description: 'Subastas con mayor actividad de compradores',
    icon: Flame,
  },
];

interface HomeScreenProps {
  vehicles: Vehicle[];
  remainingByVehicle: Record<string, number>;
  favoriteIds: string[];
  onToggleFavorite: (vehicleId: string) => void;
  onOpenVehicle: (vehicleId: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  vehicles,
  remainingByVehicle,
  favoriteIds,
  onToggleFavorite,
  onOpenVehicle,
}) => {
  const [activeCategory, setActiveCategory] = useState<PublishCategory>('used');
  const [activeFilter, setActiveFilter] =
    useState<AuctionFilterId>('ending_soon');
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);

  const filterMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!filterMenuOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        filterMenuRef.current &&
        !filterMenuRef.current.contains(e.target as Node)
      ) {
        setFilterMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFilterMenuOpen(false);
    };

    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [filterMenuOpen]);

  // Filtra primero por tipología de ficha (Usados / Clásicos / Proyectos)
  const categoryVehicles = useMemo(
    () =>
      vehicles.filter((v) => {
        const fichaCategory = v.listingDraft?.category ?? v.category;
        return fichaCategory === activeCategory;
      }),
    [vehicles, activeCategory]
  );

  // Aplica el filtro/orden de pujas elegido en el menú de las rayitas
  const displayedVehicles = useMemo(() => {
    if (activeFilter === 'upcoming') {
      return categoryVehicles
        .filter((v) => v.auctionStatus === 'upcoming')
        .sort(
          (a, b) =>
            (remainingByVehicle[a.id] ?? a.startsInSeconds ?? 0) -
            (remainingByVehicle[b.id] ?? b.startsInSeconds ?? 0)
        );
    }

    const live = categoryVehicles.filter((v) => v.auctionStatus !== 'upcoming');

    switch (activeFilter) {
      case 'ending_soon':
        return [...live].sort(
          (a, b) =>
            (remainingByVehicle[a.id] ?? a.initialRemainingSeconds) -
            (remainingByVehicle[b.id] ?? b.initialRemainingSeconds)
        );
      case 'newest':
        return [...live].sort(
          (a, b) =>
            (remainingByVehicle[b.id] ?? b.initialRemainingSeconds) -
            (remainingByVehicle[a.id] ?? a.initialRemainingSeconds)
        );
      case 'lowest_bid':
        return [...live].sort((a, b) => a.currentBid - b.currentBid);
      case 'highest_bid':
        return [...live].sort((a, b) => b.currentBid - a.currentBid);
      case 'most_bids':
        return [...live].sort(
          (a, b) => (b.bidCount ?? 0) - (a.bidCount ?? 0)
        );
      default:
        return live;
    }
  }, [categoryVehicles, activeFilter, remainingByVehicle]);

  const activeFilterMeta =
    FILTER_OPTIONS.find((opt) => opt.id === activeFilter) ?? FILTER_OPTIONS[0];

  const categoryCounts = useMemo(() => {
    const counts: Record<PublishCategory, number> = {
      used: 0,
      classic: 0,
      project: 0,
    };
    for (const v of vehicles) {
      const cat = v.listingDraft?.category ?? v.category;
      const matchesStatus =
        activeFilter === 'upcoming'
          ? v.auctionStatus === 'upcoming'
          : v.auctionStatus !== 'upcoming';
      if (matchesStatus) {
        counts[cat] += 1;
      }
    }
    return counts;
  }, [vehicles, activeFilter]);

  return (
    <section aria-label="Subastas activas" className="py-3 sm:py-5 space-y-3.5">
      {/* Barra superior de 3 pestañas por tipología de ficha + botón de filtro de pujas */}
      <div className="flex items-center gap-2">
        <div
          role="tablist"
          aria-label="Tipología de vehículos"
          className="flex-1 grid grid-cols-3 gap-1 p-1 rounded-[14px] bg-[#F1F4F7] border border-black/[0.05]"
        >
          {CATEGORY_TABS.map((tab) => {
            const isSelected = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveCategory(tab.id)}
                className={`h-9 sm:h-10 px-2 sm:px-3 rounded-[11px] text-xs sm:text-sm font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  isSelected
                    ? 'bg-white text-[#111315] shadow-[0_1px_4px_rgba(15,23,42,0.10)]'
                    : 'text-[#5B636B] hover:text-[#111315]'
                }`}
              >
                <span className="truncate">{tab.label}</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    isSelected ? 'text-[#009AA6]' : 'text-[#87929C]'
                  }`}
                >
                  {categoryCounts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Botón con rayitas para menú de filtro de pujas */}
        <div ref={filterMenuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setFilterMenuOpen((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={filterMenuOpen}
            aria-label={`Filtrar pujas (${activeFilterMeta.label})`}
            className={`relative h-11 sm:h-12 w-11 sm:w-auto sm:px-3.5 rounded-[14px] border flex items-center justify-center gap-2 transition-all cursor-pointer ${
              filterMenuOpen || activeFilter !== 'ending_soon'
                ? 'bg-[#111315] border-[#111315] text-white'
                : 'bg-[#F1F4F7] border-black/[0.06] text-[#111315] hover:bg-[#E7ECEF]'
            }`}
          >
            <ListFilter className="w-5 h-5 shrink-0" strokeWidth={2.3} />
            <span className="hidden sm:inline text-xs font-extrabold whitespace-nowrap">
              Filtrar
            </span>
            {activeFilter !== 'ending_soon' && (
              <span
                aria-hidden="true"
                className="sm:hidden absolute top-2 right-2 w-2 h-2 rounded-full bg-[#00C2D1]"
              />
            )}
          </button>

          {filterMenuOpen && (
            <div
              role="menu"
              aria-label="Opciones de filtro de pujas"
              className="absolute right-0 mt-2 w-72 rounded-[18px] bg-white border border-black/[0.08] shadow-[0_16px_40px_rgba(15,23,42,0.16)] p-1.5 z-30"
            >
              <div className="px-3 py-2 border-b border-black/[0.06]">
                <p className="text-[11px] font-extrabold text-[#5B636B] uppercase tracking-wider">
                  Filtrar y ordenar pujas
                </p>
              </div>
              <div className="py-1 space-y-0.5">
                {FILTER_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const selected = activeFilter === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      onClick={() => {
                        setActiveFilter(option.id);
                        setFilterMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2.5 rounded-[12px] text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#EBF9FA] text-[#111315]'
                          : 'hover:bg-[#F5F7F9] text-[#2C333A]'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          selected ? 'text-[#009AA6]' : 'text-[#6B747E]'
                        }`}
                        strokeWidth={2.3}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold leading-tight">
                          {option.label}
                        </p>
                        <p className="text-[11px] text-[#5B636B] leading-snug mt-0.5">
                          {option.description}
                        </p>
                      </div>
                      {selected && (
                        <Check
                          className="w-4 h-4 text-[#009AA6] shrink-0 mt-0.5"
                          strokeWidth={2.6}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Línea discreta de contexto con el filtro activo */}
      <div className="flex items-center justify-between gap-2 px-0.5 text-xs">
        <p className="font-bold text-[#5B636B]">
          {activeFilter === 'upcoming' ? (
            <>
              <span className="text-[#B45309] font-extrabold">Próximamente</span>
              {' · '}
              {displayedVehicles.length}{' '}
              {displayedVehicles.length === 1
                ? 'subasta programada'
                : 'subastas programadas'}
            </>
          ) : (
            <>
              <span className="text-[#111315] font-extrabold">
                {activeFilterMeta.label}
              </span>
              {' · '}
              {displayedVehicles.length}{' '}
              {displayedVehicles.length === 1
                ? 'subasta activa'
                : 'subastas activas'}
            </>
          )}
        </p>

        {activeFilter !== 'ending_soon' && (
          <button
            type="button"
            onClick={() => setActiveFilter('ending_soon')}
            className="text-xs font-extrabold text-[#009AA6] hover:underline cursor-pointer"
          >
            Ver activas
          </button>
        )}
      </div>

      {/* Cuadrícula de vehículos filtrados */}
      {displayedVehicles.length === 0 ? (
        <div className="rounded-[20px] bg-[#F6F8FA] border border-black/[0.06] px-6 py-12 text-center space-y-2">
          <p className="text-sm font-extrabold text-[#111315]">
            No hay vehículos en esta vista ahora mismo
          </p>
          <p className="text-xs text-[#5B636B]">
            Cambia de pestaña o selecciona otro filtro de pujas.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-x-2.5 gap-y-4 sm:gap-4">
          {displayedVehicles.map((vehicle) => (
            <VehicleCard
              key={vehicle.id}
              vehicle={vehicle}
              remainingSeconds={
                remainingByVehicle[vehicle.id] ??
                (vehicle.auctionStatus === 'upcoming'
                  ? vehicle.startsInSeconds ?? vehicle.initialRemainingSeconds
                  : vehicle.initialRemainingSeconds)
              }
              isFavorite={favoriteIds.includes(vehicle.id)}
              onToggleFavorite={onToggleFavorite}
              onOpenVehicle={onOpenVehicle}
            />
          ))}
        </div>
      )}
    </section>
  );
};
