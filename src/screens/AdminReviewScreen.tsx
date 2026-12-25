import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Edit3,
  FileWarning,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { AdminReviewStatus, AdminSubmission } from '../types';
import {
  computeDocumentalStatus,
  evaluatePublishDraft,
} from '../utils/publishScoring';
import {
  attemptUpdatePrivatePricing,
  calculateStartingPrice,
  formatEuroAmount,
  parsePositiveEuroAmount,
  readPrivatePricingDossier,
  resolveDraftOrientativePrice,
  sanitizeEuroInput,
} from '../utils/auctionPricing';

interface AdminReviewScreenProps {
  submissions: AdminSubmission[];
  onUpdateSubmission: (id: string, patch: Partial<AdminSubmission>) => void;
  onOpenSellerCorrection: (submission: AdminSubmission) => void;
  onOpenAdjudications?: () => void;
  onBackHome: () => void;
}

const STATUS_META: Record<
  AdminReviewStatus,
  { label: string; badgeClass: string }
> = {
  pending: {
    label: 'Pendiente de revisión',
    badgeClass: 'bg-[#FEF3C7] text-[#92400E]',
  },
  in_review: {
    label: 'En revisión',
    badgeClass: 'bg-[#D8F5F7] text-[#007B85]',
  },
  needs_corrections: {
    label: 'Necesita correcciones',
    badgeClass: 'bg-[#FFEDD5] text-[#9A3412]',
  },
  approved: {
    label: 'Aprobado',
    badgeClass: 'bg-[#DCFCE7] text-[#166534]',
  },
  rejected: {
    label: 'Rechazado',
    badgeClass: 'bg-[#FEE2E2] text-[#991B1B]',
  },
};

