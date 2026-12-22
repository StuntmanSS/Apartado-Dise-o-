import React from 'react';
import { Construction } from 'lucide-react';

interface PendingDesignNoticeProps {
  subtitle?: string;
  onBackHome: () => void;
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
}

export const PendingDesignNotice: React.FC<PendingDesignNoticeProps> = ({
  subtitle,
  onBackHome,
  secondaryAction,
}) => {
  return (
    <div className="bg-white rounded-[20px] p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.06)] border border-black/[0.05] text-center">
      <div className="w-12 h-12 rounded-2xl bg-[#D7F5F7] text-[#009AA6] flex items-center justify-center mx-auto">
        <Construction className="w-6 h-6" strokeWidth={2.2} />
      </div>

      <p className="mt-3.5 text-base sm:text-lg font-extrabold text-[#111315] tracking-tight">
        PENDIENTE DE DISEÑO FUNCIONAL
      </p>

      {subtitle && (
        <p className="mt-1.5 text-sm text-[#586068] max-w-md mx-auto leading-relaxed">
          {subtitle}
        </p>
      )}

      <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={onBackHome}
          className="w-full sm:w-auto min-w-[200px] h-11 px-5 rounded-xl bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.98] text-white font-extrabold text-sm tracking-wide transition-all cursor-pointer"
        >
          VOLVER A INICIO
        </button>

        {secondaryAction && (
          <button
            type="button"
            onClick={secondaryAction.onClick}
            className="w-full sm:w-auto h-11 px-5 rounded-xl bg-[#EDF1F4] hover:bg-[#E2E8EC] text-[#111315] font-bold text-sm transition-colors cursor-pointer"
          >
            {secondaryAction.label}
          </button>
        )}
      </div>
    </div>
  );
};
