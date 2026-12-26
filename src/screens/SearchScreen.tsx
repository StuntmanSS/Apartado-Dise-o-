import React from 'react';
import { ChevronRight, Clock, Gavel } from 'lucide-react';
import { Vehicle } from '../types';
import { formatCountdown, formatEuro, isCountdownUrgent } from '../data/vehicles';
import { computeDocumentalStatus } from '../utils/publishScoring';
import { canOpenBidShortcut } from '../utils/bidShortcutNavigation';

interface SearchScreenProps {
  query: string;
  onQueryChange: (value: string) => void;
  vehicles: Vehicle[];
  remainingByVehicle: Record<string, number>;
  onSelectVehicle: (vehicleId: string) => void;
  onBidClick?: (vehicleId: string) => void;
}

export const SearchScreen: React.FC<SearchScreenProps> = ({
  query,
  onQueryChange,
  vehicles,
  remainingByVehicle,
  onSelectVehicle,
  onBidClick,
}) => {
  const normalized = query.trim().toLowerCase();
  const filteredVehicles = normalized
    ? vehicles.filter((v) => v.name.toLowerCase().includes(normalized))
    : vehicles;

  const quickSuggestions = ['Mégane', 'Focus', 'Golf', 'SEAT 124', 'E30', 'Kadett'];

  return (
    <section aria-label="Buscador de vehículos" className="py-3 sm:py-5">
      {/* Sugerencias rápidas de demostración */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {quickSuggestions.map((term) => (
          <button
            key={term}
            type="button"
            onClick={() => onQueryChange(term)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
              normalized === term.toLowerCase()
                ? 'bg-[#111315] text-white'
                : 'bg-white text-[#3F4750] hover:bg-[#E7ECEF] shadow-2xs'
            }`}
          >
            {term}
          </button>
        ))}
      </div>

      <div className="mt-4">
        <p className="text-xs font-bold text-[#5B636B] mb-2.5">
          {normalized
            ? `${filteredVehicles.length} ${
                filteredVehicles.length === 1 ? 'resultado' : 'resultados'
              } para «${query.trim()}»`
            : `Vehículos disponibles (${filteredVehicles.length})`}
        </p>

        {filteredVehicles.length === 0 ? (
          <div className="bg-white rounded-[20px] p-8 text-center shadow-[0_2px_10px_rgba(15,23,42,0.06)]">
            <p className="text-base font-extrabold text-[#111315]">
              Sin resultados para «{query.trim()}»
            </p>
            <p className="mt-1 text-sm text-[#5B636B]">
              Prueba con Mégane, Focus, Golf, SEAT 124, Renault 5, E30 o Kadett.
            </p>
            <button
              type="button"
              onClick={() => onQueryChange('')}
              className="mt-4 h-10 px-5 rounded-xl bg-[#00B5C2] text-white font-extrabold text-xs tracking-wide cursor-pointer"
            >
              Ver todos los vehículos
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {filteredVehicles.map((vehicle) => {
              const remaining =
                remainingByVehicle[vehicle.id] ?? vehicle.initialRemainingSeconds;
              const docIndicator = vehicle.listingDraft
                ? computeDocumentalStatus(vehicle.listingDraft)
                : null;
              const isBidAvailable = canOpenBidShortcut(vehicle, remaining);
              return (
                <div
                  key={vehicle.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectVehicle(vehicle.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectVehicle(vehicle.id);
                    }
                  }}
                  aria-label={`Ver anuncio de ${vehicle.name}`}
                  className="w-full bg-white rounded-[16px] p-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.06)] hover:shadow-[0_4px_14px_rgba(15,23,42,0.10)] active:scale-[0.99] transition-all flex items-center gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2]"
                >
                  <div className="relative w-24 h-[72px] rounded-[12px] overflow-hidden shrink-0 bg-[#E6EAEE]">
                    <img
                      src={vehicle.imageUrl}
                      alt={vehicle.imageAlt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    {docIndicator && (
                      <span
                        role="img"
                        aria-label={`${docIndicator.shortLabel}. ${docIndicator.description}`}
                        title={`${docIndicator.shortLabel}: ${docIndicator.description}`}
                        className={`absolute bottom-1.5 right-1.5 w-5 h-5 shrink-0 box-border rounded-full backdrop-blur-[3px] border border-white/70 shadow-[0_2px_6px_rgba(0,0,0,0.32)] flex items-center justify-center ${
                          docIndicator.color === 'verde'
                            ? 'bg-[#1FA855]/85'
                            : docIndicator.color === 'naranja'
                            ? 'bg-[#EA6B10]/85'
                            : 'bg-[#DC2626]/85'
                        }`}
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 16 16"
                          className="w-2.5 h-2.5 shrink-0 text-white fill-current"
                        >
                          <circle cx="8" cy="4.1" r="1.45" />
                          <rect x="6.75" y="6.8" width="2.5" height="6.1" rx="1.15" />
                        </svg>
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h2 className="text-sm sm:text-base font-extrabold text-[#111315] truncate">
                      {vehicle.name}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="text-sm sm:text-base font-extrabold text-[#00A8B5] tabular-nums">
                        {formatEuro(vehicle.currentBid)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#111315] bg-[#D7F5F7] px-2 py-0.5 rounded-md tabular-nums">
                        <Clock className="w-3 h-3" strokeWidth={2.5} />
                        <span
                          className={
                            isCountdownUrgent(remaining)
                              ? 'text-[#DC2626]'
                              : 'text-[#009AA6]'
                          }
                        >
                          {formatCountdown(remaining)}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {onBidClick && (
                      <button
                        type="button"
                        disabled={!isBidAvailable}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isBidAvailable) return;
                          onBidClick(vehicle.id);
                        }}
                        aria-label={
                          isBidAvailable
                            ? `Pujar por ${vehicle.name}`
                            : `Puja no disponible para ${vehicle.name}`
                        }
                        className={`h-8 px-2.5 sm:px-3 rounded-full inline-flex items-center justify-center gap-1 font-extrabold text-[11px] sm:text-xs whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2] ${
                          isBidAvailable
                            ? 'bg-gradient-to-b from-[#0FAFC0] to-[#0094A3] hover:from-[#0DA3B3] hover:to-[#008492] active:scale-[0.96] text-white shadow-[0_3px_10px_rgba(0,154,166,0.25)] cursor-pointer'
                            : 'bg-[#E5EAEF] text-[#7A848E] cursor-not-allowed'
                        }`}
                      >
                        <Gavel className="w-3 h-3 shrink-0" strokeWidth={2.4} />
                        <span>PUJAR</span>
                      </button>
                    )}
                    <ChevronRight className="w-5 h-5 text-[#7A848E] shrink-0" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
