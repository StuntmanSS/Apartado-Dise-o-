import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Info,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PublishDraft } from '../../types';
import {
  calculateStartingPrice,
  formatEuroAmount,
  HIGH_RESERVE_WARNING_MESSAGE,
  parsePositiveEuroAmount,
  resolveDraftOrientativePrice,
  sanitizeEuroInput,
  validateAuctionPricing,
} from '../../utils/auctionPricing';
import { FieldLabel } from './FormControls';

interface PricingReserveBlockProps {
  draft: PublishDraft;
  onUpdate: (patch: Partial<PublishDraft>) => void;
  highlightReserveRequired?: boolean;
}

export function sanitizeMoneyInput(raw: string): string {
  return sanitizeEuroInput(raw);
}

export function resolveReserveChoice(
  draft: Pick<PublishDraft, 'reserveChoice' | 'hasReservePrice'>
): '' | 'with_reserve' | 'without_reserve' {
  if (
    draft.reserveChoice === 'with_reserve' ||
    (draft.reserveChoice !== 'without_reserve' && draft.hasReservePrice)
  ) {
    return 'with_reserve';
  }
  if (draft.reserveChoice === 'without_reserve') {
    return 'without_reserve';
  }
  return '';
}

export function isPricingConfigurationValid(draft: PublishDraft): boolean {
  const orientativePrice = resolveDraftOrientativePrice(draft);
  return validateAuctionPricing({
    orientativePrice,
    reserveChoice: draft.reserveChoice,
    hasReservePrice: draft.hasReservePrice,
    reservePrice: draft.reservePrice,
    reserveAboveOrientativeConfirmed: draft.reserveAboveOrientativeConfirmed,
    noReserveAccepted: draft.noReserveAccepted,
  }).valid;
}

export function isReserveDecisionComplete(draft: PublishDraft): boolean {
  return isPricingConfigurationValid(draft);
}

/** Ilustración desenfadada de billetes verdes y monedas doradas para el bloque económico */
const CashAndCoinsIllustration: React.FC<{ className?: string }> = ({
  className = 'w-12 h-12',
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    <g transform="rotate(-11 30 28)">
      <rect
        x="7"
        y="14"
        width="40"
        height="23"
        rx="4.5"
        fill="#16A34A"
        stroke="#0B0C0E"
        strokeWidth="2.2"
      />
      <rect
        x="11"
        y="17.5"
        width="32"
        height="16"
        rx="2.5"
        fill="#4ADE80"
        fillOpacity="0.45"
      />
    </g>

    <g transform="rotate(-3 32 32)">
      <rect
        x="8"
        y="21"
        width="42"
        height="24"
        rx="4.5"
        fill="#22C55E"
        stroke="#0B0C0E"
        strokeWidth="2.3"
      />
      <rect
        x="12"
        y="24.5"
        width="34"
        height="17"
        rx="2.5"
        fill="#86EFAC"
        stroke="#15803D"
        strokeWidth="1.2"
      />
      <circle
        cx="29"
        cy="33"
        r="6.2"
        fill="#DCFCE7"
        stroke="#15803D"
        strokeWidth="1.4"
      />
      <text
        x="29"
        y="36.3"
        textAnchor="middle"
        fill="#14532D"
        fontSize="10"
        fontWeight="900"
        fontFamily="system-ui, sans-serif"
      >
        €
      </text>
      <circle cx="15.5" cy="28" r="1.4" fill="#15803D" />
      <circle cx="42.5" cy="38" r="1.4" fill="#15803D" />
    </g>

    <g>
      <ellipse
        cx="46.5"
        cy="50.5"
        rx="10"
        ry="4.2"
        fill="#D97706"
        stroke="#0B0C0E"
        strokeWidth="2.1"
      />
      <ellipse
        cx="46.5"
        cy="46.2"
        rx="10"
        ry="4.2"
        fill="#F59E0B"
        stroke="#0B0C0E"
        strokeWidth="2.1"
      />
      <ellipse
        cx="46.5"
        cy="41.8"
        rx="10"
        ry="4.2"
        fill="#FACC15"
        stroke="#0B0C0E"
        strokeWidth="2.1"
      />
      <ellipse
        cx="46.5"
        cy="41.8"
        rx="6.2"
        ry="2.2"
        fill="#FEF08A"
      />
      <circle
        cx="33"
        cy="48.5"
        r="6.8"
        fill="#FACC15"
        stroke="#0B0C0E"
        strokeWidth="2.1"
      />
      <circle
        cx="33"
        cy="48.5"
        r="4.3"
        fill="#FDE047"
        stroke="#CA8A04"
        strokeWidth="1"
      />
      <text
        x="33"
        y="51.2"
        textAnchor="middle"
        fill="#92400E"
        fontSize="8.2"
        fontWeight="900"
        fontFamily="system-ui, sans-serif"
      >
        €
      </text>
    </g>

    <path
      d="M54 11L55.3 14.2L58.5 15.5L55.3 16.8L54 20L52.7 16.8L49.5 15.5L52.7 14.2L54 11Z"
      fill="#00B5C2"
    />
    <circle cx="10.5" cy="50.5" r="2.2" fill="#FACC15" stroke="#0B0C0E" strokeWidth="1.2" />
  </svg>
);

/** Mini moneda dorada para acompañar el importe de reserva */
const MiniGoldCoin: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 20 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    <circle cx="10" cy="10" r="8.5" fill="#FACC15" stroke="#0B0C0E" strokeWidth="1.6" />
    <circle cx="10" cy="10" r="5.6" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" />
    <text
      x="10"
      y="13"
      textAnchor="middle"
      fill="#92400E"
      fontSize="9"
      fontWeight="900"
      fontFamily="system-ui, sans-serif"
    >
      €
    </text>
  </svg>
);

