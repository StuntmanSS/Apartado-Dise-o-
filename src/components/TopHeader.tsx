import React from 'react';
import { ArrowLeft, Search, X } from 'lucide-react';

interface TopHeaderProps {
  isAuthenticated: boolean;
  isSearchActive: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchFocus: () => void;
  onSearchClear: () => void;
  onSearchBack: () => void;
  onLoginClick: () => void;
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
}) => {
  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md text-[#111315] border-b border-black/[0.06]">
      <div className="max-w-5xl mx-auto h-[62px] sm:h-[66px] px-3 sm:px-6 flex items-center gap-2">
        {isSearchActive && (
          <button
            type="button"
            onClick={onSearchBack}
            aria-label="Salir de la búsqueda"
            className="min-w-[40px] h-[42px] rounded-full bg-[#F2F4F7] hover:bg-[#E8ECF0] flex items-center justify-center text-[#111315] active:scale-95 transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2]"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={2.4} />
          </button>
        )}

        <div className="relative flex-1 min-w-0">
          <Search
            className="w-[19px] h-[19px] text-[#6B747E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={2.3}
          />
          <input
            type="search"
            value={searchQuery}
            onFocus={onSearchFocus}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar en Shitbid"
            aria-label="Buscar en Shitbid"
            className="w-full h-[42px] pl-10 pr-9 rounded-full bg-[#F2F4F7] text-[#111315] placeholder:text-[#8A949E] text-sm font-semibold border border-black/[0.06] focus:outline-none focus:bg-white focus:border-[#00B5C2] focus:ring-2 focus:ring-[#00B5C2]/25 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={onSearchClear}
              aria-label="Limpiar búsqueda"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[#5B636B] hover:bg-black/[0.06] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {!isAuthenticated && (
          <button
            type="button"
            onClick={onLoginClick}
            className="h-[42px] px-3 sm:px-4 rounded-full bg-[#00B8C5] hover:bg-[#00A5B1] active:scale-[0.97] text-white font-extrabold text-[11px] sm:text-[12px] tracking-wide whitespace-nowrap shrink-0 shadow-[0_2px_8px_rgba(0,184,197,0.28)] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8C5]"
          >
            ACCEDER
          </button>
        )}
      </div>
    </header>
  );
};
