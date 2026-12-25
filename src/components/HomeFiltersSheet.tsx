import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Check,
  Clock,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { PublishCategory, Vehicle } from '../types';
import { computeDocumentalStatus } from '../utils/publishScoring';

export type HomeCategoryFilter = 'all' | PublishCategory;
export type DocumentalFilterColor = 'verde' | 'naranja' | 'rojo';
export type FuelFilterOption =
  | 'all'
  | 'gasolina'
  | 'diesel'
  | 'hibrido'
  | 'electrico';
export type HomeSortOption =
  | 'ending_soon'
  | 'newest'
  | 'highest_bid'
  | 'lowest_bid';

export interface HomeFiltersState {
  category: HomeCategoryFilter;
  documentalStatuses: DocumentalFilterColor[];
  minPrice: string;
  maxPrice: string;
  fuel: FuelFilterOption;
  minYear: string;
  maxYear: string;
  location: string;
  sortBy: HomeSortOption;
}

export const DEFAULT_HOME_FILTERS: HomeFiltersState = {
  category: 'all',
  documentalStatuses: [],
  minPrice: '',
  maxPrice: '',
  fuel: 'all',
  minYear: '',
  maxYear: '',
  location: '',
  sortBy: 'ending_soon',
};

export const CATEGORY_FILTER_OPTIONS: {
  id: HomeCategoryFilter;
  label: string;
}[] = [
  { id: 'all', label: 'Todos' },
  { id: 'used', label: 'Usados/Seminuevos' },
  { id: 'classic', label: 'Clásicos' },
  { id: 'project', label: 'Proyectos' },
];

export const DOCUMENTAL_FILTER_OPTIONS: {
  color: DocumentalFilterColor;
  title: string;
  description: string;
  dotClass: string;
  activeBorderClass: string;
  activeBgClass: string;
}[] = [
  {
    color: 'verde',
    title: 'Verde',
    description: 'Situación documental favorable',
    dotClass: 'bg-[#16A34A]',
    activeBorderClass: 'border-[#16A34A]',
    activeBgClass: 'bg-[#F0FDF4]',
  },
  {
    color: 'naranja',
    title: 'Naranja',
    description: 'Situación documental con aspectos pendientes o condicionantes',
    dotClass: 'bg-[#EA580C]',
    activeBorderClass: 'border-[#EA580C]',
    activeBgClass: 'bg-[#FFF7ED]',
  },
  {
    color: 'rojo',
    title: 'Rojo',
    description: 'Situación documental desfavorable o con incidencias relevantes',
    dotClass: 'bg-[#DC2626]',
    activeBorderClass: 'border-[#DC2626]',
    activeBgClass: 'bg-[#FEF2F2]',
  },
];

export const FUEL_FILTER_OPTIONS: { id: FuelFilterOption; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'gasolina', label: 'Gasolina' },
  { id: 'diesel', label: 'Diésel' },
  { id: 'hibrido', label: 'Híbrido' },
  { id: 'electrico', label: 'Eléctrico' },
];

export const SORT_FILTER_OPTIONS: {
  id: HomeSortOption;
  label: string;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'ending_soon', label: 'Primeras en terminar', icon: Clock },
  { id: 'newest', label: 'Últimas publicadas', icon: Sparkles },
  { id: 'highest_bid', label: 'Puja más alta', icon: ArrowDownWideNarrow },
  { id: 'lowest_bid', label: 'Puja más baja', icon: ArrowUpNarrowWide },
];

