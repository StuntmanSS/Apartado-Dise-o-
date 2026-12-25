import React from 'react';
import { ClipboardCheck, ShieldAlert, ShieldCheck, Clock } from 'lucide-react';
import { VerificationStatus } from '../types';

interface DemoSessionBarProps {
  isAuthenticated: boolean;
  isAdminSession: boolean;
  verificationStatus: VerificationStatus;
  adminPendingCount: number;
  isAdminActive: boolean;
  isAdjudicationActive?: boolean;
  onSelectRole: (mode: 'guest' | 'user' | 'admin') => void;
  onChangeVerification: (status: VerificationStatus) => void;
  onOpenAdminReview: () => void;
  onOpenAdjudications?: () => void;
}

export const DemoSessionBar: React.FC<DemoSessionBarProps> = ({
  isAuthenticated,
  isAdminSession,
  verificationStatus,
  adminPendingCount,
  isAdminActive,
  isAdjudicationActive = false,
  onSelectRole,
  onChangeVerification,
  onOpenAdminReview,
  onOpenAdjudications,
}) => {
  const activeMode: 'guest' | 'user' | 'admin' = isAdminSession
    ? 'admin'
    : isAuthenticated
      ? 'user'
      : 'guest';

  return (
    <div className="w-full bg-white border-b border-black/[0.06]">
      <div className="max-w-5xl mx-auto px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-[#5B636B] whitespace-nowrap">
            Demo:
          </span>

          <div
            role="group"
            aria-label="Cambiar rol de sesión simulada"
            className="inline-flex items-center p-0.5 bg-[#EDF1F4] rounded-lg"
          >
            <button
              type="button"
              onClick={() => onSelectRole('guest')}
              aria-pressed={activeMode === 'guest'}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-md whitespace-nowrap transition-all cursor-pointer ${
                activeMode === 'guest'
                  ? 'bg-[#111315] text-white shadow-xs'
                  : 'text-[#525A62] hover:text-[#111315]'
              }`}
            >
              Visitante
            </button>
            <button
              type="button"
              onClick={() => onSelectRole('user')}
              aria-pressed={activeMode === 'user'}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-md whitespace-nowrap transition-all cursor-pointer ${
                activeMode === 'user'
                  ? 'bg-[#00A8B5] text-white shadow-xs'
                  : 'text-[#525A62] hover:text-[#111315]'
              }`}
            >
              Identificado
            </button>
            <button
              type="button"
              onClick={() => onSelectRole('admin')}
              aria-pressed={activeMode === 'admin'}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-md whitespace-nowrap transition-all cursor-pointer ${
                activeMode === 'admin'
                  ? 'bg-[#0B0C0E] text-[#00D4E4] shadow-xs'
                  : 'text-[#525A62] hover:text-[#111315]'
              }`}
            >
              Admin (Demo)
            </button>
          </div>

          {isAuthenticated && !isAdminSession && (
            <div
              role="group"
              aria-label="Cambiar estado de verificación simulado"
              className="inline-flex items-center p-0.5 bg-[#EDF1F4] rounded-lg"
            >
              <button
                type="button"
                onClick={() => onChangeVerification('verified')}
                aria-pressed={verificationStatus === 'verified'}
                className={`px-2 py-1 text-[11px] font-bold rounded-md inline-flex items-center gap-1 whitespace-nowrap transition-all cursor-pointer ${
                  verificationStatus === 'verified'
                    ? 'bg-[#15803D] text-white shadow-xs'
                    : 'text-[#525A62] hover:text-[#111315]'
                }`}
              >
                <ShieldCheck className="w-3 h-3" />
                Verificado
              </button>
              <button
                type="button"
                onClick={() => onChangeVerification('pending')}
                aria-pressed={verificationStatus === 'pending'}
                className={`px-2 py-1 text-[11px] font-bold rounded-md inline-flex items-center gap-1 whitespace-nowrap transition-all cursor-pointer ${
                  verificationStatus === 'pending'
                    ? 'bg-[#B45309] text-white shadow-xs'
                    : 'text-[#525A62] hover:text-[#111315]'
                }`}
              >
                <Clock className="w-3 h-3" />
                Pendiente
              </button>
              <button
                type="button"
                onClick={() => onChangeVerification('unverified')}
                aria-pressed={verificationStatus === 'unverified'}
                className={`px-2 py-1 text-[11px] font-bold rounded-md inline-flex items-center gap-1 whitespace-nowrap transition-all cursor-pointer ${
                  verificationStatus === 'unverified'
                    ? 'bg-[#B91C1C] text-white shadow-xs'
                    : 'text-[#525A62] hover:text-[#111315]'
                }`}
              >
                <ShieldAlert className="w-3 h-3" />
                No verificado
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenAdminReview}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              isAdminActive
                ? 'bg-[#111315] text-[#00D4E4]'
                : 'bg-[#E5F9FA] text-[#007B85] hover:bg-[#D2F3F6]'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            Revisión Admin ({adminPendingCount})
          </button>

          {onOpenAdjudications && (
            <button
              type="button"
              onClick={onOpenAdjudications}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                isAdjudicationActive
                  ? 'bg-[#111315] text-[#00D4E4]'
                  : 'bg-[#00B5C2]/15 text-[#007B85] hover:bg-[#00B5C2]/25'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Adjudicaciones
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
