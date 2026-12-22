import React from 'react';
import { Lock, X } from 'lucide-react';

interface LoginPromptModalProps {
  isOpen: boolean;
  reason: string;
  onClose: () => void;
  onGoToLogin: () => void;
  onQuickDemoLogin: () => void;
}

export const LoginPromptModal: React.FC<LoginPromptModalProps> = ({
  isOpen,
  reason,
  onClose,
  onGoToLogin,
  onQuickDemoLogin,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-prompt-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-white rounded-[24px] p-5 sm:p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#D7F5F7] text-[#009AA6] flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" strokeWidth={2.3} />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar aviso"
            className="min-w-[40px] min-h-[40px] -mt-1 -mr-1 rounded-full flex items-center justify-center text-[#5B636B] hover:bg-[#F2F4F6] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <h2
          id="auth-prompt-title"
          className="mt-3 text-lg font-extrabold text-[#111315] leading-snug"
        >
          Identifícate para continuar
        </h2>
        <p className="mt-1.5 text-sm text-[#4F5760] leading-relaxed">
          {reason}
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onGoToLogin}
            className="w-full h-12 rounded-xl bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.98] text-white font-extrabold text-sm tracking-wide transition-all cursor-pointer"
          >
            ACCEDER
          </button>

          <button
            type="button"
            onClick={onQuickDemoLogin}
            className="w-full h-11 rounded-xl bg-[#111315] hover:bg-[#23272B] active:scale-[0.98] text-white font-bold text-xs tracking-wide transition-all cursor-pointer"
          >
            Entrar al instante (sesión demo)
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full h-10 rounded-xl text-[#4F5760] hover:bg-[#F2F4F6] font-semibold text-sm transition-colors cursor-pointer"
          >
            Seguir como visitante
          </button>
        </div>
      </div>
    </div>
  );
};