function parseOptionalNumber(raw: string): number | null {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return null;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function getVehicleYear(vehicle: Vehicle): number | null {
  const draftYear = vehicle.listingDraft?.manufactureYear;
  if (draftYear) {
    const parsed = Number.parseInt(draftYear, 10);
    if (Number.isFinite(parsed)) return parsed;
  }
  const match = vehicle.name.match(/\b(19\d{2}|20\d{2})\b/);
  return match ? Number.parseInt(match[1], 10) : null;
}

function matchesFuelFilter(vehicle: Vehicle, fuel: FuelFilterOption): boolean {
  if (fuel === 'all') return true;
  const rawFuel = (vehicle.listingDraft?.fuelType ?? '').toLowerCase().trim();
  if (!rawFuel) return false;
  if (fuel === 'hibrido') {
    return rawFuel === 'hibrido' || rawFuel === 'phev';
  }
  return rawFuel === fuel;
}

export function extractActiveVehicles(vehicles: Vehicle[]): Vehicle[] {
  return vehicles.filter((v) => v.auctionStatus !== 'upcoming');
}

export function countActiveHomeFilters(filters: HomeFiltersState): number {
  let count = 0;
  if (filters.category !== 'all') count += 1;
  if (filters.documentalStatuses.length > 0) count += 1;
  if (parseOptionalNumber(filters.minPrice) !== null || parseOptionalNumber(filters.maxPrice) !== null) {
    count += 1;
  }
  if (filters.fuel !== 'all') count += 1;
  if (parseOptionalNumber(filters.minYear) !== null || parseOptionalNumber(filters.maxYear) !== null) {
    count += 1;
  }
  if (filters.location.trim() !== '') count += 1;
  if (filters.sortBy !== 'ending_soon') count += 1;
  return count;
}

export function applyHomeFilters(
  vehicles: Vehicle[],
  filters: HomeFiltersState,
  remainingByVehicle: Record<string, number>
): Vehicle[] {
  const minPrice = parseOptionalNumber(filters.minPrice);
  const maxPrice = parseOptionalNumber(filters.maxPrice);
  const minYear = parseOptionalNumber(filters.minYear);
  const maxYear = parseOptionalNumber(filters.maxYear);

  const activeOnly = extractActiveVehicles(vehicles);

  const filtered = activeOnly.filter((vehicle) => {
    // 1. Categoría
    if (filters.category !== 'all') {
      const cat = vehicle.listingDraft?.category ?? vehicle.category;
      if (cat !== filters.category) return false;
    }

    // 2. Estado documental (informativo; nunca excluye por defecto)
    if (filters.documentalStatuses.length > 0) {
      if (!vehicle.listingDraft) return false;
      const docColor = computeDocumentalStatus(vehicle.listingDraft).color;
      if (!filters.documentalStatuses.includes(docColor)) return false;
    }

    // 3. Precio (puja actual)
    if (minPrice !== null && vehicle.currentBid < minPrice) return false;
    if (maxPrice !== null && vehicle.currentBid > maxPrice) return false;

    // 4. Combustible
    if (!matchesFuelFilter(vehicle, filters.fuel)) return false;

    // 5. Año
    if (minYear !== null || maxYear !== null) {
      const year = getVehicleYear(vehicle);
      if (year === null) return false;
      if (minYear !== null && year < minYear) return false;
      if (maxYear !== null && year > maxYear) return false;
    }

    // 6. Ubicación
    if (filters.location && (vehicle.location ?? '').trim() !== filters.location) {
      return false;
    }

    return true;
  });

  // 7. Ordenación
  switch (filters.sortBy) {
    case 'ending_soon':
      return [...filtered].sort(
        (a, b) =>
          (remainingByVehicle[a.id] ?? a.initialRemainingSeconds) -
          (remainingByVehicle[b.id] ?? b.initialRemainingSeconds)
      );
    case 'newest':
      return [...filtered].sort(
        (a, b) =>
          (remainingByVehicle[b.id] ?? b.initialRemainingSeconds) -
          (remainingByVehicle[a.id] ?? a.initialRemainingSeconds)
      );
    case 'highest_bid':
      return [...filtered].sort((a, b) => b.currentBid - a.currentBid);
    case 'lowest_bid':
      return [...filtered].sort((a, b) => a.currentBid - b.currentBid);
    default:
      return filtered;
  }
}

interface HomeFiltersSheetProps {
  isOpen: boolean;
  vehicles: Vehicle[];
  remainingByVehicle: Record<string, number>;
  appliedFilters: HomeFiltersState;
  onClose: () => void;
  onApply: (next: HomeFiltersState) => void;
  onClear: () => void;
}

export const HomeFiltersSheet: React.FC<HomeFiltersSheetProps> = ({
  isOpen,
  vehicles,
  remainingByVehicle,
  appliedFilters,
  onClose,
  onApply,
  onClear,
}) => {
  const [draft, setDraft] = useState<HomeFiltersState>(appliedFilters);

  useEffect(() => {
    if (isOpen) {
      setDraft(appliedFilters);
    }
  }, [isOpen, appliedFilters]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const activeVehicles = useMemo(
    () => extractActiveVehicles(vehicles),
    [vehicles]
  );

  const availableLocations = useMemo(() => {
    const unique = new Set<string>();
    for (const v of activeVehicles) {
      const loc = (v.location ?? '').trim();
      if (loc) unique.add(loc);
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b, 'es'));
  }, [activeVehicles]);

  const categoryCounts = useMemo(() => {
    const counts: Record<HomeCategoryFilter, number> = {
      all: activeVehicles.length,
      used: 0,
      classic: 0,
      project: 0,
    };
    for (const v of activeVehicles) {
      const cat = v.listingDraft?.category ?? v.category;
      counts[cat] += 1;
    }
    return counts;
  }, [activeVehicles]);

  const previewCount = useMemo(
    () => applyHomeFilters(vehicles, draft, remainingByVehicle).length,
    [vehicles, draft, remainingByVehicle]
  );

  const draftFilterCount = countActiveHomeFilters(draft);

  const toggleDocumentalStatus = (color: DocumentalFilterColor) => {
    setDraft((prev) => {
      const exists = prev.documentalStatuses.includes(color);
      return {
        ...prev,
        documentalStatuses: exists
          ? prev.documentalStatuses.filter((c) => c !== color)
          : [...prev.documentalStatuses, color],
      };
    });
  };

  const handleClear = () => {
    setDraft(DEFAULT_HOME_FILTERS);
    onClear();
  };

  const handleApply = () => {
    onApply(draft);
    onClose();
  };

  if (!isOpen) return null;

  const sheetContent = (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="home-filters-sheet-title"
    >
      {/* Fondo oscuro atenuado */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#0B0C0E]/55 backdrop-blur-[2px] transition-opacity"
      />

      {/* Panel inferior móvil / modal centrado escritorio */}
      <div className="relative z-10 w-full sm:max-w-lg max-h-[88dvh] sm:max-h-[86vh] bg-white rounded-t-[26px] sm:rounded-[26px] shadow-[0_-10px_40px_rgba(11,12,14,0.25)] sm:shadow-[0_24px_64px_rgba(11,12,14,0.28)] flex flex-col overflow-hidden text-[#111315]">
        {/* Indicador táctil de arrastre (móvil) */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <span
            aria-hidden="true"
            className="w-10 h-1.5 rounded-full bg-black/15"
          />
        </div>

        {/* Cabecera del panel */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 pt-2 sm:pt-4 pb-3 border-b border-black/[0.07] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-full bg-[#EBF9FA] text-[#00A5B1] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-[18px] h-[18px]" strokeWidth={2.4} />
            </span>
            <div className="min-w-0">
              <h2
                id="home-filters-sheet-title"
                className="text-base font-extrabold text-[#111315] leading-tight"
              >
                Filtros y orden
              </h2>
              <p className="text-[11.5px] font-semibold text-[#6B747E] leading-tight mt-0.5 tabular-nums">
                {previewCount}{' '}
                {previewCount === 1
                  ? 'vehículo en subasta activa'
                  : 'vehículos en subasta activa'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar filtros"
            className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[#F2F4F7] active:scale-95 flex items-center justify-center text-[#5B636B] hover:text-[#111315] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2]"
          >
            <X className="w-5 h-5" strokeWidth={2.4} />
          </button>
        </div>

        {/* Cuerpo desplazable de filtros */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-6">
          {/* 1. Categoría */}
          <fieldset className="space-y-2.5">
            <legend className="text-xs font-extrabold uppercase tracking-wider text-[#5B636B]">
              Categoría
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORY_FILTER_OPTIONS.map((option) => {
                const selected = draft.category === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, category: option.id }))
                    }
                    className={`min-h-[44px] px-3 py-2.5 rounded-[14px] border text-left flex items-center justify-between gap-2 transition-all cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2] ${
                      selected
                        ? 'bg-[#111315] border-[#111315] text-white shadow-[0_3px_10px_rgba(17,19,21,0.18)]'
                        : 'bg-[#F6F8FA] border-black/[0.06] text-[#111315] hover:bg-[#EDF1F4]'
                    }`}
                  >
                    <span className="text-[12.5px] font-extrabold leading-tight truncate">
                      {option.label}
                    </span>
                    <span
                      className={`text-[11px] font-extrabold tabular-nums shrink-0 ${
                        selected ? 'text-[#00D2E0]' : 'text-[#7C8691]'
                      }`}
                    >
                      {categoryCounts[option.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 2. Estado documental */}
          <fieldset className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <legend className="text-xs font-extrabold uppercase tracking-wider text-[#5B636B]">
                Estado documental
              </legend>
              <span className="text-[11px] font-semibold text-[#7C8691]">
                Informativo
              </span>
            </div>
            <div className="space-y-2">
              {DOCUMENTAL_FILTER_OPTIONS.map((item) => {
                const selected = draft.documentalStatuses.includes(item.color);
                return (
                  <button
                    key={item.color}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleDocumentalStatus(item.color)}
                    className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-[14px] border text-left flex items-center gap-3 transition-all cursor-pointer active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2] ${
                      selected
                        ? `${item.activeBgClass} ${item.activeBorderClass}`
                        : 'bg-white border-black/[0.08] hover:bg-[#F7F9FB]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-3.5 h-3.5 rounded-full ${item.dotClass} shrink-0 ring-2 ring-white shadow-sm`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-extrabold text-[#111315] leading-tight">
                        {item.title}
                      </p>
                      <p className="text-[11.5px] font-medium text-[#5B636B] leading-snug mt-0.5">
                        {item.description}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        selected
                          ? 'bg-[#111315] border-[#111315] text-white'
                          : 'bg-white border-black/20 text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 3. Ordenar resultados */}
          <fieldset className="space-y-2.5">
            <legend className="text-xs font-extrabold uppercase tracking-wider text-[#5B636B]">
              Ordenar resultados
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SORT_FILTER_OPTIONS.map((option) => {
                const Icon = option.icon;
                const selected = draft.sortBy === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, sortBy: option.id }))
                    }
                    className={`min-h-[44px] px-3 py-2.5 rounded-[14px] border text-left flex items-center gap-2.5 transition-all cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2] ${
                      selected
                        ? 'bg-[#EBF9FA] border-[#00B5C2] text-[#111315]'
                        : 'bg-[#F6F8FA] border-black/[0.06] text-[#2C333A] hover:bg-[#EDF1F4]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        selected ? 'text-[#009AA6]' : 'text-[#6B747E]'
                      }`}
                      strokeWidth={2.4}
                    />
                    <span className="text-[12.5px] font-extrabold leading-tight flex-1">
                      {option.label}
                    </span>
                    {selected && (
                      <Check
                        className="w-4 h-4 text-[#009AA6] shrink-0"
                        strokeWidth={2.8}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 4. Otros filtros: Precio, Combustible, Año y Ubicación */}
          <div className="space-y-4 pt-1 border-t border-black/[0.06]">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#5B636B] pt-2">
              Otros filtros
            </p>

            {/* Precio */}
            <div className="space-y-1.5">
              <label className="block text-[12.5px] font-extrabold text-[#111315]">
                Precio (puja actual)
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="relative">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draft.minPrice}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        minPrice: e.target.value.replace(/[^\d]/g, ''),
                      }))
                    }
                    placeholder="Mínimo"
                    aria-label="Precio mínimo en euros"
                    className="w-full h-[44px] pl-3.5 pr-8 rounded-[13px] bg-[#F6F8FA] border border-black/[0.08] text-sm font-bold text-[#111315] placeholder:text-[#8A949E] tabular-nums focus:outline-none focus:bg-white focus:border-[#00B5C2] focus:ring-2 focus:ring-[#00B5C2]/20"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-[#6B747E]"
                  >
                    €
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draft.maxPrice}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        maxPrice: e.target.value.replace(/[^\d]/g, ''),
                      }))
                    }
                    placeholder="Máximo"
                    aria-label="Precio máximo en euros"
                    className="w-full h-[44px] pl-3.5 pr-8 rounded-[13px] bg-[#F6F8FA] border border-black/[0.08] text-sm font-bold text-[#111315] placeholder:text-[#8A949E] tabular-nums focus:outline-none focus:bg-white focus:border-[#00B5C2] focus:ring-2 focus:ring-[#00B5C2]/20"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-[#6B747E]"
                  >
                    €
                  </span>
                </div>
              </div>
            </div>

            {/* Combustible */}
            <div className="space-y-1.5">
              <span className="block text-[12.5px] font-extrabold text-[#111315]">
                Combustible
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {FUEL_FILTER_OPTIONS.map((opt) => {
                  const selected = draft.fuel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, fuel: opt.id }))
                      }
                      className={`min-h-[40px] px-2 rounded-[12px] border text-[12px] font-extrabold transition-all cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2] ${
                        selected
                          ? 'bg-[#111315] border-[#111315] text-white'
                          : 'bg-[#F6F8FA] border-black/[0.07] text-[#2C333A] hover:bg-[#EDF1F4]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Año */}
            <div className="space-y-1.5">
              <label className="block text-[12.5px] font-extrabold text-[#111315]">
                Año
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={draft.minYear}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      minYear: e.target.value.replace(/[^\d]/g, '').slice(0, 4),
                    }))
                  }
                  placeholder="Desde (ej. 1980)"
                  aria-label="Año desde"
                  className="w-full h-[44px] px-3.5 rounded-[13px] bg-[#F6F8FA] border border-black/[0.08] text-sm font-bold text-[#111315] placeholder:text-[#8A949E] tabular-nums focus:outline-none focus:bg-white focus:border-[#00B5C2] focus:ring-2 focus:ring-[#00B5C2]/20"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={draft.maxYear}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      maxYear: e.target.value.replace(/[^\d]/g, '').slice(0, 4),
                    }))
                  }
                  placeholder="Hasta (ej. 2015)"
                  aria-label="Año hasta"
                  className="w-full h-[44px] px-3.5 rounded-[13px] bg-[#F6F8FA] border border-black/[0.08] text-sm font-bold text-[#111315] placeholder:text-[#8A949E] tabular-nums focus:outline-none focus:bg-white focus:border-[#00B5C2] focus:ring-2 focus:ring-[#00B5C2]/20"
                />
              </div>
            </div>

            {/* Ubicación */}
            <div className="space-y-1.5">
              <label
                htmlFor="home-filter-location"
                className="block text-[12.5px] font-extrabold text-[#111315]"
              >
                Ubicación
              </label>
              <div className="relative">
                <MapPin
                  className="w-4 h-4 text-[#6B747E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={2.3}
                />
                <select
                  id="home-filter-location"
                  value={draft.location}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, location: e.target.value }))
                  }
                  className="w-full h-[44px] pl-10 pr-4 rounded-[13px] bg-[#F6F8FA] border border-black/[0.08] text-sm font-bold text-[#111315] focus:outline-none focus:bg-white focus:border-[#00B5C2] focus:ring-2 focus:ring-[#00B5C2]/20 cursor-pointer"
                >
                  <option value="">Todas las ubicaciones</option>
                  {availableLocations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Barra inferior fija de acciones */}
        <div className="px-4 sm:px-5 pt-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] border-t border-black/[0.08] bg-white flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleClear}
            disabled={draftFilterCount === 0 && countActiveHomeFilters(appliedFilters) === 0}
            className="h-12 px-4 rounded-full border border-black/[0.12] bg-white hover:bg-[#F5F7F9] disabled:opacity-45 disabled:cursor-not-allowed text-[#111315] text-[13px] font-extrabold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2]"
          >
            <RotateCcw className="w-4 h-4" strokeWidth={2.3} />
            <span>Limpiar filtros</span>
          </button>

          <button
            type="button"
            onClick={handleApply}
            className="flex-1 h-12 px-5 rounded-full bg-[#00B8C5] hover:bg-[#00A5B1] active:scale-[0.98] text-white text-[13.5px] font-extrabold shadow-[0_4px_14px_rgba(0,184,197,0.32)] transition-all cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8C5]"
          >
            Aplicar filtros ({previewCount})
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(sheetContent, document.body);
};
