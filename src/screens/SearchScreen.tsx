import React from 'react';
import { ChevronRight, Clock } from 'lucide-react';
import { Vehicle } from '../types';
import { formatCountdown, formatEuro, isCountdownUrgent } from '../data/vehicles';
import { computeDocumentalStatus } from '../utils/publishScoring';

interface SearchScreenProps {
  query: string;
  onQueryChange: (value: string) => void;
  vehicles: Vehicle[];
  remainingByVehicle: Record<string, number>;
  onSelectVehicle: (vehicleId: string) => void;
}

export const SearchScreen: React.FC<SearchScreenProps> = ({
  query,
  onQueryChange,
  vehicles,
  remainingByVehicle,
  onSelectVehicle,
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
              return (
                <button
                  key={vehicle.id}
                  type="button"
                  onClick={() => onSelectVehicle(vehicle.id)}
                  className="w-full bg-white rounded-[16px] p-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.06)] hover:shadow-[0_4px_14px_rgba(15,23,42,0.10)] active:scale-[0.99] transition-all flex items-center gap-3 text-left cursor-pointer"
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
                        className={`absolute bottom-1.5 right-1.5 w-3 h-3 rounded-full ${docIndicator.dotClass} ring-[1.5px] ring-white shadow-sm`}
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h2 className="text-sm sm:text-base font-extrabold text-[#111315] truncate">
                      {vehicle.name}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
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

                  <ChevronRight className="w-5 h-5 text-[#7A848E] shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
