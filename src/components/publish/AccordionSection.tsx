import React from 'react';
import { CheckCircle2, ChevronDown, ChevronRight } from 'lucide-react';

interface AccordionSectionProps {
  title: string;
  subtitle?: string;
  isOpen: boolean;
  onToggle: () => void;
  missingCount?: number;
  completedText?: string;
  children: React.ReactNode;
}

export const AccordionSection: React.FC<AccordionSectionProps> = ({
  title,
  subtitle,
  isOpen,
  onToggle,
  missingCount,
  completedText,
  children,
}) => {
  const isComplete = missingCount !== undefined && missingCount === 0;

  return (
    <div className="bg-white rounded-[18px] shadow-[0_2px_10px_rgba(15,23,42,0.06)] border border-black/[0.05] overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F8FAFB] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {isOpen ? (
            <ChevronDown className="w-5 h-5 text-[#111315] shrink-0" strokeWidth={2.4} />
          ) : (
            <ChevronRight className="w-5 h-5 text-[#5B636B] shrink-0" strokeWidth={2.4} />
          )}
          <div className="min-w-0">
            <h3 className="text-[15px] font-extrabold text-[#111315] leading-snug">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-[#606A73] mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-1.5">
          {completedText ? (
            <span className="text-xs font-bold text-[#009AA6] whitespace-nowrap">
              {completedText}
            </span>
          ) : isComplete ? (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0E8A58] whitespace-nowrap">
              <CheckCircle2 className="w-4 h-4" />
              Completa
            </span>
          ) : missingCount !== undefined && missingCount > 0 ? (
            <span className="text-xs font-bold text-[#B45309] whitespace-nowrap">
              {missingCount} {missingCount === 1 ? 'pendiente' : 'pendientes'}
            </span>
          ) : null}
        </div>
      </button>

      {isOpen && (
        <div className="px-4 pb-4 pt-1 border-t border-black/[0.05] space-y-4">
          {children}
        </div>
      )}
    </div>
  );
};
