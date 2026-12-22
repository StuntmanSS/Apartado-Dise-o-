import React from 'react';
import { ShieldAlert } from 'lucide-react';

export interface OptionItem {
  value: string;
  label: string;
}

export const FieldLabel: React.FC<{
  label: string;
  required?: boolean;
  helper?: string;
}> = ({ label, required, helper }) => (
  <div className="mb-1.5">
    <span className="block text-xs sm:text-[13px] font-extrabold text-[#111315] leading-snug">
      {label}
      {required && <span className="text-[#00A8B5] ml-1">*</span>}
    </span>
    {helper && (
      <span className="block text-[11px] text-[#606A73] mt-0.5 leading-snug">
        {helper}
      </span>
    )}
  </div>
);

export const OptionGrid: React.FC<{
  label: string;
  required?: boolean;
  helper?: string;
  options: OptionItem[];
  value: string;
  onChange: (value: string) => void;
  columns?: 2 | 3 | 4;
}> = ({ label, required, helper, options, value, onChange, columns = 3 }) => {
  const gridCols =
    columns === 2
      ? 'grid-cols-2'
      : columns === 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : 'grid-cols-2 sm:grid-cols-3';

  return (
    <div>
      <FieldLabel label={label} required={required} helper={helper} />
      <div className={`grid ${gridCols} gap-2`}>
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-pressed={active}
              className={`min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-bold text-center leading-tight border transition-all cursor-pointer ${
                active
                  ? 'bg-[#D8F5F7] border-[#00B5C2] text-[#0B0C0E] shadow-2xs'
                  : 'bg-[#F6F8FA] border-black/[0.07] text-[#3A434D] hover:bg-[#EDF1F4]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const MultiSelectGrid: React.FC<{
  label: string;
  helper?: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}> = ({ label, helper, options, selected, onChange }) => {
  const toggle = (opt: string) => {
    if (selected.includes(opt)) {
      onChange(selected.filter((x) => x !== opt));
    } else {
      onChange([...selected, opt]);
    }
  };

  return (
    <div>
      <FieldLabel label={label} helper={helper} />
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = selected.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() => toggle(opt)}
              aria-pressed={active}
              className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                active
                  ? 'bg-[#111315] border-[#111315] text-white'
                  : 'bg-[#F6F8FA] border-black/[0.08] text-[#3A434D] hover:bg-[#EDF1F4]'
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const PrivacyDocNotice: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div
    className={`rounded-xl bg-[#FEF3C7]/75 border border-[#F59E0B]/40 flex items-start gap-2.5 ${
      compact ? 'p-2.5' : 'p-3'
    }`}
  >
    <ShieldAlert className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" strokeWidth={2.4} />
    <div className="text-[11px] sm:text-xs text-[#78350F] leading-snug">
      <strong className="font-extrabold">Privacidad obligatoria:</strong> Antes de subir fotografías de documentación, tapa u oculta <strong>matrícula, número de bastidor, nombre y apellidos, domicilio y cualquier dato personal</strong>. No se mostrarán documentos originales sin ocultar datos personales en la versión pública.
    </div>
  </div>
);
