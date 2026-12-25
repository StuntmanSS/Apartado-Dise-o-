import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  PauseCircle,
  PlayCircle,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { AdjudicationCase, ParticipantRole } from '../../types/adjudication';
import {
  doesAdjudicationAddToSellerStats,
  doesAdjudicationCountAsCompletedSale,
  evaluatePostReleaseSchedule,
  formatDateOnlyEs,
  formatDateTimeEs,
  hasActivePostReleaseIncident,
  openPostReleaseIncident,
  recordPostReleaseExtensionConsent,
  recordPostReleasePartyConfirmation,
  resolvePostReleaseIncident,
} from '../../utils/adjudicationEngine';

interface PostReleaseProcedurePanelProps {
  dossier: AdjudicationCase;
  adminName: string;
  onUpdateDossier: (next: AdjudicationCase) => void;
  onOpenArchive: () => void;
}

const STATUS_BADGE: Record<
  NonNullable<AdjudicationCase['postReleaseProcedure']>['status'],
  { label: string; className: string }
> = {
  en_plazo_30_dias: {
    label: 'EN PLAZO (30 DÍAS NATURALES)',
    className: 'bg-[#E6F8F9] text-[#007B85] border-[#00B5C2]/40',
  },
  pausado_por_incidencia: {
    label: 'PLAZO PAUSADO POR INCIDENCIA ACTIVA',
    className: 'bg-[#FFF7ED] text-[#C2410C] border-[#F97316]/45',
  },
  prorroga_15_dias: {
    label: 'PRÓRROGA +15 DÍAS ACTIVA (45 DÍAS)',
    className: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#3B82F6]/40',
  },
  compraventa_confirmada: {
    label: 'COMPRAVENTA CONFIRMADA (AMBAS PARTES)',
    className: 'bg-[#ECFDF5] text-[#15803D] border-[#16A34A]/40',
  },
  cerrado_por_inactividad: {
    label: 'CERRADO POR INACTIVIDAD (NO COMPUTA VENTA)',
    className: 'bg-[#FEF2F2] text-[#B91C1C] border-[#DC2626]/40',
  },
};

export const PostReleaseProcedurePanel: React.FC<
  PostReleaseProcedurePanelProps
