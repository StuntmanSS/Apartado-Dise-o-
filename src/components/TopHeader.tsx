import React from 'react';
import { ArrowLeft, Search, SlidersHorizontal, X } from 'lucide-react';

interface TopHeaderProps {
  isAuthenticated: boolean;
  isSearchActive: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchFocus: () => void;
  onSearchClear: () => void;
  onSearchBack: () => void;
  onLoginClick: () => void;
  showFilterButton?: boolean;
  activeFilterCount?: number;
  onOpenFilters?: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  isAuthenticated,
  isSearchActive,
  searchQuery,
  onSearchChange,
  onSearchFocus,
  onSearchClear,
  onSearchBack,
  onLoginClick,
  showFilterButton = false,
  activeFilterCount = 0,
  onOpenFilters,
}) => {
  const hasActiveFilters = activeFilterCount > 0;

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md text-[#111315] border-b border-black/[0.06]">
      <div className="max-w-5xl mx-auto h-[62px] sm:h-[66px] px-2.5 sm:px-6 flex items-center gap-1.5 sm:gap-2">
        {isSearchActive && (
          <button
            type="button"
            onClick={onSearchBack}
            aria-label="Salir de la búsqueda"
            className="min-w-[42px] h-[42px] rounded-full bg-[#F2F4F7] hover:bg-[#E8ECF0] flex items-center justify-center text-[#111315] active:scale-95 transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2]"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={2.4} />
          </button>
        )}

        <div className="relative flex-1 min-w-0">
          <Search
            className="w-[18px] h-[18px] text-[#6B747E] absolute left-3 sm:left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={2.3}
          />
          <input
            type="search"
            value={searchQuery}
            onFocus={onSearchFocus}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar en Shitbid"
            aria-label="Buscar en Shitbid"
            className="w-full h-[42px] pl-9 sm:pl-10 pr-8 sm:pr-9 rounded-full bg-[#F2F4F7] text-[#111315] placeholder:text-[#8A949E] text-sm font-semibold border border-black/[0.06] focus:outline-none focus:bg-white focus:border-[#00B5C2] focus:ring-2 focus:ring-[#00B5C2]/25 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={onSearchClear}
              aria-label="Limpiar búsqueda"
              className="absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[#5B636B] hover:bg-black/[0.06] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {showFilterButton && onOpenFilters && (
          <button
            type="button"
            onClick={onOpenFilters}
            aria-label={
              hasActiveFilters
                ? `Abrir filtros (${activeFilterCount} activos)`
                : 'Abrir filtros'
            }
            className={`relative min-w-[44px] h-[42px] sm:px-3.5 rounded-full border flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2] ${
              hasActiveFilters
                ? 'bg-[#111315] border-[#111315] text-white shadow-[0_2px_8px_rgba(17,19,21,0.2)]'
                : 'bg-[#F2F4F7] border-black/[0.06] text-[#111315] hover:bg-[#E7ECEF]'
            }`}
          >
            <SlidersHorizontal className="w-[18px] h-[18px] shrink-0" strokeWidth={2.3} />
            <span className="hidden sm:inline text-xs font-extrabold whitespace-nowrap">
              Filtros
            </span>
            {hasActiveFilters && (
              <span className="absolute -top-1 -right-1 sm:static sm:top-auto sm:right-auto min-w-[18px] h-[18px] px-1 rounded-full bg-[#00C2D1] text-[#0B0C0E] text-[10px] font-extrabold leading-none flex items-center justify-center tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>
        )}

        {!isAuthenticated && (
          <button
            type="button"
            onClick={onLoginClick}
            className="h-[42px] px-2.5 sm:px-4 rounded-full bg-[#00B8C5] hover:bg-[#00A5B1] active:scale-[0.97] text-white font-extrabold text-[11px] sm:text-[12px] tracking-wide whitespace-nowrap shrink-0 shadow-[0_2px_8px_rgba(0,184,197,0.28)] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8C5]"
          >
            ACCEDER
          </button>
        )}
      </div>
    </header>
  );
};