export const AdminReviewScreen: React.FC<AdminReviewScreenProps> = ({
  submissions,
  onUpdateSubmission,
  onOpenSellerCorrection,
  onOpenAdjudications,
  onBackHome,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    submissions[0]?.id ?? ''
  );
  const [correctionInput, setCorrectionInput] = useState('');
  const [adminOrientativeInput, setAdminOrientativeInput] = useState('');
  const [adminOrientativeNotice, setAdminOrientativeNotice] = useState<string | null>(null);

  const selected =
    submissions.find((s) => s.id === selectedId) ?? submissions[0] ?? null;

  if (!selected) {
    return (
      <section className="py-5 max-w-3xl mx-auto">
        <div className="bg-white rounded-2xl p-8 text-center">
          <p className="font-extrabold text-[#111315]">
            No hay anuncios enviados todavía
          </p>
          <button
            type="button"
            onClick={onBackHome}
            className="mt-4 h-11 px-5 rounded-xl bg-[#00B5C2] text-white font-extrabold text-sm cursor-pointer"
          >
            VOLVER A INICIO
          </button>
        </div>
      </section>
    );
  }

  const scoring = evaluatePublishDraft(selected.draft, selected);
  const d = selected.draft;
  const title =
    [d.make, d.model, d.version].filter(Boolean).join(' ') || 'Sin título';
  const catLabel =
    d.category === 'used'
      ? 'Usado / Seminuevo'
      : d.category === 'classic'
      ? 'Clásico'
      : 'Proyecto';

  const toggleCheck = (checkId: string) => {
    const nextChecks = selected.verifiedChecks.map((c) =>
      c.id === checkId ? { ...c, checked: !c.checked } : c
    );
    onUpdateSubmission(selected.id, { verifiedChecks: nextChecks });
  };

  const handleRequestCorrection = () => {
    const reason =
      correctionInput.trim() ||
      'Por favor, revisa la fotografía de portada y amplía el detalle de averías o documentación.';
    onUpdateSubmission(selected.id, {
      status: 'needs_corrections',
      correctionReason: reason,
    });
    setCorrectionInput('');
  };

  return (
    <section
      aria-label="Revisión administrativa simulada"
      className="py-3 sm:py-5 max-w-5xl mx-auto space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackHome}
            className="h-9 px-3 rounded-xl bg-white shadow-xs text-xs font-bold text-[#111315] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Inicio
          </button>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-[#111315] leading-tight">
              Revisión administrativa (simulada)
            </h1>
            <p className="text-xs text-[#606A73]">
              Vista ficticia para comprobar expedientes recibidos · Sin backend ni permisos reales
            </p>
          </div>
        </div>

        {onOpenAdjudications && (
          <button
            type="button"
            onClick={onOpenAdjudications}
            className="h-9 px-3.5 rounded-xl bg-[#0B0C0E] hover:bg-[#23272B] text-[#00C2D1] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Ir a Gestión de adjudicación
          </button>
        )}
      </div>

      {/* Selector de expedientes */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {submissions.map((sub) => {
          const active = sub.id === selected.id;
          const st = STATUS_META[sub.status];
          const label =
            [sub.draft.make, sub.draft.model].filter(Boolean).join(' ') ||
            sub.id;
          return (
            <button
              key={sub.id}
              type="button"
              onClick={() => setSelectedId(sub.id)}
              className={`px-3.5 py-2 rounded-xl border text-left shrink-0 transition-all cursor-pointer ${
                active
                  ? 'bg-[#111315] text-white border-[#111315]'
                  : 'bg-white text-[#111315] border-black/10 hover:bg-[#F5F7F9]'
              }`}
            >
              <span className="block text-xs font-extrabold">{label}</span>
              <span
                className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                  active ? 'bg-[#00B5C2] text-[#0B0C0E]' : st.badgeClass
                }`}
              >
                {st.label}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Columna izquierda: Expediente completo */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-[20px] p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.06)] border border-black/[0.05] space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold text-[#009AA6] uppercase">
                  {selected.id} · {catLabel}
                </span>
                <h2 className="text-xl font-extrabold text-[#111315]">
                  {title}
                </h2>
                <p className="text-xs text-[#606A73] mt-0.5">
                  Vendedor: {selected.submittedByName} ({selected.submittedByEmail}) · Enviado:{' '}
                  {new Date(selected.submittedAt).toLocaleString('es-ES')}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-lg text-xs font-extrabold ${STATUS_META[selected.status].badgeClass}`}
              >
                {STATUS_META[selected.status].label}
              </span>
            </div>

            {/* Indicadores */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#F6F8FA] p-3">
                <span className="text-[10px] font-bold text-[#606A73] uppercase">
                  Completitud declarada
                </span>
                <p className="text-2xl font-extrabold text-[#00A8B5] tabular-nums">
                  {scoring.completenessPercent}%
                </p>
              </div>
              <div className="rounded-xl bg-[#F6F8FA] p-3">
                <span className="text-[10px] font-bold text-[#606A73] uppercase">
                  Nivel verificación SHITBID
                </span>
                <p className="text-2xl font-extrabold text-[#111315] tabular-nums">
                  {scoring.verificationPercent}%
                </p>
              </div>
            </div>

            {/* Datos principales y documentación */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#FAFBFD] border border-black/[0.06] p-3 space-y-1">
                <p className="font-extrabold text-[#111315] mb-1">Datos del vehículo</p>
                <p>Año fab. / 1ª matr.: <strong>{d.manufactureYear || '—'} / {d.firstRegistrationYear || '—'}</strong></p>
                <p>Motor: <strong>{d.engineName || '—'}</strong> (Cód. {d.engineCode || '—'})</p>
                <p>Procedencia: <strong>{d.origin || '—'}</strong> {d.originCountry ? `(${d.originCountry})` : ''}</p>
                <p>Kilometraje: <strong>{d.mileageType === 'desconocido' ? 'Desconocido' : `${d.mileageKm || '—'} km (${d.mileageType || '—'})`}</strong></p>
              </div>

              <div className="rounded-xl bg-[#FAFBFD] border border-black/[0.06] p-3 space-y-1">
                <p className="font-extrabold text-[#111315] mb-1">Documentación y Tráfico</p>
                <p>Ficha técnica: <strong>{d.fichaTecnica || '—'}</strong> ({d.fichaTecnicaPhotos.length} foto)</p>
                <p>Permiso circulación: <strong>{d.permisoCirculacion || '—'}</strong> ({d.permisoCirculacionPhotos.length} foto)</p>
                <p>
                  Tráfico: <strong>{d.trafficStatus || '—'}</strong> · Indicador comprador:{' '}
                  <span
                    className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase ${computeDocumentalStatus(d).badgeClass}`}
                  >
                    {computeDocumentalStatus(d).color}
                  </span>
                </p>
                <p>Seguro: <strong>{d.insuranceStatus || '—'}</strong> · ITV: <strong>{d.itvStatus || '—'}</strong></p>
              </div>
            </div>

            {/* Expediente económico privado (solo administración autorizada) */}
            {(() => {
              const adminAccess = selected.pricingDossier
                ? readPrivatePricingDossier(selected.pricingDossier, { role: 'admin' })
                : null;
              const dossier = adminAccess && adminAccess.allowed ? adminAccess.data : null;
              const orientativeAmount =
                dossier?.orientativePrice ?? resolveDraftOrientativePrice(d);
              const startingAmount =
                dossier?.startingPrice ?? calculateStartingPrice(orientativeAmount);
              const hasReserve =
                dossier !== null
                  ? dossier.hasReservePrice
                  : d.reserveChoice === 'with_reserve' ||
                    (d.reserveChoice !== 'without_reserve' && d.hasReservePrice);
              const reserveAmount =
                dossier !== null
                  ? dossier.reservePrice
                  : parsePositiveEuroAmount(d.reservePrice);
              const finalAmount = dossier?.finalPrice ?? d.finalPrice ?? null;
              const isLocked = Boolean(
                dossier?.isAuctionActive || selected.status === 'approved'
              );

              const handleApplyAdminOrientative = () => {
                const parsed = parsePositiveEuroAmount(adminOrientativeInput);
                if (parsed === null || isLocked) {
                  setAdminOrientativeNotice(
                    'Introduce un importe válido mayor que 0 € antes de activar la subasta.'
                  );
                  return;
                }
                const nextStarting = calculateStartingPrice(parsed);
                if (nextStarting === null) return;

                if (dossier) {
                  const res = attemptUpdatePrivatePricing(dossier, {
                    orientativePrice: parsed,
                    actorRole: 'admin',
                    reserveAboveOrientativeConfirmed:
                      dossier.hasReservePrice &&
                      dossier.reservePrice !== null &&
                      dossier.reservePrice > parsed
                        ? dossier.reserveAboveOrientativeConfirmed
                        : false,
                  });
                  if (!res.ok) {
                    setAdminOrientativeNotice(res.errors[0]?.message ?? 'No se pudo actualizar.');
                    return;
                  }
                  onUpdateSubmission(selected.id, {
                    pricingDossier: res.dossier,
                    draft: {
                      ...d,
                      orientativePrice: res.dossier.orientativePrice,
                      orientativePriceSource: 'shitbid_admin',
                      calculatedStartingPrice: res.dossier.startingPrice,
                    },
                  });
                } else {
                  onUpdateSubmission(selected.id, {
                    draft: {
                      ...d,
                      orientativePrice: parsed,
                      orientativePriceSource: 'shitbid_admin',
                      calculatedStartingPrice: nextStarting,
                    },
                  });
                }
                setAdminOrientativeInput('');
                setAdminOrientativeNotice(
                  `Precio orientativo SHITBID actualizado a ${formatEuroAmount(parsed)} (nuevo precio de salida 20 %: ${formatEuroAmount(nextStarting)}).`
                );
              };

              return (
                <div className="rounded-xl bg-[#111315] text-white p-3.5 text-xs space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-extrabold text-[#00C2D1] flex items-center gap-1.5 uppercase tracking-wide text-[11px]">
                      <Lock className="w-3.5 h-3.5" />
                      Expediente económico (4 conceptos separados · solo administración)
                    </p>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                        isLocked
                          ? 'bg-[#00B5C2]/20 text-[#00C2D1] border border-[#00C2D1]/40'
                          : 'bg-white/10 text-white/80'
                      }`}
                    >
                      {isLocked
                        ? 'Reserva bloqueada · Subasta activa'
                        : 'Editable antes de activación'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    <div className="rounded-lg bg-white/[0.06] p-2.5">
                      <span className="block text-[10px] font-bold text-white/60 uppercase">
                        1. Orientativo SHITBID
                      </span>
                      <span className="text-sm font-extrabold text-white tabular-nums">
                        {formatEuroAmount(orientativeAmount)}
                      </span>
                    </div>

                    <div className="rounded-lg bg-white/[0.06] p-2.5">
                      <span className="block text-[10px] font-bold text-[#00C2D1] uppercase">
                        2. Salida (20 % auto)
                      </span>
                      <span className="text-sm font-black text-[#00C2D1] tabular-nums">
                        {startingAmount !== null
                          ? formatEuroAmount(startingAmount)
                          : '—'}
                      </span>
                    </div>

                    <div className="rounded-lg bg-white/[0.06] p-2.5">
                      <span className="block text-[10px] font-bold text-white/60 uppercase">
                        3. Reserva privada
                      </span>
                      <span className="text-sm font-extrabold text-white tabular-nums">
                        {hasReserve
                          ? reserveAmount !== null
                            ? formatEuroAmount(reserveAmount)
                            : 'Sin importe válido'
                          : 'Sin reserva'}
                      </span>
                    </div>

                    <div className="rounded-lg bg-white/[0.06] p-2.5">
                      <span className="block text-[10px] font-bold text-white/60 uppercase">
                        4. Precio final
                      </span>
                      <span className="text-sm font-extrabold text-white tabular-nums">
                        {finalAmount !== null
                          ? formatEuroAmount(finalAmount)
                          : 'Pendiente cierre'}
                      </span>
                    </div>
                  </div>

                  {!isLocked && (
                    <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={adminOrientativeInput}
                        onChange={(e) =>
                          setAdminOrientativeInput(sanitizeEuroInput(e.target.value))
                        }
                        placeholder={`Ajustar orientativo SHITBID (actual ${formatEuroAmount(orientativeAmount)})`}
                        className="flex-1 min-w-[200px] h-8 px-2.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/45 focus:outline-none focus:border-[#00C2D1]"
                      />
                      <button
                        type="button"
                        onClick={handleApplyAdminOrientative}
                        className="h-8 px-3 rounded-lg bg-[#00B5C2] hover:bg-[#00A4B0] text-[#0B0C0E] font-extrabold text-[11px] cursor-pointer whitespace-nowrap"
                      >
                        Fijar orientativo SHITBID
                      </button>
                    </div>
                  )}

                  {adminOrientativeNotice && (
                    <p className="text-[11px] text-[#67E8F9] font-semibold">
                      {adminOrientativeNotice}
                    </p>
                  )}

                  {hasReserve &&
                    reserveAmount !== null &&
                    reserveAmount > orientativeAmount && (
                      <p className="text-[11px] text-[#FDBA74] font-semibold">
                        Reserva superior al precio orientativo SHITBID · Confirmación expresa del vendedor:{' '}
                        <strong className="text-white">
                          {dossier?.reserveAboveOrientativeConfirmed ||
                          d.reserveAboveOrientativeConfirmed
                            ? 'Confirmada'
                            : 'Pendiente'}
                        </strong>
                      </p>
                    )}

                  {!hasReserve && (
                    <p className="text-[11px] text-white/75">
                      Aceptación de subasta sin reserva:{' '}
                      <strong className="text-white">
                        {dossier?.noReserveAccepted || d.noReserveAccepted
                          ? 'Confirmada por el vendedor'
                          : 'Pendiente'}
                      </strong>
                      {(dossier?.noReserveAcceptedAt || d.noReserveAcceptedAt) &&
                        ` (${new Date(
                          dossier?.noReserveAcceptedAt ?? d.noReserveAcceptedAt ?? ''
                        ).toLocaleString('es-ES')})`}
                    </p>
                  )}
                </div>
              );
            })()}

            {/* Averías y defectos declarados */}
            <div className="rounded-xl bg-[#FEF2F2]/65 border border-[#EF4444]/20 p-3 text-xs space-y-1">
              <p className="font-extrabold text-[#7F1D1D] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                Averías y defectos declarados por el vendedor
              </p>
              {d.category === 'project' ? (
                <p className="text-[#451A03]">
                  Proyecto completo: {d.projectState.isComplete || '—'} · Desmontado: {d.projectState.isDisassembled || '—'} · Arranca: {d.projectState.starts || '—'} · Pendiente: {d.projectState.pendingWorks || 'No detallado'}
                </p>
              ) : (
                <>
                  <p className="text-[#7F1D1D]">
                    Averías: <strong>{d.hasCurrentFaults || '—'}</strong>{' '}
                    {d.faultAreas.length > 0 ? `(${d.faultAreas.join(', ')})` : ''}
                  </p>
                  {d.faultSymptoms && <p className="text-[#4B535C]">{d.faultSymptoms}</p>}
                  <p className="text-[#7F1D1D]">
                    Testigos encendidos: <strong>{d.hasWarningLights || '—'}</strong> {d.warningLightsDetail}
                  </p>
                </>
              )}
            </div>

            {/* Campos marcados como Desconocido */}
            <div className="rounded-xl bg-[#F6F8FA] p-3 text-xs space-y-1.5">
              <p className="font-extrabold text-[#111315] flex items-center gap-1.5">
                <FileWarning className="w-4 h-4 text-[#009AA6]" />
                Campos marcados como «Desconocido» ({scoring.unknownFields.length})
              </p>
              {scoring.unknownFields.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {scoring.unknownFields.map((uf, idx) => (
                    <span
                      key={`${uf.label}-${idx}`}
                      className="px-2 py-0.5 rounded-md bg-white border border-black/10 text-[11px] font-semibold text-[#4B535C]"
                    >
                      {uf.label}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[#606A73]">Ningún campo marcado como desconocido.</p>
              )}
            </div>

            {/* Declaración de veracidad registrada */}
            <div className="rounded-xl bg-[#ECFDF5] border border-[#10B981]/30 p-3 text-xs text-[#065F46] space-y-0.5">
              <p className="font-extrabold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Declaración de veracidad registrada (simulada)
              </p>
              <p>
                Aceptada por {selected.veracityRecord.userEmail} el{' '}
                {new Date(selected.veracityRecord.acceptedAt).toLocaleString('es-ES')} · Versión{' '}
                {selected.veracityRecord.textVersion}
              </p>
            </div>
          </div>
        </div>

        {/* Columna derecha: Controles de revisión simulados */}
        <div className="space-y-4">
          <div className="bg-white rounded-[20px] p-4 shadow-[0_2px_12px_rgba(15,23,42,0.06)] border border-black/[0.05] space-y-3.5">
            <h3 className="text-sm font-extrabold text-[#111315] flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-[#009AA6]" />
              Estado del expediente
            </h3>

            <div className="grid grid-cols-1 gap-1.5">
              {(Object.keys(STATUS_META) as AdminReviewStatus[]).map((st) => {
                const active = selected.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateSubmission(selected.id, { status: st })}
                    className={`h-9 px-3 rounded-xl text-xs font-extrabold text-left transition-all cursor-pointer border ${
                      active
                        ? 'bg-[#111315] text-white border-[#111315]'
                        : 'bg-[#F6F8FA] text-[#3A434D] border-black/[0.07] hover:bg-[#EDF1F4]'
                    }`}
                  >
                    {STATUS_META[st].label}
                  </button>
                );
              })}
            </div>

            {/* Comprobaciones simuladas de verificación */}
            <div className="pt-3 border-t border-black/[0.06] space-y-2">
              <p className="text-xs font-extrabold text-[#111315] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#009AA6]" />
                Comprobaciones (simulan nivel de verificación)
              </p>
              {selected.verifiedChecks.map((chk) => (
                <label
                  key={chk.id}
                  className="flex items-start gap-2 text-xs text-[#3A434D] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={chk.checked}
                    onChange={() => toggleCheck(chk.id)}
                    className="mt-0.5 accent-[#00B5C2]"
                  />
                  <span>
                    <strong className="text-[#111315]">{chk.label}</strong>
                    <span className="block text-[10px] text-[#606A73]">
                      Tipo:{' '}
                      {chk.source === 'declarado'
                        ? 'Dato declarado por vendedor'
                        : chk.source === 'observado_documento'
                        ? 'Dato observado en documento'
                        : 'Dato comprobado por SHITBID'}
                    </span>
                  </span>
                </label>
              ))}
            </div>

            {/* Observaciones internas */}
            <div className="pt-3 border-t border-black/[0.06] space-y-2">
              <label className="block text-xs font-extrabold text-[#111315]">
                Observaciones administrativas
              </label>
              <textarea
                rows={2}
                value={selected.adminNotes}
                onChange={(e) =>
                  onUpdateSubmission(selected.id, { adminNotes: e.target.value })
                }
                placeholder="Notas internas de revisión..."
                className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs"
              />
            </div>

            {/* Solicitud de corrección al vendedor */}
            <div className="pt-3 border-t border-black/[0.06] space-y-2">
              <label className="block text-xs font-extrabold text-[#9A3412]">
                Simular solicitud de corrección al vendedor
              </label>
              <textarea
                rows={2}
                value={correctionInput}
                onChange={(e) => setCorrectionInput(e.target.value)}
                placeholder="Ej. Sube la foto de portada sin matrícula visible y especifica el estado de la ITV..."
                className="w-full p-2.5 rounded-xl bg-[#FFF7ED] border border-[#F59E0B]/40 text-xs"
              />
              <button
                type="button"
                onClick={handleRequestCorrection}
                className="w-full h-10 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-extrabold text-xs cursor-pointer transition-colors"
              >
                Solicitar correcciones
              </button>

              {selected.status === 'needs_corrections' && (
                <div className="rounded-xl bg-[#FFEDD5] p-3 space-y-2">
                  <p className="text-[11px] font-bold text-[#7C2D12]">
                    Motivo enviado al vendedor: {selected.correctionReason}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenSellerCorrection(selected)}
                    className="w-full h-9 rounded-lg bg-[#111315] hover:bg-[#23272B] text-white font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#00C2D1]" />
                    Abrir como vendedor y corregir ficha
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
