import React from 'react';
import {
  AlertTriangle,
  ClipboardCheck,
  Clock,
  Edit3,
  FileText,
  LogOut,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import {
  AdminReviewStatus,
  AdminSubmission,
  DemoUser,
  PublishDraft,
  VerificationStatus,
} from '../types';
import { evaluatePublishDraft } from '../utils/publishScoring';

interface ProfileScreenProps {
  user: DemoUser;
  savedDraft: PublishDraft | null;
  submissions: AdminSubmission[];
  onAddVehicle: () => void;
  onResumeDraft: () => void;
  onDiscardDraft: () => void;
  onCorrectSubmission: (submission: AdminSubmission) => void;
  onOpenAdminReview: () => void;
  onChangeVerification: (status: VerificationStatus) => void;
  onLogout: () => void;
  onBackHome: () => void;
}

const VERIFICATION_META: Record<
  VerificationStatus,
  {
    label: string;
    description: string;
    badgeClass: string;
    icon: React.ReactNode;
  }
> = {
  verified: {
    label: 'Cuenta verificada',
    description:
      'Tu perfil verificado (simulado) tiene permiso para iniciar publicaciones de vehículos.',
    badgeClass: 'bg-[#DCFCE7] text-[#166534]',
    icon: <ShieldCheck className="w-4 h-4" />,
  },
  pending: {
    label: 'Pendiente de verificación',
    description:
      'Hasta que tu cuenta pase a estado «Verificado», no podrás iniciar nuevas publicaciones.',
    badgeClass: 'bg-[#FEF3C7] text-[#92400E]',
    icon: <Clock className="w-4 h-4" />,
  },
  unverified: {
    label: 'Cuenta no verificada',
    description:
      'Solo los usuarios verificados pueden pulsar «+ AÑADIR VEHÍCULO» y enviar anuncios a revisión.',
    badgeClass: 'bg-[#FEE2E2] text-[#991B1B]',
    icon: <ShieldAlert className="w-4 h-4" />,
  },
};

const SUBMISSION_STATUS_BADGE: Record<
  AdminReviewStatus,
  { label: string; className: string }
> = {
  pending: {
    label: 'Pendiente de revisión por SHITBID',
    className: 'bg-[#FEF3C7] text-[#92400E]',
  },
  in_review: {
    label: 'En revisión',
    className: 'bg-[#D8F5F7] text-[#007B85]',
  },
  needs_corrections: {
    label: 'Necesita correcciones',
    className: 'bg-[#FFEDD5] text-[#9A3412]',
  },
  approved: {
    label: 'Aprobado (simulado)',
    className: 'bg-[#DCFCE7] text-[#166534]',
  },
  rejected: {
    label: 'Rechazado',
    className: 'bg-[#FEE2E2] text-[#991B1B]',
  },
};

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  user,
  savedDraft,
  submissions,
  onAddVehicle,
  onResumeDraft,
  onDiscardDraft,
  onCorrectSubmission,
  onOpenAdminReview,
  onChangeVerification,
  onLogout,
  onBackHome,
}) => {
  const vMeta = VERIFICATION_META[user.verificationStatus];
  const draftScoring = savedDraft ? evaluatePublishDraft(savedDraft) : null;
  const draftTitle = savedDraft
    ? [
        savedDraft.make,
        savedDraft.model,
        savedDraft.version,
        savedDraft.manufactureYear,
      ]
        .filter(Boolean)
        .join(' ') || 'Borrador sin identificar todavía'
    : '';

  return (
    <section
      aria-label="Mi perfil"
      className="py-3 sm:py-5 max-w-2xl mx-auto space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl sm:text-2xl font-black text-[#111315]">
          Mi perfil
        </h1>
        <button
          type="button"
          onClick={onBackHome}
          className="text-xs font-bold text-[#008C99] hover:underline cursor-pointer"
        >
          Volver a Inicio
        </button>
      </div>

      {/* Tarjeta de usuario y estado de verificación */}
      <div className="bg-white rounded-[20px] p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.06)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#111315] text-[#00C2D1] flex items-center justify-center shrink-0">
              <User className="w-6 h-6" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <p className="text-base font-extrabold text-[#111315] truncate">
                {user.displayName}
              </p>
              <p className="text-xs font-semibold text-[#5B636B] truncate">
                {user.email}
              </p>
              <span
                className={`mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${vMeta.badgeClass}`}
              >
                {vMeta.icon}
                {vMeta.label}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="h-10 px-4 rounded-xl bg-[#111315] hover:bg-[#23272B] active:scale-[0.98] text-white font-bold text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-[#00C2D1]" strokeWidth={2.3} />
            Cerrar sesión
          </button>
        </div>

        <p className="text-xs text-[#4F5760] leading-relaxed bg-[#F4F7F9] rounded-xl p-3">
          {vMeta.description}
        </p>

        {/* Botón principal único para iniciar una nueva publicación */}
        <div className="pt-1">
          <button
            type="button"
            onClick={onAddVehicle}
            className="w-full h-13 px-5 rounded-2xl bg-[#00B5C2] hover:bg-[#00A3AF] active:scale-[0.99] text-white font-black text-base tracking-wide uppercase inline-flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(0,181,194,0.34)] transition-all cursor-pointer"
          >
            <Plus className="w-5 h-5" strokeWidth={3} />
            + AÑADIR VEHÍCULO
          </button>
          {user.verificationStatus !== 'verified' && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#92400E]">
              <span>
                Bloqueado mientras tu estado sea «
                {user.verificationStatus === 'pending'
                  ? 'Pendiente'
                  : 'No verificado'}
                ».
              </span>
              <button
                type="button"
                onClick={() => onChangeVerification('verified')}
                className="font-extrabold text-[#008C99] underline cursor-pointer"
              >
                Simular cuenta verificada
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Borrador guardado (independiente de + AÑADIR VEHÍCULO) */}
      {savedDraft && draftScoring && (
        <div className="bg-white rounded-[20px] p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.06)] border border-[#00B5C2]/35 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#00A8B5] shrink-0" />
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#008C99]">
                  Borrador en curso (guardado local)
                </p>
                <h2 className="text-sm sm:text-base font-extrabold text-[#111315]">
                  {draftTitle}
                </h2>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#E5F9FA] text-[#007B85] text-[11px] font-extrabold tabular-nums">
              {draftScoring.completenessPercent}% completitud
            </span>
          </div>

          <p className="text-xs text-[#5B636B]">
            Última actualización:{' '}
            {new Date(savedDraft.updatedAt).toLocaleString('es-ES')} · Paso{' '}
            {savedDraft.currentStep}.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onResumeDraft}
              className="flex-1 h-10 px-4 rounded-xl bg-[#111315] hover:bg-[#23272B] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-4 h-4 text-[#00C2D1]" />
              Continuar borrador
            </button>
            <button
              type="button"
              onClick={onDiscardDraft}
              className="h-10 px-3.5 rounded-xl bg-[#FEE2E2] hover:bg-[#FECACA] text-[#991B1B] font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Descartar
            </button>
          </div>
        </div>
      )}

      {/* Mis anuncios enviados a revisión */}
      <div className="bg-white rounded-[20px] p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.06)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#111315]">
              Mis anuncios enviados a revisión ({submissions.length})
            </h2>
            <p className="text-xs text-[#5B636B]">
              Los anuncios enviados quedan en revisión administrativa antes de
              publicarse.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAdminReview}
            className="h-9 px-3 rounded-xl bg-[#E5F9FA] hover:bg-[#D2F3F6] text-[#007B85] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4" />
            Abrir vista Admin
          </button>
        </div>

        {submissions.length === 0 ? (
          <p className="text-xs text-[#5B636B] py-4 text-center bg-[#F4F7F9] rounded-xl">
            Todavía no has enviado ningún vehículo a revisión.
          </p>
        ) : (
          <div className="space-y-2.5">
            {submissions.map((item) => {
              const badge = SUBMISSION_STATUS_BADGE[item.status];
              const sc = evaluatePublishDraft(item.draft);
              const label =
                [
                  item.draft.make,
                  item.draft.model,
                  item.draft.version,
                  item.draft.manufactureYear,
                ]
                  .filter(Boolean)
                  .join(' ') || 'Vehículo sin título';

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-black/[0.08] bg-[#FAFBFD] p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-[#111315]">
                        {label}
                      </p>
                      <p className="text-[11px] text-[#5B636B]">
                        {item.id} · Completitud {sc.completenessPercent}% ·
                        Verificación {sc.verificationPercent}%
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  {item.status === 'needs_corrections' && (
                    <div className="rounded-xl bg-[#FFF7ED] border border-[#FDBA74] p-3 space-y-2">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
                        <p className="text-xs text-[#9A3412] leading-snug">
                          <span className="font-extrabold">
                            Motivo de corrección:
                          </span>{' '}
                          {item.correctionReason ||
                            'SHITBID solicita revisar la ficha antes de aprobarla.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onCorrectSubmission(item)}
                        className="h-9 px-3.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Corregir ficha y reenviar
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
