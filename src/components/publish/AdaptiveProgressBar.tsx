import React from 'react';
import { Check } from 'lucide-react';
import { PublishCategory } from '../../types';

export interface StepDefinition {
  number: number;
  shortLabel: string;
  fullTitle: string;
}

export function getStepsForCategory(category: PublishCategory): StepDefinition[] {
  if (category === 'project') {
    return [
      { number: 1, shortLabel: 'Datos y docs', fullTitle: 'Datos y documentación' },
      { number: 2, shortLabel: 'Fotos y vídeo', fullTitle: 'Fotografías y vídeo' },
      { number: 3, shortLabel: 'Estado', fullTitle: 'Estado del proyecto' },
      { number: 4, shortLabel: 'Precio y rev.', fullTitle: 'Descripción, precio y revisión' },
    ];
  }

  return [
    { number: 1, shortLabel: 'Datos', fullTitle: 'Datos del vehículo' },
    { number: 2, shortLabel: 'Exterior', fullTitle: 'Exterior y ruedas' },
    { number: 3, shortLabel: 'Interior', fullTitle: 'Interior y habitáculo' },
    { number: 4, shortLabel: 'Motor y vídeo', fullTitle: 'Motor, fotografías y vídeo' },
    { number: 5, shortLabel: 'Precio y desc.', fullTitle: 'Datos económicos y descripción' },
    { number: 6, shortLabel: 'Revisión', fullTitle: 'Revisión del anuncio' },
  ];
}

interface AdaptiveProgressBarProps {
  category: PublishCategory;
  currentStep: number;
  stepMissingCounts: Record<number, number>;
  progressPercent: number;
  completenessPercent: number;
  onSelectStep: (step: number) => void;
}

export const AdaptiveProgressBar: React.FC<AdaptiveProgressBarProps> = ({
  category,
  currentStep,
  stepMissingCounts,
  progressPercent,
  completenessPercent,
  onSelectStep,
}) => {
  const steps = getStepsForCategory(category);
  const currentDef = steps.find((s) => s.number === currentStep) ?? steps[0];
  const categoryLabel =
    category === 'used'
      ? 'Usado / Seminuevo'
      : category === 'classic'
      ? 'Clásico'
      : 'Proyecto';

  return (
    <div className="bg-white rounded-[18px] p-3.5 sm:p-4 shadow-[0_2px_10px_rgba(15,23,42,0.06)] border border-black/[0.05]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs sm:text-[13px] font-extrabold text-[#009AA6] tracking-wide uppercase">
          PASO {currentStep} DE {steps.length} · {currentDef.fullTitle}
        </p>
        <span className="text-[11px] font-bold text-[#5B636B]">
          Categoría: <strong className="text-[#111315]">{categoryLabel}</strong>
        </span>
      </div>

      {/* Paso a paso navegable */}
      <div className="mt-3 flex items-center justify-between gap-1 overflow-x-auto pb-1">
        {steps.map((step, idx) => {
          const isCurrent = step.number === currentStep;
          const isPast = step.number < currentStep;
          const missing = stepMissingCounts[step.number] ?? 0;
          const isCleanPast = isPast && missing === 0;

          return (
            <React.Fragment key={step.number}>
              <button
                type="button"
                onClick={() => onSelectStep(step.number)}
                className="flex flex-col items-center gap-1 min-w-[46px] sm:min-w-[64px] cursor-pointer group focus-visible:outline-none"
              >
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold transition-all ${
                    isCurrent
                      ? 'bg-[#00B5C2] text-white ring-4 ring-[#00B5C2]/20'
                      : isCleanPast
                      ? 'bg-[#00B5C2] text-white'
                      : missing > 0 && isPast
                      ? 'bg-[#FEF3C7] text-[#B45309] border border-[#F59E0B]'
                      : 'bg-[#E8EDF1] text-[#525A62] group-hover:bg-[#DCE3E8]'
                  }`}
                >
                  {isCleanPast ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : step.number}
                </span>
                <span
                  className={`text-[10px] leading-tight whitespace-nowrap ${
                    isCurrent
                      ? 'font-extrabold text-[#111315]'
                      : 'font-semibold text-[#606A73]'
                  }`}
                >
                  {step.shortLabel}
                </span>
              </button>
              {idx < steps.length - 1 && (
                <div
                  aria-hidden="true"
                  className={`flex-1 h-[2px] min-w-[10px] -mt-4 rounded-full ${
                    step.number < currentStep ? 'bg-[#00B5C2]' : 'bg-[#E5EBEF]'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Barra lineal de avance + completitud independiente */}
      <div className="mt-3 pt-2.5 border-t border-black/[0.05] flex flex-col gap-1.5">
        <div className="w-full h-2 rounded-full bg-[#E8EDF1] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#00B5C2] transition-all duration-300"
            style={{ width: `${Math.max(4, progressPercent)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] font-semibold text-[#5B636B] tabular-nums">
          <span>Avance respondido: <strong className="text-[#111315]">{progressPercent}%</strong></span>
          <span>Completitud detalle: <strong className="text-[#009AA6]">{completenessPercent}%</strong></span>
        </div>
      </div>
    </div>
  );
};