export const PricingReserveBlock: React.FC<PricingReserveBlockProps> = ({
  draft,
  onUpdate,
  highlightReserveRequired = false,
}) => {
  const [showReserveModal, setShowReserveModal] = useState(false);
  const [activateAfterConfirm, setActivateAfterConfirm] = useState(false);
  const [showOrientativeInfo, setShowOrientativeInfo] = useState(false);

  const reserveChoice = resolveReserveChoice(draft);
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

  const reserveChoiceError = pricingValidation.errors.find(
    (e) => e.field === 'reserveChoice'
  );
  const reservePriceError = pricingValidation.errors.find(
    (e) => e.field === 'reservePrice'
  );
  const highReserveConfirmError = pricingValidation.errors.find(
    (e) => e.field === 'reserveAboveOrientativeConfirmed'
  );
  const noReserveAckError = pricingValidation.errors.find(
    (e) => e.field === 'noReserveAccepted'
  );

  const hasEnteredReserve = (draft.reservePrice ?? '').trim().length > 0;

  const isMissingChoice = highlightReserveRequired && Boolean(reserveChoiceError);
  const showReserveInvalid =
    Boolean(reservePriceError) &&
    (highlightReserveRequired ||
      hasEnteredReserve ||
      reservePriceError?.code === 'RESERVE_BELOW_STARTING_PRICE');
  const showHighReserveWarning =
    pricingValidation.requiresHighReserveConfirmation &&
    parsedReserve !== null &&
    computedStartingPrice !== null &&
    parsedReserve >= computedStartingPrice;
  const showHighReserveConfirmInvalid =
    highlightReserveRequired && Boolean(highReserveConfirmError);
  const showNoReserveAckInvalid =
    highlightReserveRequired && Boolean(noReserveAckError);

  useEffect(() => {
    if (!showReserveModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [showReserveModal]);

  const handleReserveChange = (rawValue: string) => {
    const sanitized = sanitizeEuroInput(rawValue);
    onUpdate({
      reservePrice: sanitized,
      reserveAboveOrientativeConfirmed: false,
      reserveAboveOrientativeConfirmedAt: null,
    });
  };

  const handleEnableReserve = () => {
    setActivateAfterConfirm(true);
    setShowReserveModal(true);
  };

  const handleOpenAttentionInfo = () => {
    setActivateAfterConfirm(false);
    setShowReserveModal(true);
  };

  const handleConfirmReserveModal = () => {
    setShowReserveModal(false);
    if (activateAfterConfirm) {
      onUpdate({
        reserveChoice: 'with_reserve',
        hasReservePrice: true,
        noReserveAccepted: false,
        noReserveAcceptedAt: null,
      });
    }
    setActivateAfterConfirm(false);
  };

  const handleChooseWithoutReserve = () => {
    onUpdate({
      reserveChoice: 'without_reserve',
      hasReservePrice: false,
      reservePrice: '',
      reserveAboveOrientativeConfirmed: false,
      reserveAboveOrientativeConfirmedAt: null,
      noReserveAccepted: false,
      noReserveAcceptedAt: null,
    });
  };

  return (
    <div
      id="pricing-reserve-section"
      className="bg-white rounded-[18px] p-4 sm:p-5 shadow-[0_2px_10px_rgba(15,23,42,0.06)] border border-black/[0.06] space-y-5"
    >
      {/* Cabecera */}
      <div className="space-y-2">
        <span className="inline-block text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#009AA6]">
          Datos económicos de la subasta
        </span>
        <div className="flex items-start gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#ECFDF5] via-[#DCFCE7] to-[#D8F5F7] border border-[#22C55E]/30 flex items-center justify-center shrink-0 shadow-[0_3px_10px_rgba(34,197,94,0.12)]">
            <CashAndCoinsIllustration className="w-12 h-12" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-[15.5px] font-extrabold text-[#111315] leading-tight">
              Precio orientativo SHITBID y precio de salida automático
            </h3>
            <p className="text-xs text-[#5B636B] mt-1 leading-relaxed">
              SHITBID estima de forma independiente el precio orientativo según los datos y el estado de tu vehículo, y fija automáticamente el precio de salida en el 20 %. No representa una oferta de compra ni garantiza el precio final.
            </p>
          </div>
        </div>
      </div>

      {/* 1. Precio orientativo SHITBID (solo lectura, independiente de la reserva) + 2. Precio de salida (20 %) */}
      <div className="rounded-2xl bg-gradient-to-br from-[#F0FDF4] via-[#F7FEFA] to-[#EFFBFC] border border-[#22C55E]/25 p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-extrabold text-[#111315]">
              Precio orientativo SHITBID
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-black/10 text-[10px] font-extrabold text-[#5B636B]">
              <Lock className="w-3 h-3 text-[#009AA6]" />
              Estimación SHITBID
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowOrientativeInfo((prev) => !prev)}
            aria-expanded={showOrientativeInfo}
            aria-label="Información sobre el precio orientativo de SHITBID"
            title="Más información sobre el precio orientativo"
            className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center border-2 transition-all active:scale-[0.95] cursor-pointer ${
              showOrientativeInfo
                ? 'bg-[#00B5C2] border-[#00B5C2] text-white'
                : 'bg-white border-[#00B5C2]/70 text-[#009AA6] hover:bg-[#E6F8F9]'
            }`}
          >
            <Info className="w-4 h-4" strokeWidth={2.5} />
          </button>
        </div>

        <div className="rounded-xl bg-white border border-[#22C55E]/30 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <span className="block text-[10.5px] font-bold uppercase tracking-wide text-[#5B636B]">
              Calculado por SHITBID según datos y estado del vehículo
            </span>
            <p className="text-[11px] text-[#5B636B] leading-snug">
              Independiente de tu reserva privada. No es una oferta de compra ni un precio mínimo de venta.
            </p>
          </div>
          <div className="sm:text-right shrink-0">
            <span className="text-xl sm:text-2xl font-black text-[#111315] tabular-nums leading-none">
              {formatEuroAmount(orientativePrice)}
            </span>
          </div>
        </div>

        {showOrientativeInfo && (
          <div
            role="note"
            className="rounded-xl bg-white border border-[#00B5C2]/40 px-3 py-2.5 shadow-[0_4px_14px_rgba(0,181,194,0.12)] flex items-start justify-between gap-2.5"
          >
            <div className="flex items-start gap-2 min-w-0">
              <Info className="w-4 h-4 text-[#009AA6] shrink-0 mt-0.5" strokeWidth={2.4} />
              <p className="text-[11.5px] font-semibold text-[#334155] leading-snug">
                El <strong className="text-[#111315]">precio orientativo</strong> lo determina exclusivamente SHITBID según la categoría, antigüedad, kilometraje, documentación y estado del vehículo. Nunca se altera aunque modifiques tu reserva, y sirve de base para calcular el <strong className="text-[#111315]">precio de salida (20 %)</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowOrientativeInfo(false)}
              aria-label="Cerrar información"
              className="w-6 h-6 rounded-full hover:bg-[#F1F5F9] text-[#64748B] hover:text-[#111315] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 2. Precio de salida automático (20 % del orientativo SHITBID, solo lectura) */}
        <div
          aria-live="polite"
          className="rounded-xl bg-[#111315] text-white p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 shadow-[0_4px_14px_rgba(17,19,21,0.14)]"
        >
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5 text-[#00C2D1] shrink-0" />
              <span className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#00C2D1]">
                Precio de salida automático (20 % · público)
              </span>
            </div>
            <p className="text-[11px] text-white/75 leading-snug">
              PRECIO DE SALIDA = PRECIO ORIENTATIVO × 0,20. Se muestra en la ficha pública como importe inicial de las pujas. No editable.
            </p>
          </div>
          <div className="sm:text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-1 pt-1 sm:pt-0 border-t sm:border-t-0 border-white/10">
            <span className="text-xl sm:text-2xl font-black text-[#00C2D1] tabular-nums leading-none">
              {computedStartingPrice !== null
                ? formatEuroAmount(computedStartingPrice)
                : '— €'}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white/65">
              <Lock className="w-3 h-3 text-[#00C2D1]" />
              Automático · No editable
            </span>
          </div>
        </div>
      </div>

      {/* Separador */}
      <div className="border-t border-black/[0.06]" />

      {/* 3. Pregunta independiente de reserva privada */}
      <div
        className={`space-y-3 rounded-2xl transition-all ${
          isMissingChoice ||
          showReserveInvalid ||
          showHighReserveConfirmInvalid ||
          showNoReserveAckInvalid
            ? 'p-3 -mx-1 bg-[#FFF7F0] ring-2 ring-[#FF6B00]'
            : ''
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <FieldLabel
              label="¿Quieres establecer un precio de reserva privado (mínimo opcional)?"
              required
            />
          </div>
          {reserveChoice === '' && (
            <span className="text-[10.5px] font-extrabold text-[#C2410C]">
              Elige una opción para continuar
            </span>
          )}
        </div>

        {/* Selector de las dos opciones obligatorias */}
        <div className="space-y-2.5">
          <div className="flex items-stretch gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={handleEnableReserve}
              aria-pressed={reserveChoice === 'with_reserve'}
              className={`flex-1 min-h-[46px] px-3 sm:px-4 py-2 rounded-xl text-[11.5px] sm:text-[12.5px] font-extrabold inline-flex items-center justify-center gap-1.5 sm:gap-2 text-center transition-all cursor-pointer ${
                reserveChoice === 'with_reserve'
                  ? 'bg-[#00B5C2] text-white shadow-[0_6px_16px_rgba(0,181,194,0.3)] ring-2 ring-[#00B5C2]/40'
                  : 'bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.99] text-white shadow-[0_6px_16px_rgba(0,181,194,0.22)]'
              }`}
            >
              <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white shrink-0" strokeWidth={2.4} />
              <span>SÍ, QUIERO ESTABLECER UNA RESERVA</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAttentionInfo}
              title="Atención: leer cómo funciona el precio de reserva"
              aria-label="Atención: leer cómo funciona el precio de reserva"
              className="shrink-0 min-h-[46px] px-2.5 sm:px-3 rounded-xl bg-[#FFF3E8] hover:bg-[#FFE4CC] border-2 border-[#FF6B00] inline-flex items-center gap-1.5 whitespace-nowrap shadow-[0_4px_14px_rgba(255,107,0,0.24)] active:scale-[0.98] transition-all cursor-pointer"
            >
              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-md sm:rounded-lg bg-[#FF6B00] text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={2.6} />
              </span>
              <span className="text-[10.5px] sm:text-[11px] font-extrabold uppercase tracking-wide text-[#C2410C] leading-none">
                ¡Atención!
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleChooseWithoutReserve}
            aria-pressed={reserveChoice === 'without_reserve'}
            className={`w-full min-h-[46px] px-4 py-2 rounded-xl text-[11.5px] sm:text-[12.5px] font-extrabold inline-flex items-center justify-center gap-2 transition-all cursor-pointer border ${
              reserveChoice === 'without_reserve'
                ? 'bg-[#111315] text-white border-[#111315] shadow-[0_4px_12px_rgba(17,19,21,0.18)]'
                : 'bg-[#F6F8FA] hover:bg-[#EDF1F4] active:scale-[0.99] border-black/15 text-[#111315]'
            }`}
          >
            {reserveChoice === 'without_reserve' && (
              <CheckCircle2 className="w-4 h-4 text-[#00C2D1] shrink-0" />
            )}
            <span>NO, QUIERO SUBASTAR SIN RESERVA</span>
          </button>

          {isMissingChoice && (
            <div className="flex items-start gap-2 rounded-xl bg-[#FFF3E8] border border-[#FF6B00] px-3 py-2">
              <AlertTriangle
                className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5"
                strokeWidth={2.5}
              />
              <p className="text-[11.5px] font-extrabold text-[#9A3412] leading-snug">
                Debes elegir si quieres establecer una reserva privada o subastar sin reserva para poder continuar.
              </p>
            </div>
          )}
        </div>

        {/* Opción NO: subastar sin reserva + aviso obligatorio + checkbox sin premarcar */}
        {reserveChoice === 'without_reserve' && (
          <div className="rounded-2xl bg-[#FFF3E8] border-2 border-[#FF6B00]/80 p-3.5 sm:p-4 space-y-3 shadow-[0_4px_14px_rgba(255,107,0,0.12)]">
            <div className="flex items-start gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-[#FF6B00] text-white flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle className="w-4 h-4" strokeWidth={2.5} />
              </span>
              <div className="space-y-1">
                <p className="text-xs font-extrabold uppercase tracking-wide text-[#9A3412]">
                  Aviso obligatorio — Subasta sin reserva
                </p>
                <p className="text-xs font-semibold text-[#7C2D12] leading-relaxed">
                  Al publicar sin precio de reserva, la subasta comenzará en el precio de salida ({computedStartingPrice !== null ? formatEuroAmount(computedStartingPrice) : '20 %'}) y tu vehículo se adjudicará al mejor postor válido sea cual sea el importe final, quedando obligado a completar la venta conforme a las condiciones aceptadas. El precio orientativo de SHITBID no actúa como reserva ni mínimo de venta.
                </p>
              </div>
            </div>

            <label
              className={`flex items-start gap-2.5 rounded-xl bg-white px-3 py-2.5 border-2 cursor-pointer select-none transition-all ${
                showNoReserveAckInvalid
                  ? 'border-[#DC2626] ring-2 ring-[#DC2626]/20'
                  : draft.noReserveAccepted
                  ? 'border-[#00B5C2]'
                  : 'border-[#FF6B00]/45'
              }`}
            >
              <input
                type="checkbox"
                checked={Boolean(draft.noReserveAccepted)}
                onChange={(e) =>
                  onUpdate({
                    noReserveAccepted: e.target.checked,
                    noReserveAcceptedAt: e.target.checked
                      ? new Date().toISOString()
                      : null,
                  })
                }
                className="mt-0.5 w-4 h-4 accent-[#00B5C2] rounded shrink-0 cursor-pointer"
              />
              <span className="text-xs font-extrabold text-[#111315] leading-snug">
                Acepto expresamente publicar mi vehículo sin precio de reserva y entiendo que podrá adjudicarse al mejor postor válido sin precio mínimo privado.
              </span>
            </label>

            {showNoReserveAckInvalid && noReserveAckError && (
              <p className="text-[11.5px] font-extrabold text-[#B91C1C] leading-snug">
                {noReserveAckError.message}
              </p>
            )}
          </div>
        )}

        {/* Opción SÍ: reserva privada obligatoriamente >= precio de salida */}
        {reserveChoice === 'with_reserve' && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-gradient-to-br from-[#F0FDF4] via-[#F7FEFA] to-[#EFFBFC] border border-[#22C55E]/25 p-3.5 sm:p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <FieldLabel
                  label="Importe del precio de reserva privado"
                  required
                />
                <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-[#15803D]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
                  Confidencial · Bloqueado al activarse la subasta
                </span>
              </div>

              <div className="rounded-xl bg-white/95 border border-[#00B5C2]/35 px-3 py-2.5 text-xs font-semibold text-[#1E2329] leading-relaxed">
                El precio de reserva es totalmente confidencial. Los compradores nunca conocerán su importe. Puede ser igual o superior al precio de salida ({computedStartingPrice !== null ? formatEuroAmount(computedStartingPrice) : '20 %'}) y queda bloqueado una vez activada la subasta.
              </div>

              <div className="flex items-center gap-2 sm:gap-2.5 max-w-md">
                <div className="relative flex-1 min-w-0">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={draft.reservePrice ?? ''}
                    onChange={(e) => handleReserveChange(e.target.value)}
                    placeholder={
                      computedStartingPrice !== null
                        ? `Igual o superior a ${formatEuroAmount(computedStartingPrice)}`
                        : 'Ej. 3000'
                    }
                    aria-invalid={showReserveInvalid}
                    className={`w-full h-12 pl-3.5 pr-14 rounded-xl bg-white border-2 text-[15px] font-extrabold text-[#111315] tabular-nums shadow-[0_2px_8px_rgba(34,197,94,0.08)] focus:outline-none focus:border-[#00B5C2] focus:ring-2 focus:ring-[#00B5C2]/25 transition-all ${
                      showReserveInvalid ? 'border-[#FF6B00]' : 'border-[#22C55E]/35'
                    }`}
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#DCFCE7] border border-[#22C55E]/30">
                    <MiniGoldCoin className="w-4 h-4" />
                  </span>
                </div>
              </div>

              {showReserveInvalid && reservePriceError && (
                <div className="flex items-start gap-2 rounded-xl bg-[#FFF3E8] border border-[#FF6B00] px-3 py-2">
                  <AlertTriangle
                    className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5"
                    strokeWidth={2.5}
                  />
                  <p className="text-[11.5px] font-extrabold text-[#9A3412] leading-snug">
                    {reservePriceError.message}
                  </p>
                </div>
              )}

              {parsedReserve !== null &&
                computedStartingPrice !== null &&
                parsedReserve >= computedStartingPrice && (
                  <div className="space-y-1.5">
                    <div className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/90 border border-[#22C55E]/30 text-[11.5px] font-extrabold text-[#15803D] tabular-nums">
                      <MiniGoldCoin className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Reserva privada fijada en {formatEuroAmount(parsedReserve)} · Precio de salida: {formatEuroAmount(computedStartingPrice)}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-[#5B636B] leading-snug">
                      El precio orientativo de SHITBID ({formatEuroAmount(orientativePrice)}) y el precio de salida ({formatEuroAmount(computedStartingPrice)}) no se modifican por la reserva. Una vez activa la subasta, no podrás modificarla ni retirarla.
                    </p>
                  </div>
                )}

              {/* Advertencia naranja obligatoria con confirmación expresa si reserva > orientativo SHITBID */}
              {showHighReserveWarning && parsedReserve !== null && (
                <div
                  role="alert"
                  className={`rounded-xl bg-[#FFF3E8] border-2 p-3.5 space-y-2.5 shadow-[0_4px_12px_rgba(255,107,0,0.16)] ${
                    showHighReserveConfirmInvalid
                      ? 'border-[#DC2626] ring-2 ring-[#DC2626]/20'
                      : 'border-[#FF6B00]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-[#FF6B00] text-white flex items-center justify-center shrink-0 mt-0.5">
                      <AlertTriangle className="w-4 h-4" strokeWidth={2.5} />
                    </span>
                    <div className="text-xs text-[#7C2D12] leading-relaxed space-y-1">
                      <p className="font-extrabold uppercase tracking-wide text-[#9A3412] text-[11px]">
                        Reserva superior al precio orientativo de SHITBID
                      </p>
                      <p className="font-bold text-[#7C2D12]">
                        {HIGH_RESERVE_WARNING_MESSAGE}
                      </p>
                      <p className="text-[11px] font-semibold text-[#9A3412] tabular-nums">
                        Precio orientativo SHITBID: <strong>{formatEuroAmount(orientativePrice)}</strong> · Tu reserva privada: <strong>{formatEuroAmount(parsedReserve)}</strong>
                      </p>
                    </div>
                  </div>

                  <label
                    className={`flex items-start gap-2.5 rounded-xl bg-white px-3 py-2.5 border-2 cursor-pointer select-none transition-all ${
                      showHighReserveConfirmInvalid
                        ? 'border-[#DC2626]'
                        : draft.reserveAboveOrientativeConfirmed
                        ? 'border-[#00B5C2]'
                        : 'border-[#FF6B00]/50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(draft.reserveAboveOrientativeConfirmed)}
                      onChange={(e) =>
                        onUpdate({
                          reserveAboveOrientativeConfirmed: e.target.checked,
                          reserveAboveOrientativeConfirmedAt: e.target.checked
                            ? new Date().toISOString()
                            : null,
                        })
                      }
                      className="mt-0.5 w-4 h-4 accent-[#FF6B00] rounded shrink-0 cursor-pointer"
                    />
                    <span className="text-xs font-extrabold text-[#111315] leading-snug">
                      Sí, confirmo expresamente que quiero continuar con este precio de reserva superior al precio orientativo de SHITBID.
                    </span>
                  </label>

                  {showHighReserveConfirmInvalid && (
                    <p className="text-[11.5px] font-extrabold text-[#B91C1C] leading-snug">
                      Debes marcar la confirmación expresa para continuar con una reserva superior al precio orientativo de SHITBID.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Pop-up obligatorio de lectura del precio de reserva (solo se cierra pulsando «Entendido») */}
      {showReserveModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="reserve-modal-title"
            aria-describedby="reserve-modal-desc"
            className="fixed inset-0 z-[90] bg-[#0B0C0E]/75 backdrop-blur-[3px] flex items-center justify-center p-4"
          >
            <div className="w-full max-w-md rounded-3xl bg-white shadow-[0_24px_64px_rgba(0,0,0,0.38)] border-2 border-[#FF6B00] overflow-hidden flex flex-col max-h-[90vh]">
              <div className="bg-[#FF6B00] px-5 py-4 text-white flex items-center gap-3.5 shrink-0">
                <div className="w-12 h-12 rounded-2xl bg-white/20 border border-white/35 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-7 h-7 text-white" strokeWidth={2.5} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-white/90">
                    ¡Atención! Lectura importante
                  </p>
                  <h3
                    id="reserve-modal-title"
                    className="text-base sm:text-lg font-extrabold leading-tight"
                  >
                    Cómo funciona la reserva privada
                  </h3>
                </div>
              </div>

              <div
                id="reserve-modal-desc"
                className="p-5 overflow-y-auto space-y-3.5 text-[#1E2329]"
              >
                <p className="text-xs sm:text-[13px] font-bold text-[#111315] leading-relaxed">
                  El precio de reserva es totalmente confidencial. Los compradores nunca conocerán su importe. Si la puja final no alcanza tu reserva, el vehículo no se adjudica.
                </p>

                <ul className="space-y-2.5 text-xs sm:text-[13px] leading-relaxed">
                  <li className="rounded-2xl bg-[#FFF3E8] border border-[#FF6B00]/30 p-3 flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#FF6B00] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <span className="text-[#431407]">
                      <strong>Igual o superior al precio de salida:</strong> nunca puede ser inferior al precio de salida automático (20 % del precio orientativo de SHITBID).
                    </span>
                  </li>

                  <li className="rounded-2xl bg-[#FFF3E8] border border-[#FF6B00]/30 p-3 flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#FF6B00] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <span className="text-[#431407]">
                      <strong>Independiente de SHITBID:</strong> fijar una reserva nunca modifica el precio orientativo ni el precio de salida de la subasta.
                    </span>
                  </li>

                  <li className="rounded-2xl bg-[#FFF3E8] border border-[#FF6B00]/30 p-3 flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#FF6B00] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <span className="text-[#431407]">
                      <strong>Sin adjudicación por debajo:</strong> si la puja más alta al cierre es inferior a la reserva, el vehículo no se adjudica y la cifra de reserva permanece confidencial.
                    </span>
                  </li>

                  <li className="rounded-2xl bg-[#FFF3E8] border border-[#FF6B00]/30 p-3 flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#FF6B00] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      4
                    </span>
                    <span className="text-[#431407]">
                      <strong>Bloqueada al activarse:</strong> una vez activada la subasta, el precio de reserva queda bloqueado y no podrá modificarse ni retirarse.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="px-5 py-4 bg-[#FAFBFD] border-t border-black/[0.06] shrink-0">
                <button
                  type="button"
                  onClick={handleConfirmReserveModal}
                  className="w-full h-12 rounded-2xl bg-[#FF6B00] hover:bg-[#EA580C] active:scale-[0.99] text-white text-sm font-extrabold tracking-wide shadow-[0_8px_20px_rgba(255,107,0,0.32)] transition-all cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
