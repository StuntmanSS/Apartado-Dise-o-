import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  FileCheck2,
  Lock,
  PlayCircle,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { DemoUser, PublishDraft, UploadedPhoto } from '../../types';
import {
  computeDocumentalStatus,
  ScoringResult,
} from '../../utils/publishScoring';
import {
  calculateStartingPrice,
  formatEuroAmount,
  parsePositiveEuroAmount,
  resolveDraftOrientativePrice,
  validateAuctionPricing,
} from '../../utils/auctionPricing';
import { formatItvStatus } from '../../utils/listingFormatters';
import {
  VERACITY_STATEMENT_PARAGRAPHS,
  VERACITY_TEXT_VERSION,
} from '../../data/catalogData';
import { FieldLabel } from '../../components/publish/FormControls';
import { PricingReserveBlock } from '../../components/publish/PricingReserveBlock';

interface FinalReviewStepProps {
  draft: PublishDraft;
  user: DemoUser;
  scoring: ScoringResult;
  onUpdate: (patch: Partial<PublishDraft>) => void;
  onJumpToStep: (step: number) => void;
  onSubmit: () => void;
}

export const FinalReviewStep: React.FC<FinalReviewStepProps> = ({
  draft,
  user,
  scoring,
  onUpdate,
  onJumpToStep,
  onSubmit,
}) => {
  const isProject = draft.category === 'project';
  const documentalIndicator = computeDocumentalStatus(draft);
  const categoryLabel =
    draft.category === 'used'
      ? 'Usado / Seminuevo'
      : draft.category === 'classic'
      ? 'Clásico'
      : 'Proyecto';

  const allPhotos: { label: string; photo: UploadedPhoto }[] = [];
  if (isProject) {
    draft.projectPhotos.forEach((p, idx) =>
      allPhotos.push({ label: p.tag || `Foto ${idx + 1}`, photo: p })
    );
  } else {
    Object.entries(draft.exteriorPhotos).forEach(([k, ph]) => {
      if (ph) allPhotos.push({ label: `Exterior · ${k}`, photo: ph });
    });
    Object.entries(draft.wheels).forEach(([k, w]) => {
      if (w.photo) allPhotos.push({ label: `Rueda · ${k}`, photo: w.photo });
    });
    Object.entries(draft.interiorPhotos).forEach(([k, ph]) => {
      if (ph) allPhotos.push({ label: `Interior · ${k}`, photo: ph });
    });
    Object.entries(draft.enginePhotos).forEach(([k, ph]) => {
      if (ph) allPhotos.push({ label: `Motor · ${k}`, photo: ph });
    });
  }

  const coverPhoto = isProject
    ? draft.projectPhotos[0] ?? null
    : draft.exteriorPhotos.three_quarter_front ?? allPhotos[0]?.photo ?? null;

  const vehicleTitle =
    [draft.make, draft.model, draft.version].filter(Boolean).join(' ') ||
    'Vehículo sin título todavía';

  const orientativePrice = resolveDraftOrientativePrice(draft);
  const computedStartingPrice = calculateStartingPrice(orientativePrice);
  const parsedReserve = parsePositiveEuroAmount(draft.reservePrice);
  const pricingValidation = validateAuctionPricing({
    orientativePrice,
    reserveChoice: draft.reserveChoice,
    hasReservePrice: draft.hasReservePrice,
    reservePrice: draft.reservePrice,
    reserveAboveOrientativeConfirmed: draft.reserveAboveOrientativeConfirmed,
    noReserveAccepted: draft.noReserveAccepted,
  });

  return (
    <div className="space-y-4">
      {/* En Proyecto, Paso 4: 1. Datos económicos -> 2. Descripción -> 3. Revisión */}
      {isProject && (
        <PricingReserveBlock
          draft={draft}
          onUpdate={onUpdate}
          highlightReserveRequired={!pricingValidation.valid && draft.veracityAccepted}
        />
      )}

      {isProject && (
        <div className="bg-white rounded-[18px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.06)] border border-black/[0.05] space-y-3.5">
          <div>
            <span className="inline-block text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#009AA6]">
              Descripción del vehículo
            </span>
            <h3 className="text-sm font-extrabold text-[#111315] mt-0.5">
              Descripción completa del proyecto
            </h3>
          </div>
          <div>
            <FieldLabel
              label="Descripción general, estado actual, trabajos pendientes y circunstancias importantes"
              required
            />
            <textarea
              rows={4}
              value={draft.descriptionGeneral}
              onChange={(e) => onUpdate({ descriptionGeneral: e.target.value })}
              placeholder="Explica el proyecto con claridad: base del coche, trabajos ya hechos, qué falta, documentación y recogida..."
              className="w-full p-3 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-sm font-medium text-[#111315] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
            />
          </div>

          {/* Apartado destacado: DEFECTOS CONOCIDOS */}
          <div className="rounded-2xl bg-[#FFF3E8] border-2 border-[#FF6B00]/80 p-3.5 space-y-2 shadow-[0_4px_14px_rgba(255,107,0,0.12)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-[#FF6B00] text-white flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" strokeWidth={2.5} />
                </span>
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wide text-[#9A3412] leading-tight">
                    Defectos conocidos
                  </label>
                  <p className="text-[11px] font-semibold text-[#7C2D12] leading-snug">
                    Transparencia SHITBID: detalla fallos, óxido, piezas dañadas o faltantes.
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-white border border-[#FF6B00]/40 text-[10px] font-extrabold uppercase tracking-wide text-[#C2410C]">
                Muy visible para pujadores
              </span>
            </div>
            <textarea
              rows={3}
              value={draft.descriptionKnownDefects}
              onChange={(e) => onUpdate({ descriptionKnownDefects: e.target.value })}
              placeholder="Detalla desperfectos estructurales, mecánicos, corrosión o piezas ausentes..."
              className="w-full p-3 rounded-xl bg-white border-2 border-[#FF6B00]/40 text-xs font-medium text-[#111315] focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-[#FF6B00]/20"
            />
          </div>

          <div>
            <FieldLabel label="Circunstancias importantes para el comprador (transporte, grúa, entrega de piezas...)" />
            <textarea
              rows={2}
              value={draft.descriptionBuyerCircumstances}
              onChange={(e) =>
                onUpdate({ descriptionBuyerCircumstances: e.target.value })
              }
              placeholder="Ej. Requiere remolque o grúa; se entregan 4 cajas con piezas desmontadas..."
              className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/[0.09] text-xs font-medium"
            />
          </div>
        </div>
      )}

      {/* 1. Indicadores independientes: Completitud vs Nivel de Verificación */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-white rounded-[18px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.06)] border border-black/[0.05]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#111315] uppercase tracking-tight">
              Completitud de información
            </span>
            <span className="text-xl font-extrabold text-[#00A8B5] tabular-nums">
              {scoring.completenessPercent}%
            </span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-[#E8EDF1] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#00B5C2]"
              style={{ width: `${scoring.completenessPercent}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-[#5B636B] leading-snug">
            Mide cuánto has rellenado y el detalle aportado ({scoring.answeredCount}/{scoring.totalApplicable} campos aplicables; {scoring.unknownCount} como «Desconocido»). Declarar averías no penaliza.
          </p>
        </div>

        <div className="bg-white rounded-[18px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.06)] border border-black/[0.05]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#111315] uppercase tracking-tight">
              Nivel de verificación (simulado)
            </span>
            <span className="text-xl font-extrabold text-[#111315] tabular-nums">
              {scoring.verificationPercent}%
            </span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-[#E8EDF1] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#111315]"
              style={{ width: `${scoring.verificationPercent}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-[#5B636B] leading-snug">
            Independiente de la completitud. Declarados: {scoring.verificationBreakdown.declaredCount} · Observados en documentos adjuntos: {scoring.verificationBreakdown.observedInDocsCount} · Comprobados por SHITBID: {scoring.verificationBreakdown.verifiedByShitbidCount}. <strong>No certifica el estado del vehículo.</strong>
          </p>
        </div>
      </div>

      {/* 2. Alerta de campos obligatorios pendientes */}
      {scoring.missingFields.length > 0 ? (
        <div className="rounded-[18px] bg-[#FEF2F2] border border-[#EF4444]/40 p-4 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-extrabold text-[#7F1D1D]">
                Faltan {scoring.missingFields.length} campos aplicables por responder
              </h3>
              <p className="text-xs text-[#991B1B] mt-0.5">
                Recuerda que «Desconocido» es una respuesta válida, pero no puedes enviar a revisión con preguntas aplicables sin contestar.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
            {scoring.missingFields.slice(0, 10).map((mf, i) => (
              <button
                key={`${mf.step}-${mf.label}-${i}`}
                type="button"
                onClick={() => onJumpToStep(mf.step)}
                className="px-3 py-2 rounded-xl bg-white hover:bg-[#FEE2E2]/60 border border-[#EF4444]/25 flex items-center justify-between gap-2 text-left text-xs cursor-pointer"
              >
                <span className="font-bold text-[#7F1D1D] truncate">
                  Paso {mf.step} · {mf.label}
                </span>
                <span className="text-[11px] font-extrabold text-[#B91C1C] shrink-0">
                  Ir →
                </span>
              </button>
            ))}
          </div>
          {scoring.missingFields.length > 10 && (
            <p className="text-[11px] font-bold text-[#991B1B]">
              + {scoring.missingFields.length - 10} campos adicionales pendientes en los pasos indicados.
            </p>
          )}
        </div>
      ) : (
        <div className="rounded-[18px] bg-[#ECFDF5] border border-[#10B981]/40 p-3.5 flex items-center gap-2.5 text-xs font-bold text-[#065F46]">
          <CheckCircle2 className="w-5 h-5 text-[#059669] shrink-0" />
          Todos los campos aplicables obligatorios están respondidos. Revisa tu anuncio y acepta la declaración de veracidad para enviarlo.
        </div>
      )}

      {/* 3. Vista previa completa del anuncio */}
      <div className="bg-white rounded-[20px] p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.06)] border border-black/[0.05] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-[#111315]">
            Vista previa del anuncio
          </h3>
          <span className="text-xs font-extrabold text-[#009AA6]">
            {categoryLabel}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
          <div className="sm:col-span-2">
            {coverPhoto ? (
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#111315]">
                <img
                  src={coverPhoto.dataUrl}
                  alt="Portada del anuncio"
                  className="w-full h-full object-cover"
                />
                <span
                  role="img"
                  aria-label={`${documentalIndicator.shortLabel}. ${documentalIndicator.description}`}
                  title={`${documentalIndicator.shortLabel}: ${documentalIndicator.description}`}
                  className={`absolute top-2.5 left-2.5 w-3.5 h-3.5 rounded-full ${documentalIndicator.dotClass} ring-2 ring-white shadow-[0_2px_6px_rgba(0,0,0,0.45)]`}
                />
                {coverPhoto.maskPlate && (
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-[#0B0C0E]/90 border border-[#00C2D1] px-2 py-0.5 rounded-[4px]">
                    <span className="font-logo italic font-black text-[9px] text-white">
                      SHIT<span className="text-[#00C2D1]">BID</span> AUTOSUBASTAS
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="aspect-[4/3] rounded-2xl bg-[#EEF2F5] flex items-center justify-center text-xs font-bold text-[#606A73] text-center p-4">
                Sin foto de portada todavía
              </div>
            )}
          </div>

          <div className="sm:col-span-3 space-y-2 text-xs">
            <h4 className="text-lg font-extrabold text-[#111315] leading-snug">
              {vehicleTitle}
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-[#F6F8FA] p-2.5">
                <span className="block text-[10px] font-bold text-[#606A73] uppercase">
                  Fabricación / 1ª Matr.
                </span>
                <span className="font-extrabold text-[#111315]">
                  {draft.manufactureYear || '—'} / {draft.firstRegistrationYear || '—'}
                </span>
              </div>
              <div className="rounded-xl bg-[#F6F8FA] p-2.5">
                <span className="block text-[10px] font-bold text-[#606A73] uppercase">
                  Motorización
                </span>
                <span className="font-extrabold text-[#111315]">
                  {draft.engineName || '—'}
                </span>
              </div>
              <div className="rounded-xl bg-[#F6F8FA] p-2.5 col-span-2 sm:col-span-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="block text-[10px] font-bold text-[#606A73] uppercase">
                    Situación legal del vehículo
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-extrabold ${documentalIndicator.badgeClass}`}
                  >
                    <span className={`w-2 h-2 rounded-full ${documentalIndicator.dotClass}`} />
                    {documentalIndicator.color.toUpperCase()}
                  </span>
                </div>
                <div className="mt-1.5 space-y-0.5 text-[10.5px]">
                  {documentalIndicator.facts.map((fact) => (
                    <div
                      key={fact.id}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="text-[#5B636B]">{fact.label}</span>
                      <span
                        className={`font-extrabold ${
                          fact.status === 'ok'
                            ? 'text-[#15803D]'
                            : fact.status === 'warn'
                            ? 'text-[#C2410C]'
                            : 'text-[#B91C1C]'
                        }`}
                      >
                        {fact.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl bg-[#F6F8FA] p-2.5">
                <span className="block text-[10px] font-bold text-[#606A73] uppercase">
                  {isProject ? '¿Arranca / se mueve?' : 'Kilometraje / ITV'}
                </span>
                <span className="font-extrabold text-[#111315]">
                  {isProject
                    ? `${draft.projectState.starts || '—'} / ${draft.projectState.movesByItself || '—'}`
                    : `${draft.mileageType === 'desconocido' ? 'Desconocido' : `${draft.mileageKm || '—'} km`} · ITV: ${formatItvStatus(draft.itvStatus, draft.itvExpiryDate).label}`}
                </span>
                {draft.category === 'used' && draft.environmentalLabel && (
                  <span className="block text-[11px] font-bold text-[#007B85] mt-0.5">
                    Etiqueta DGT:{' '}
                    {
                      ({
                        cero: '0 Emisiones',
                        eco: 'ECO',
                        c: 'C (Verde)',
                        b: 'B (Amarilla)',
                        sin_etiqueta: 'Sin etiqueta',
                        desconocido: 'Desconocido',
                      } as Record<string, string>)[draft.environmentalLabel] ??
                        draft.environmentalLabel
                    }
                  </span>
                )}
              </div>

              {/* Resumen económico antes del envío a revisión */}
              <div className="rounded-xl bg-[#F4FBFD] border border-[#00B5C2]/30 p-3 col-span-2 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#00B5C2]/20">
                  <div>
                    <span className="block text-[10px] font-extrabold text-[#007B85] uppercase tracking-wide">
                      Precio de salida automático (20 % · público)
                    </span>
                    <span className="text-base font-black text-[#009AA6] tabular-nums">
                      {computedStartingPrice !== null
                        ? formatEuroAmount(computedStartingPrice)
                        : '—'}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#111315] text-[#00C2D1] text-[10px] font-extrabold">
                    <Lock className="w-3 h-3" />
                    Automático · No editable
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="block text-[10px] font-bold text-[#5B636B] uppercase">
                      Precio orientativo SHITBID
                    </span>
                    <span className="font-extrabold text-[#111315] tabular-nums">
                      {formatEuroAmount(orientativePrice)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#5B636B] uppercase">
                      <Lock className="w-3 h-3 text-[#007B85]" />
                      Reserva privada (confidencial)
                    </span>
                    <span className="block font-extrabold text-[#111315] tabular-nums">
                      {draft.reserveChoice === 'with_reserve' ||
                      (draft.reserveChoice !== 'without_reserve' && draft.hasReservePrice)
                        ? parsedReserve !== null &&
                          computedStartingPrice !== null &&
                          parsedReserve >= computedStartingPrice
                          ? parsedReserve > orientativePrice &&
                            !draft.reserveAboveOrientativeConfirmed
                            ? `Reserva ${formatEuroAmount(parsedReserve)} (falta confirmación)`
                            : `Reserva privada · ${formatEuroAmount(parsedReserve)}`
                          : 'Reserva pendiente de importe válido'
                        : draft.reserveChoice === 'without_reserve'
                          ? draft.noReserveAccepted
                            ? 'Sin reserva (aviso aceptado)'
                            : 'Sin reserva (falta aceptar aviso)'
                          : 'Sin decidir'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Enlaces rápidos para volver a editar cada sección */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-black/[0.05]">
          <button
            type="button"
            onClick={() => onJumpToStep(1)}
            className="px-3 h-8 rounded-lg bg-[#F2F5F8] hover:bg-[#E5EBEF] text-xs font-bold text-[#111315] inline-flex items-center gap-1 cursor-pointer"
          >
            <Edit3 className="w-3 h-3 text-[#009AA6]" />
            Editar Datos y Docs
          </button>
          <button
            type="button"
            onClick={() => onJumpToStep(2)}
            className="px-3 h-8 rounded-lg bg-[#F2F5F8] hover:bg-[#E5EBEF] text-xs font-bold text-[#111315] inline-flex items-center gap-1 cursor-pointer"
          >
            <Edit3 className="w-3 h-3 text-[#009AA6]" />
            {isProject ? 'Editar Fotos y vídeo' : 'Editar Exterior y ruedas'}
          </button>
          <button
            type="button"
            onClick={() => onJumpToStep(3)}
            className="px-3 h-8 rounded-lg bg-[#F2F5F8] hover:bg-[#E5EBEF] text-xs font-bold text-[#111315] inline-flex items-center gap-1 cursor-pointer"
          >
            <Edit3 className="w-3 h-3 text-[#009AA6]" />
            {isProject ? 'Editar Estado proyecto' : 'Editar Interior'}
          </button>
          {!isProject && (
            <>
              <button
                type="button"
                onClick={() => onJumpToStep(4)}
                className="px-3 h-8 rounded-lg bg-[#F2F5F8] hover:bg-[#E5EBEF] text-xs font-bold text-[#111315] inline-flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3 h-3 text-[#009AA6]" />
                Editar Motor y vídeo
              </button>
              <button
                type="button"
                onClick={() => onJumpToStep(5)}
                className="px-3 h-8 rounded-lg bg-[#F2F5F8] hover:bg-[#E5EBEF] text-xs font-bold text-[#111315] inline-flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3 h-3 text-[#009AA6]" />
                Editar Precio y desc.
              </button>
            </>
          )}
        </div>

        {/* Resumen de averías, daños, vídeo y descripción */}
        <div className="space-y-2.5 text-xs text-[#3A434D] pt-2 border-t border-black/[0.05]">
          {!isProject ? (
            <>
              <p>
                <strong className="text-[#111315]">Averías declaradas:</strong>{' '}
                {draft.hasCurrentFaults === 'si'
                  ? `${draft.faultAreas.join(', ') || 'Indicadas'} ${draft.faultSymptoms ? `— ${draft.faultSymptoms}` : ''}`
                  : draft.hasCurrentFaults || 'Pendiente'}
              </p>
              <p>
                <strong className="text-[#111315]">Daños exteriores:</strong>{' '}
                {draft.exteriorDamageTypes.length > 0
                  ? draft.exteriorDamageTypes.join(', ')
                  : 'No detallados'}
              </p>
            </>
          ) : (
            <p>
              <strong className="text-[#111315]">Estado del proyecto:</strong> Completo:{' '}
              {draft.projectState.isComplete || '—'} · Desmontado:{' '}
              {draft.projectState.isDisassembled || '—'} · Restauración:{' '}
              {draft.projectState.inRestoration || '—'}
            </p>
          )}

          {draft.youtubeUrl.trim() && (
            <p className="inline-flex items-center gap-1.5 text-[#009AA6] font-bold">
              <PlayCircle className="w-4 h-4" />
              Vídeo adjunto: {draft.youtubeUrl.trim()}
            </p>
          )}

          <div className="rounded-xl bg-[#F6F8FA] p-3">
            <span className="block text-[10px] font-bold text-[#606A73] uppercase mb-1">
              Descripción declarada por el vendedor
            </span>
            <p className="whitespace-pre-line text-xs text-[#111315] leading-relaxed">
              {draft.descriptionGeneral || 'Sin descripción todavía.'}
            </p>
          </div>

          {allPhotos.length > 0 && (
            <div>
              <span className="block text-[10px] font-bold text-[#606A73] uppercase mb-1.5">
                Galería adjunta ({allPhotos.length} fotos)
              </span>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {allPhotos.map((item, idx) => (
                  <img
                    key={`${item.photo.id}-${idx}`}
                    src={item.photo.dataUrl}
                    alt={item.label}
                    className="w-20 h-16 rounded-lg object-cover shrink-0 border border-black/10"
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4. Declaración obligatoria de veracidad y responsabilidad del vendedor */}
      <div className="bg-white rounded-[20px] p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.06)] border-2 border-[#111315]/15 space-y-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#111315] text-[#00C2D1] flex items-center justify-center shrink-0">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[#111315]">
              Declaración de veracidad y responsabilidad del vendedor
            </h3>
            <p className="text-[11px] text-[#606A73]">
              Obligatoria antes del envío · Versión {VERACITY_TEXT_VERSION} · La aceptación no significa que SHITBID haya verificado los datos.
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-[#F6F8FA] p-3.5 space-y-2.5 text-xs text-[#242B33] leading-relaxed max-h-60 overflow-y-auto border border-black/[0.06]">
          {VERACITY_STATEMENT_PARAGRAPHS.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        <label className="flex items-start gap-3 p-3 rounded-xl bg-[#D8F5F7]/50 border border-[#00B5C2]/40 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={draft.veracityAccepted}
            onChange={(e) =>
              onUpdate({
                veracityAccepted: e.target.checked,
                veracityAcceptedAt: e.target.checked
                  ? new Date().toISOString()
                  : null,
              })
            }
            className="w-5 h-5 mt-0.5 rounded accent-[#00B5C2] cursor-pointer shrink-0"
          />
          <span className="text-xs sm:text-[13px] font-extrabold text-[#111315] leading-snug">
            He leído y acepto expresamente la declaración de veracidad y responsabilidad del vendedor.
          </span>
        </label>

        {/* Registro simulado de aceptación */}
        <div className="rounded-xl bg-[#F4F6F8] px-3 py-2 text-[11px] text-[#5B636B] flex flex-wrap gap-x-4 gap-y-1">
          <span>
            <strong>Usuario:</strong> {user.email}
          </span>
          <span>
            <strong>ID publicación:</strong> {draft.id}
          </span>
          <span>
            <strong>Versión texto:</strong> {VERACITY_TEXT_VERSION}
          </span>
          <span>
            <strong>Fecha/hora:</strong>{' '}
            {draft.veracityAcceptedAt
              ? new Date(draft.veracityAcceptedAt).toLocaleString('es-ES')
              : 'Pendiente de aceptar'}
          </span>
        </div>

        <button
          type="button"
          disabled={!scoring.canSubmit}
          onClick={onSubmit}
          className={`w-full h-[52px] rounded-2xl font-extrabold text-sm sm:text-base tracking-wide inline-flex items-center justify-center gap-2 transition-all ${
            scoring.canSubmit
              ? 'bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.99] text-white shadow-[0_6px_18px_rgba(0,181,194,0.34)] cursor-pointer'
              : 'bg-[#D5DDE3] text-[#7A848E] cursor-not-allowed'
          }`}
        >
          <Send className="w-4 h-4" strokeWidth={2.5} />
          ENVIAR A REVISIÓN
        </button>

        {!scoring.canSubmit && (
          <p className="text-[11px] text-center font-semibold text-[#7A848E]">
            {scoring.missingFields.length > 0
              ? 'Completa los campos obligatorios pendientes y marca la casilla de veracidad para poder enviar.'
              : 'Marca la casilla de declaración de veracidad para habilitar el envío a revisión.'}
          </p>
        )}

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#606A73]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#009AA6]" />
          Al enviar, el anuncio queda en estado «Pendiente de revisión por SHITBID» y no se publica automáticamente.
        </div>
      </div>
    </div>
  );
};
