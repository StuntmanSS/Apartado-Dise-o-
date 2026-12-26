import React from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { VerificationStatus } from '../../types';

interface VerificationGateModalProps {
  isOpen: boolean;
  verificationStatus: VerificationStatus;
  context?: 'publish' | 'bid';
  vehicleName?: string;
  onClose: () => void;
  onSimulateVerified: () => void;
  onGoToVerification?: () => void;
}

export const VerificationGateModal: React.FC<VerificationGateModalProps> = ({
  isOpen,
  verificationStatus,
  context = 'publish',
  vehicleName,
  onClose,
  onSimulateVerified,
  onGoToVerification,
}) => {
  if (!isOpen) return null;

  const isPending = verificationStatus === 'pending';
  const isBidContext = context === 'bid';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="verification-gate-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-[24px] p-5 sm:p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
            <ShieldAlert className="w-6 h-6" strokeWidth={2.3} />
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

        {isBidContext ? (
          <>
            <h2
              id="verification-gate-title"
              className="mt-3.5 text-lg font-extrabold text-[#111315] leading-snug"
            >
              {isPending
                ? 'Tu verificación de identidad está pendiente'
                : 'Debes verificar tu identidad antes de pujar'}
            </h2>

            <p className="mt-2 text-sm text-[#4F5760] leading-relaxed">
              {isPending
                ? `Tu cuenta figura con verificación en revisión. Para pujar por ${
                    vehicleName ? `«${vehicleName}»` : 'este vehículo'
                  } necesitas tener la identidad verificada y aprobada en SHITBID AUTOSUBASTAS.`
                : `Para pujar por ${
                    vehicleName ? `«${vehicleName}»` : 'este vehículo'
                  } es obligatorio completar y aprobar la verificación de identidad de tu cuenta en SHITBID AUTOSUBASTAS.`}
            </p>

            <div className="mt-4 rounded-xl bg-[#F4F6F8] p-3 text-xs text-[#525A62] leading-relaxed">
              <strong>Control de acceso:</strong> esta acción no verifica tu cuenta automáticamente ni realiza ninguna puja. Puedes gestionar el estado de verificación existente desde tu perfil.
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              {onGoToVerification && (
                <button
                  type="button"
                  onClick={onGoToVerification}
                  className="w-full h-11 rounded-xl bg-[#00B5C2] hover:bg-[#00A4B0] text-white font-extrabold text-sm transition-colors cursor-pointer"
                >
                  Ir a verificación en mi perfil
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-full h-10 rounded-xl bg-[#EEF2F5] hover:bg-[#E1E7EC] text-[#111315] font-bold text-sm transition-colors cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </>
        ) : (
          <>
            <h2
              id="verification-gate-title"
              className="mt-3.5 text-lg font-extrabold text-[#111315] leading-snug"
            >
              {isPending
                ? 'Tu cuenta está pendiente de verificación'
                : 'Debes verificar tu cuenta para publicar'}
            </h2>

            <p className="mt-2 text-sm text-[#4F5760] leading-relaxed">
              {isPending
                ? 'Hemos recibido tu solicitud simulada, pero únicamente los usuarios con estado «Verificado» pueden iniciar la publicación de un vehículo en SHITBID AUTOSUBASTAS.'
                : 'La función «+ AÑADIR VEHÍCULO» está restringida a usuarios verificados. Completa la verificación de tu cuenta antes de poder publicar.'}
            </p>

            <div className="mt-4 rounded-xl bg-[#F4F6F8] p-3 text-xs text-[#525A62] leading-relaxed">
              <strong>Modo prototipo:</strong> No se realiza verificación real de DNI ni conexión con servicios externos. Puedes cambiar el estado de verificación en la barra demo superior o pulsar abajo para probar el recorrido como usuario verificado.
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onSimulateVerified}
                className="w-full h-11 rounded-xl bg-[#00B5C2] hover:bg-[#00A4B0] text-white font-extrabold text-sm transition-colors cursor-pointer"
              >
                Cambiar a usuario «Verificado» (demo)
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full h-10 rounded-xl bg-[#EEF2F5] hover:bg-[#E1E7EC] text-[#111315] font-bold text-sm transition-colors cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
