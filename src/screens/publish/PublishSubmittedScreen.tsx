import React from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Home,
  ShieldCheck,
  User,
} from 'lucide-react';
import { AdminSubmission } from '../../types';
import { evaluatePublishDraft } from '../../utils/publishScoring';

interface PublishSubmittedScreenProps {
  submission: AdminSubmission;
  onOpenAdminReview: () => void;
  onOpenProfile: () => void;
  onBackHome: () => void;
}

const CATEGORY_LABELS: Record<'used' | 'classic' | 'project', string> = {
  used: 'Usado / Seminuevo',
  classic: 'Clásico',
  project: 'Proyecto',
};

export const PublishSubmittedScreen: React.FC<PublishSubmittedScreenProps> = ({
  submission,
  onOpenAdminReview,
  onOpenProfile,
  onBackHome,
}) => {
  const scoring = evaluatePublishDraft(submission.draft);
  const category = submission.draft.category ?? 'used';
  const title =
    [
      submission.draft.make,
      submission.draft.model,
      submission.draft.version,
      submission.draft.manufactureYear,
    ]
      .filter(Boolean)
      .join(' ') || 'Vehículo sin identificar';

  return (
    <section
      aria-label="Anuncio enviado a revisión"
      className="py-5 sm:py-8 max-w-2xl mx-auto space-y-4"
    >
      <div className="bg-white rounded-[24px] p-5 sm:p-7 shadow-[0_6px_24px_rgba(15,23,42,0.08)] border border-black/[0.06] text-center">
        <div className="w-16 h-16 rounded-2xl bg-[#E5F9FA] text-[#00A8B5] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" strokeWidth={2.4} />
        </div>

        <p className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] text-[#92400E] text-xs font-extrabold uppercase tracking-wide">
          <Clock className="w-3.5 h-3.5" />
          Pendiente de revisión por SHITBID
        </p>

        <h1 className="mt-3 text-xl sm:text-2xl font-black text-[#111315] leading-tight">
          Tu ficha se ha enviado correctamente a revisión
        </h1>

        <p className="mt-2 text-sm text-[#4F5760] leading-relaxed max-w-lg mx-auto">
          En SHITBID AUTOSUBASTAS ningún anuncio se publica automáticamente.
          Nuestro equipo revisará la documentación, las fotografías, los datos
          técnicos y los elementos manuales antes de aprobar la subasta.
        </p>

        <div className="mt-5 rounded-2xl bg-[#F4F7F9] border border-black/[0.06] p-4 text-left space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#5B636B]">
              ID de publicación
            </span>
            <span className="text-xs font-mono font-bold text-[#111315]">
              {submission.id}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#5B636B]">
              Vehículo
            </span>
            <span className="text-sm font-extrabold text-[#111315]">
              {title}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#5B636B]">
              Categoría
            </span>
            <span className="text-xs font-bold text-[#007B85] bg-[#E5F9FA] px-2.5 py-0.5 rounded-md">
              {CATEGORY_LABELS[category]}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="rounded-xl bg-white p-3 border border-black/[0.06]">
              <p className="text-[10px] font-bold uppercase text-[#5B636B]">
                Completitud de ficha
              </p>
              <p className="text-lg font-black text-[#00A8B5] tabular-nums">
                {scoring.completenessPercent}%
              </p>
            </div>
            <div className="rounded-xl bg-white p-3 border border-black/[0.06]">
              <p className="text-[10px] font-bold uppercase text-[#5B636B]">
                Nivel de verificación
              </p>
              <p className="text-lg font-black text-[#111315] tabular-nums">
                {scoring.verificationPercent}%
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-black/[0.06] flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#00A8B5] shrink-0 mt-0.5" />
            <p className="text-[11.5px] text-[#4F5760] leading-snug">
              <span className="font-bold text-[#111315]">
                Declaración de veracidad registrada (simulado):
              </span>{' '}
              versión {submission.veracityRecord.textVersion} aceptada el{' '}
              {new Date(submission.veracityRecord.acceptedAt).toLocaleString(
                'es-ES'
              )}{' '}
              · sello {submission.draft.veracityDigest || submission.id}.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={onOpenAdminReview}
            className="flex-1 h-12 px-4 rounded-xl bg-[#00B5C2] hover:bg-[#00A3AF] active:scale-[0.99] text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(0,181,194,0.28)] cursor-pointer transition-all"
          >
            <ClipboardCheck className="w-4 h-4" />
            Ver en Revisión Admin (simulada)
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            className="h-12 px-4 rounded-xl bg-[#111315] hover:bg-[#23272B] text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <User className="w-4 h-4 text-[#00C2D1]" />
            Ir a Mi perfil
          </button>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          className="mt-3 w-full h-11 rounded-xl bg-[#F2F4F6] hover:bg-[#E7EBEE] text-[#111315] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <Home className="w-4 h-4" />
          Volver a Inicio
        </button>
      </div>
    </section>
  );
};