> = ({ dossier, adminName, onUpdateDossier, onOpenArchive }) => {
  const proc = dossier.postReleaseProcedure;
  const [incidentRole, setIncidentRole] = useState<ParticipantRole>('buyer');
  const [incidentReason, setIncidentReason] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState(
    'Incidencia revisada y resuelta con acuerdo de las partes.'
  );
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  if (!proc) return null;

  const isClosed =
    proc.status === 'compraventa_confirmada' ||
    proc.status === 'cerrado_por_inactividad';
  const activeIncident = hasActivePostReleaseIncident(proc);
  const badge = STATUS_BADGE[proc.status];
  const countsAsSale = doesAdjudicationCountAsCompletedSale(dossier);
  const addsToStats = doesAdjudicationAddToSellerStats(dossier);

  const handleConfirmParty = (role: ParticipantRole) => {
    const res = recordPostReleasePartyConfirmation(dossier, role);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateDossier(res.dossier);
    setFeedback({
      type: 'ok',
      text:
        res.dossier.postReleaseProcedure?.status === 'compraventa_confirmada'
          ? 'Compraventa confirmada por comprador y vendedor. Expediente cerrado como operación completada.'
          : `Confirmación independiente del ${role === 'buyer' ? 'comprador' : 'vendedor'} registrada. Falta la confirmación de la otra parte.`,
    });
  };

  const handleOpenIncident = (e: React.FormEvent) => {
    e.preventDefault();
    const res = openPostReleaseIncident(dossier, {
      role: incidentRole,
      reason: incidentReason,
    });
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateDossier(res.dossier);
    setIncidentReason('');
    setFeedback({
      type: 'ok',
      text: `Incidencia ${res.incident.id} abierta. El cómputo del plazo de 30 días queda PAUSADO mientras permanezca activa.`,
    });
  };

  const handleResolveIncident = (incidentId: string) => {
    const res = resolvePostReleaseIncident(dossier, {
      incidentId,
      resolvedBy: adminName,
      resolutionNotes,
    });
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateDossier(res.dossier);
    setFeedback({
      type: 'ok',
      text: `Incidencia ${incidentId} resuelta y cómputo del plazo reanudado.`,
    });
  };

  const handleAcceptExtension = (role: ParticipantRole) => {
    const res = recordPostReleaseExtensionConsent(dossier, role);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateDossier(res.dossier);
    setFeedback({
      type: 'ok',
      text: res.activated
        ? 'Prórroga de +15 días ACTIVADA tras aceptación expresa de comprador y vendedor sobre incidencia activa.'
        : `Aceptación de prórroga registrada por el ${role === 'buyer' ? 'comprador' : 'vendedor'}. Pendiente la aceptación expresa de la otra parte.`,
    });
  };

  const handleEvaluateScheduleAtOffset = (daysAfterStart: number, label: string) => {
    const startMs = Date.parse(proc.startedAt);
    const simulatedIso = new Date(
      startMs + daysAfterStart * 24 * 60 * 60 * 1000 + 60 * 60 * 1000
    ).toISOString();
    const res = evaluatePostReleaseSchedule(
      dossier,
      simulatedIso,
      `${adminName} (evaluación manual en cliente — ${label})`
    );
    onUpdateDossier(res.dossier);
    if (activeIncident) {
      setFeedback({
        type: 'ok',
        text: 'Plazo PAUSADO por incidencia activa: los avisos de cierre y el cierre por inactividad quedan bloqueados mientras la incidencia siga abierta.',
      });
    } else if (res.closedByInactivity) {
      setFeedback({
        type: 'ok',
        text: 'Expediente cerrado por inactividad en la simulación. Marcado expresamente como NO venta completada y NO incluido en estadísticas del vendedor.',
      });
    } else if (res.newlyTriggeredWarnings.length > 0) {
      setFeedback({
        type: 'ok',
        text: `Evaluados en cliente ${res.newlyTriggeredWarnings.length} aviso(s) programados hasta ${label}.`,
      });
    } else {
      setFeedback({
        type: 'ok',
        text: `Sin nuevos hitos vencidos para ${label}.`,
      });
    }
  };

  return (
    <div className="rounded-2xl bg-white border-2 border-[#00B5C2]/65 p-4 sm:p-5 space-y-5 shadow-[0_8px_24px_rgba(11,12,14,0.06)]">
      {/* Cabecera del procedimiento */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3 pb-4 border-b border-black/[0.08]">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#0B0C0E] text-[#00C2D1] flex items-center justify-center shrink-0">
            <CalendarClock className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-black text-[#007B85]">
                Paso 8 · Procedimiento post-liberación
              </span>
              <span
                className={`px-2 py-0.5 rounded-md border text-[10.5px] font-black ${badge.className}`}
              >
                {badge.label}
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-black text-[#0B0C0E]">
              Seguimiento de compraventa ({proc.naturalDays} días naturales)
            </h3>
            <p className="text-xs text-[#4B535C] leading-relaxed">
              Inicio:{' '}
              <strong className="tabular-nums">
                {formatDateTimeEs(proc.startedAt)}
              </strong>{' '}
              · Fecha límite efectiva:{' '}
              <strong className="tabular-nums text-[#0B0C0E]">
                {formatDateTimeEs(proc.deadlineAt)}
              </strong>
              {proc.pausedAt && (
                <span className="text-[#C2410C] font-bold">
                  {' '}
                  · Pausado desde {formatDateTimeEs(proc.pausedAt)}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border ${
              countsAsSale
                ? 'bg-[#ECFDF5] text-[#15803D] border-[#16A34A]/35'
                : 'bg-[#F6F8FA] text-[#4B535C] border-black/10'
            }`}
          >
            Cuenta como venta: {countsAsSale ? 'SÍ' : 'NO'}
          </span>
          <span
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border ${
              addsToStats
                ? 'bg-[#ECFDF5] text-[#15803D] border-[#16A34A]/35'
                : 'bg-[#F6F8FA] text-[#4B535C] border-black/10'
            }`}
          >
            Estadísticas vendedor: {addsToStats ? 'SUMA' : 'NO SUMA'}
          </span>
          <button
            type="button"
            onClick={onOpenArchive}
            className="h-9 px-3.5 rounded-xl bg-[#0B0C0E] hover:bg-[#23272B] text-white text-xs font-extrabold whitespace-nowrap cursor-pointer"
          >
            Archivo contable
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'err' ? 'alert' : 'status'}
          className={`rounded-xl px-3.5 py-2.5 text-xs font-bold flex items-start justify-between gap-2 border ${
            feedback.type === 'err'
              ? 'bg-[#FEF2F2] border-[#DC2626]/35 text-[#991B1B]'
              : 'bg-[#E6F8F9] border-[#00B5C2]/40 text-[#0B4F55]'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="font-black underline shrink-0 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* 1. CONFIRMACIÓN INDEPENDIENTE DE COMPRADOR Y VENDEDOR */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {(
          [
            {
              role: 'buyer' as const,
              title: 'Confirmación del comprador',
              name: dossier.buyer.fullName,
              conf: proc.buyerConfirmation,
            },
            {
              role: 'seller' as const,
              title: 'Confirmación del vendedor',
              name: dossier.seller.fullName,
              conf: proc.sellerConfirmation,
            },
          ] as const
        ).map((item) => (
          <div
            key={item.role}
            className="rounded-xl bg-[#F8FAFC] border border-black/[0.08] p-3.5 flex flex-col justify-between gap-2.5 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-extrabold text-[#111315]">{item.title}</p>
                <p className="text-[#5B636B] font-semibold">{item.name}</p>
              </div>
              <span
                className={`font-black whitespace-nowrap ${
                  item.conf.confirmed ? 'text-[#15803D]' : 'text-[#B45309]'
                }`}
              >
                {item.conf.confirmed ? 'CONFIRMADA' : 'PENDIENTE'}
              </span>
            </div>

            {item.conf.confirmed && item.conf.confirmedAt ? (
              <p className="text-[11px] text-[#15803D] font-bold flex items-center gap-1 tabular-nums">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                Confirmado el {formatDateTimeEs(item.conf.confirmedAt)}
              </p>
            ) : (
              <button
                type="button"
                disabled={isClosed}
                onClick={() => handleConfirmParty(item.role)}
                className={`h-9 px-3 rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  isClosed
                    ? 'bg-[#E5E9EE] text-[#8B949E] cursor-not-allowed'
                    : 'bg-[#00B5C2] hover:bg-[#009AA6] text-white cursor-pointer'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                Registrar confirmación del{' '}
                {item.role === 'buyer' ? 'comprador' : 'vendedor'}
              </button>
            )}
          </div>
        ))}
      </div>

      {/* 2. INCIDENCIAS (PAUSA DEL PLAZO) Y PRÓRROGA CONDICIONADA DE +15 DÍAS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Apertura y gestión de incidencias */}
        <div className="rounded-xl border border-black/[0.08] p-4 space-y-3 bg-white">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-black text-[#111315] flex items-center gap-1.5">
              <PauseCircle className="w-4 h-4 text-[#F97316]" />
              Incidencias y pausa automática del plazo
            </p>
            <span className="text-[11px] font-bold text-[#5B636B]">
              {proc.incidents.filter((i) => i.active).length} activa(s)
            </span>
          </div>

          {!isClosed && (
            <form onSubmit={handleOpenIncident} className="space-y-2">
              <div className="flex gap-1.5">
                {(['buyer', 'seller'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setIncidentRole(r)}
                    className={`h-8 px-2.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                      incidentRole === r
                        ? 'bg-[#0B0C0E] text-white'
                        : 'bg-[#F2F4F6] text-[#4B535C]'
                    }`}
                  >
                    {r === 'buyer' ? 'Abre comprador' : 'Abre vendedor'}
                  </button>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={incidentReason}
                  onChange={(e) => setIncidentReason(e.target.value)}
                  placeholder="Motivo de la incidencia (pausa el reloj de 30 días)..."
                  className="flex-1 h-9 px-3 rounded-lg bg-[#F6F8FA] border border-black/15 text-xs text-[#111315] focus:outline-none focus:bg-white focus:border-[#00B5C2]"
                />
                <button
                  type="submit"
                  className="h-9 px-3.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-extrabold whitespace-nowrap cursor-pointer"
                >
                  Abrir incidencia
                </button>
              </div>
            </form>
          )}

          {proc.incidents.length === 0 ? (
            <p className="text-[11.5px] text-[#5B636B]">
              Sin incidencias abiertas. Mientras no exista incidencia activa, el cómputo de 30 días sigue corriendo con normalidad.
            </p>
          ) : (
            <div className="space-y-2">
              {proc.incidents.map((inc) => (
                <div
                  key={inc.id}
                  className={`rounded-lg p-2.5 border text-[11.5px] space-y-1.5 ${
                    inc.active
                      ? 'bg-[#FFF7ED] border-[#F97316]/40 text-[#7C2D12]'
                      : 'bg-[#F8FAFC] border-black/[0.08] text-[#4B535C]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black">
                      {inc.id} · {inc.openedByName} (
                      {inc.openedBy === 'buyer' ? 'comprador' : 'vendedor'})
                    </span>
                    <span className="font-extrabold">
                      {inc.active ? 'ACTIVA (PAUSA)' : 'RESUELTA'}
                    </span>
                  </div>
                  <p>{inc.reason}</p>
                  {inc.active && !isClosed && (
                    <div className="flex flex-col sm:flex-row gap-1.5 pt-1">
                      <input
                        type="text"
                        value={resolutionNotes}
                        onChange={(e) => setResolutionNotes(e.target.value)}
                        className="flex-1 h-8 px-2.5 rounded-md bg-white border border-black/15 text-[11px] text-[#111315]"
                      />
                      <button
                        type="button"
                        onClick={() => handleResolveIncident(inc.id)}
                        className="h-8 px-2.5 rounded-md bg-[#0B0C0E] hover:bg-[#23272B] text-white text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <PlayCircle className="w-3.5 h-3.5 text-[#00C2D1]" />
                        Resolver y reanudar
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Prórroga condicionada de +15 días */}
        <div className="rounded-xl border border-black/[0.08] p-4 space-y-3 bg-white">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-black text-[#111315] flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-[#008C97]" />
              Prórroga condicionada (+15 días naturales)
            </p>
            <span
              className={`text-[11px] font-black ${
                proc.extension15Days.activated
                  ? 'text-[#1D4ED8]'
                  : activeIncident
                    ? 'text-[#007B85]'
                    : 'text-[#8B949E]'
              }`}
            >
              {proc.extension15Days.activated
                ? 'ACTIVADA (+15 DÍAS)'
                : activeIncident
                  ? 'HABILITADA POR INCIDENCIA'
                  : 'BLOQUEADA (SIN INCIDENCIA)'}
            </span>
          </div>

          <p className="text-[11.5px] text-[#4B535C] leading-snug">
            Regla obligatoria: la ampliación de 15 días únicamente se permite si existe una{' '}
            <strong>incidencia activa</strong> y constan las{' '}
            <strong>aceptaciones expresas de comprador y vendedor</strong>.
          </p>

          <div className="grid grid-cols-2 gap-2 text-[11.5px]">
            <div className="p-2.5 rounded-lg bg-[#F6F8FA] border border-black/[0.06]">
              <span className="block text-[#5B636B]">Comprador</span>
              <strong
                className={
                  proc.extension15Days.buyerAccepted
                    ? 'text-[#15803D]'
                    : 'text-[#111315]'
                }
              >
                {proc.extension15Days.buyerAccepted
                  ? 'Aceptada'
                  : 'Pendiente'}
              </strong>
            </div>
            <div className="p-2.5 rounded-lg bg-[#F6F8FA] border border-black/[0.06]">
              <span className="block text-[#5B636B]">Vendedor</span>
              <strong
                className={
                  proc.extension15Days.sellerAccepted
                    ? 'text-[#15803D]'
                    : 'text-[#111315]'
                }
              >
                {proc.extension15Days.sellerAccepted
                  ? 'Aceptada'
                  : 'Pendiente'}
              </strong>
            </div>
          </div>

          {!isClosed && !proc.extension15Days.activated && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleAcceptExtension('buyer')}
                disabled={proc.extension15Days.buyerAccepted}
                className={`h-8 px-3 rounded-lg text-[11px] font-extrabold transition-colors ${
                  proc.extension15Days.buyerAccepted
                    ? 'bg-[#ECFDF5] text-[#15803D] cursor-default'
                    : activeIncident
                      ? 'bg-[#0B0C0E] hover:bg-[#23272B] text-white cursor-pointer'
                      : 'bg-[#F2F4F6] hover:bg-[#E5E9EE] text-[#5B636B] cursor-pointer'
                }`}
              >
                Aceptación comprador (+15d)
              </button>
              <button
                type="button"
                onClick={() => handleAcceptExtension('seller')}
                disabled={proc.extension15Days.sellerAccepted}
                className={`h-8 px-3 rounded-lg text-[11px] font-extrabold transition-colors ${
                  proc.extension15Days.sellerAccepted
                    ? 'bg-[#ECFDF5] text-[#15803D] cursor-default'
                    : activeIncident
                      ? 'bg-[#0B0C0E] hover:bg-[#23272B] text-white cursor-pointer'
                      : 'bg-[#F2F4F6] hover:bg-[#E5E9EE] text-[#5B636B] cursor-pointer'
                }`}
              >
                Aceptación vendedor (+15d)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3. AVISOS PROGRAMADOS Y CIERRE POR INACTIVIDAD (TRANSPARENCIA SOBRE BACKEND) */}
      <div className="rounded-xl bg-[#FAFBFD] border border-black/[0.08] p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs font-black text-[#111315] flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#008C97]" />
              Hitos de aviso y cierre por inactividad
            </p>
            <p className="text-[11px] text-[#5B636B] mt-0.5 leading-snug">
              <strong className="text-[#9A3412]">Nota honesta del prototipo:</strong>{' '}
              los avisos automáticos y el cierre en segundo plano sin abrir la aplicación requieren un{' '}
              <strong>cron/scheduler en backend</strong>. Aquí se muestran las fechas programadas y puedes probar la evaluación manual en cliente.
            </p>
          </div>

          {!isClosed && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleEvaluateScheduleAtOffset(27, 'Día 27 (aviso previo)')}
                className="h-8 px-2.5 rounded-lg bg-white border border-black/15 hover:bg-[#F2F4F6] text-[11px] font-extrabold text-[#111315] cursor-pointer"
              >
                Simular evaluación Día 27
              </button>
              <button
                type="button"
                onClick={() =>
                  handleEvaluateScheduleAtOffset(
                    proc.naturalDays + 1,
                    `Día ${proc.naturalDays + 1} (inactividad)`
                  )
                }
                className="h-8 px-2.5 rounded-lg bg-[#FEF2F2] border border-[#DC2626]/35 hover:bg-[#FEE2E2] text-[11px] font-extrabold text-[#B91C1C] cursor-pointer"
              >
                Simular cierre por inactividad (Día {proc.naturalDays + 1})
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
          {proc.warnings.map((w) => (
            <div
              key={w.id}
              className="rounded-lg bg-white border border-black/[0.07] p-2.5 space-y-1"
            >
              <p className="font-extrabold text-[#111315] leading-snug">
                {w.label}
              </p>
              <p className="text-[#5B636B] tabular-nums">
                Fecha: <strong>{formatDateOnlyEs(w.scheduledFor)}</strong>
              </p>
              <span
                className={`inline-block font-extrabold ${
                  w.status === 'evaluado_en_cliente'
                    ? 'text-[#007B85]'
                    : 'text-[#B45309]'
                }`}
              >
                {w.status === 'evaluado_en_cliente'
                  ? 'Evaluado en cliente (simulado)'
                  : 'Pendiente de cron backend'}
              </span>
            </div>
          ))}
        </div>

        {proc.status === 'cerrado_por_inactividad' && (
          <div className="rounded-lg bg-[#FEF2F2] border border-[#DC2626]/30 px-3 py-2 text-xs text-[#991B1B] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
            <span>
              <strong>Cerrado por inactividad:</strong> este expediente{' '}
              <strong>NO computa como venta completada</strong> ni se suma a las estadísticas del vendedor.
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
