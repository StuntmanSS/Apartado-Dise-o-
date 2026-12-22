import React from 'react';
import { ArrowLeft, ArrowRight, Info } from 'lucide-react';
import { PublishCategory } from '../../types';
import { CATEGORY_CARDS } from '../../data/catalogData';

interface CategorySelectionScreenProps {
  selectedCategory: PublishCategory | null;
  hasExistingDraftData: boolean;
  onSelectCategory: (category: PublishCategory) => void;
  onContinue: () => void;
  onCancel: () => void;
}

export const CategorySelectionScreen: React.FC<CategorySelectionScreenProps> = ({
  selectedCategory,
  hasExistingDraftData,
  onSelectCategory,
  onContinue,
  onCancel,
}) => {
  return (
    <section
      aria-label="Selección de categoría del vehículo"
      className="py-4 sm:py-6 max-w-4xl mx-auto"
    >
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 h-10 px-3.5 rounded-xl bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)] text-[#111315] font-bold text-sm hover:bg-[#EDF1F4] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2.4} />
          Volver
        </button>
      </div>

      {/* Título principal con identidad gráfica SHITBID (sin barra de progreso) */}
      <div className="text-center px-2 mb-5 sm:mb-6">
        <div className="inline-flex items-center justify-center gap-3">
          <span
            aria-hidden="true"
            className="hidden sm:flex flex-col gap-1.5 -rotate-12"
          >
            <span className="w-7 h-1.5 rounded-full bg-[#00B5C2]" />
            <span className="w-5 h-1.5 rounded-full bg-[#00B5C2]/75 ml-2" />
          </span>

          <h1 className="font-logo italic font-black text-[25px] sm:text-[34px] text-[#111315] leading-[1.06] tracking-tight uppercase max-w-xl">
            ¿QUÉ TIPO DE VEHÍCULO QUIERES SUBASTAR?
          </h1>

          <span
            aria-hidden="true"
            className="hidden sm:flex flex-col gap-1.5 rotate-12"
          >
            <span className="w-7 h-1.5 rounded-full bg-[#00B5C2]" />
            <span className="w-5 h-1.5 rounded-full bg-[#00B5C2]/75" />
          </span>
        </div>
      </div>

      {hasExistingDraftData && (
        <div className="mb-4 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/40 px-4 py-3 text-xs sm:text-sm text-[#78350F] font-semibold">
          Estás cambiando la categoría de una ficha en curso. Si eliges una categoría distinta, algunos datos introducidos anteriormente podrían dejar de ser aplicables.
        </div>
      )}

      {/* Tres tarjetas seleccionables con fotografía */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {CATEGORY_CARDS.map((card) => {
          const isSelected = selectedCategory === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectCategory(card.id)}
              aria-pressed={isSelected}
              className={`text-left bg-white rounded-[22px] p-3 flex flex-col justify-between transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2] ${
                isSelected
                  ? 'border-[2.5px] border-[#00B5C2] shadow-[0_6px_22px_rgba(0,181,194,0.20)] scale-[1.01]'
                  : 'border border-black/[0.08] shadow-[0_2px_10px_rgba(15,23,42,0.06)] hover:border-[#00B5C2]/50'
              }`}
            >
              <div>
                <div className="relative w-full aspect-[4/3] rounded-[16px] overflow-hidden bg-[#E6EAEE]">
                  <img
                    src={card.imageUrl}
                    alt={card.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {/* Detalle gráfico placa SHITBID simulada */}
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-[#0B0C0E]/90 border border-[#00C2D1]/80 px-2 py-0.5 rounded-[4px] pointer-events-none">
                    <span className="font-logo italic font-black text-[9px] text-white tracking-wider">
                      SHIT<span className="text-[#00C2D1]">BID</span>
                    </span>
                  </div>
                </div>

                <h2 className="mt-3 text-center text-[17px] sm:text-[18px] font-extrabold text-[#111315] leading-tight">
                  {card.title}
                </h2>

                <p className="mt-2 text-center text-xs sm:text-[13px] text-[#4B535C] leading-relaxed px-1">
                  {card.subtitle}
                </p>

                <p className="mt-2 text-center text-[11px] font-bold text-[#009AA6]">
                  Formulario adaptado · {card.stepsCount} pasos
                </p>
              </div>

              <div className="mt-4 pt-2 flex items-center justify-center gap-2">
                <span
                  aria-hidden="true"
                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                    isSelected ? 'border-[#00B5C2]' : 'border-[#111315]/70'
                  }`}
                >
                  {isSelected && (
                    <span className="w-3 h-3 rounded-full bg-[#00B5C2]" />
                  )}
                </span>

                <span
                  className={`px-3.5 py-1 rounded-full text-xs font-extrabold transition-colors ${
                    isSelected
                      ? 'bg-[#00B5C2] text-white'
                      : 'text-[#111315]'
                  }`}
                >
                  {isSelected ? 'Seleccionado' : 'Seleccionar'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Aviso obligatorio de transparencia */}
      <div className="mt-5 rounded-[18px] bg-[#D8F5F7] border border-[#00B5C2]/30 p-4 flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-[#111315] text-white flex items-center justify-center shrink-0 mt-0.5">
          <Info className="w-4 h-4" strokeWidth={2.5} />
        </div>
        <div className="text-xs sm:text-[13px] text-[#111315] leading-relaxed">
          <p className="font-extrabold">
            Elige la categoría que mejor se adapte a tu vehículo.
          </p>
          <p className="mt-0.5 text-[#222B32]">
            Puedes publicar vehículos en cualquier estado, con o sin documentación. En SHITBID valoramos la transparencia.
          </p>
        </div>
      </div>

      {/* Botón CONTINUAR desactivado hasta elegir categoría */}
      <div className="mt-5">
        <button
          type="button"
          disabled={!selectedCategory}
          onClick={onContinue}
          className={`w-full h-[52px] rounded-2xl font-extrabold text-base tracking-wide inline-flex items-center justify-center gap-2 transition-all ${
            selectedCategory
              ? 'bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.99] text-white shadow-[0_6px_18px_rgba(0,181,194,0.32)] cursor-pointer'
              : 'bg-[#D5DDE3] text-[#7D8791] cursor-not-allowed'
          }`}
        >
          CONTINUAR
          <ArrowRight className="w-5 h-5" strokeWidth={2.6} />
        </button>
      </div>
    </section>
  );
};
