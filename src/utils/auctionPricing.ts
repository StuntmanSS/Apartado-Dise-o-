import { PrivatePricingDossier, PublishDraft, Vehicle } from '../types';
import {
  AdjudicationVehicleInfo,
  AuctionClosureInput,
  AuctionClosureReason,
} from '../types/adjudication';

export type { PrivatePricingDossier };

export const STARTING_PRICE_RATIO = 0.2;

/** Comisiones vigentes de SHITBID (no modificables desde la lógica de precios). */
export const SHITBID_BUYER_COMMISSION_EUR = 50;
export const SHITBID_SELLER_COMMISSION_EUR = 50;

/** Texto obligatorio de advertencia naranja cuando reserva > precio orientativo SHITBID. */
export const HIGH_RESERVE_WARNING_MESSAGE =
  'Has establecido un precio de reserva superior al precio orientativo de SHITBID. Esto puede reducir las posibilidades de adjudicación de tu vehículo. Si no se alcanza tu reserva, no estarás obligado a venderlo. ¿Quieres continuar?';

export type PricingValidationErrorCode =
  | 'INVALID_ORIENTATIVE_PRICE'
  | 'STARTING_PRICE_TAMPERED'
  | 'MISSING_RESERVE_CHOICE'
  | 'INVALID_RESERVE_PRICE'
  | 'RESERVE_BELOW_STARTING_PRICE'
  | 'RESERVE_ABOVE_ORIENTATIVE_CONFIRM_REQUIRED'
  | 'NO_RESERVE_ACK_REQUIRED'
  | 'AUCTION_ALREADY_ACTIVE';

export interface PricingValidationError {
  code: PricingValidationErrorCode;
  field:
    | 'orientativePrice'
    | 'startingPrice'
    | 'reserveChoice'
    | 'reservePrice'
    | 'reserveAboveOrientativeConfirmed'
    | 'noReserveAccepted';
  message: string;
}

export interface ValidatedPricingConfiguration {
  /** 1. Precio orientativo determinado por SHITBID. */
  orientativePrice: number;
  /** 2. Precio de salida automático = orientativePrice × 0,20. */
  startingPrice: number;
  /** 3. Modalidad y reserva privada opcional (>= startingPrice). */
  reserveChoice: 'with_reserve' | 'without_reserve';
  hasReservePrice: boolean;
  reservePrice: number | null;
  reserveAboveOrientativeConfirmed: boolean;
  noReserveAccepted: boolean;
  /** 4. Precio final real de cierre (null antes de cierre de subasta). */
  finalPrice: number | null;
}

export interface PricingValidationResult {
  valid: boolean;
  errors: PricingValidationError[];
  data: ValidatedPricingConfiguration | null;
  orientativePrice: number | null;
  computedStartingPrice: number | null;
  requiresHighReserveConfirmation: boolean;
  highReserveWarningMessage: string | null;
}

export interface AccessActor {
  role: 'admin' | 'seller' | 'buyer' | 'visitor';
  email?: string;
}

export type AccessResult<T> =
  | { allowed: true; data: T }
  | { allowed: false; code: 'ACCESS_DENIED'; message: string };

export type AuctionOutcomeStatus = 'awarded' | 'reserve_not_met' | 'no_bids';

export interface AuctionOutcomeResult {
  status: AuctionOutcomeStatus;
  awarded: boolean;
  reserveMet: boolean | null;
  /** Precio final real adjudicado (null si no se adjudica). */
  finalPrice: number | null;
  /** Alias compatible con consumidores existentes. */
  awardedAmount: number | null;
  reason: string;
}

export interface AuctionClosureEventInput {
  auctionId: string;
  vehicleId?: string;
  sellerId?: string;
  caseId?: string;
  auctionState: 'closed' | 'open' | 'cancelled';
  closedAt: string;
  dossier: PrivatePricingDossier;
  highestBid: number | null;
  winningBidder: {
    buyerId?: string;
    fullName: string;
    email: string;
    phone: string;
    bankConcept?: string;
  } | null;
  seller: {
    sellerId?: string;
    fullName: string;
    email: string;
    phone: string;
    bankConcept?: string;
  };
  vehicle: AdjudicationVehicleInfo;
}

export type AuctionClosureEvaluation =
  | {
      canCreateAdjudication: true;
      closureReason: 'closed_awarded';
      outcome: AuctionOutcomeResult;
      updatedDossier: PrivatePricingDossier;
      adjudicationInput: AuctionClosureInput;
    }
  | {
      canCreateAdjudication: false;
      closureReason: Exclude<AuctionClosureReason, 'closed_awarded'>;
      outcome: AuctionOutcomeResult | null;
      updatedDossier: PrivatePricingDossier;
      reason: string;
    };

/**
 * Redondeo exacto a céntimos de euro (2 decimales) evitando errores binarios de coma flotante.
 */
export function roundToEuroCents(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Normaliza la entrada monetaria del formulario (permite euros enteros o hasta 2 decimales con coma o punto).
 */
export function sanitizeEuroInput(raw: string): string {
  const cleaned = raw.replace(/[^\d.,]/g, '').replace(/\./g, ',');
  const firstComma = cleaned.indexOf(',');
  if (firstComma === -1) {
    return cleaned.slice(0, 7);
  }
  const intPart = cleaned.slice(0, firstComma).replace(/[^\d]/g, '').slice(0, 7);
  const decPart = cleaned
    .slice(firstComma + 1)
    .replace(/[^\d]/g, '')
    .slice(0, 2);
  return `${intPart},${decPart}`;
}

/**
 * Parsea un importe en euros (número o cadena ES/EN) devolviendo null si está vacío, es negativo, cero o inválido.
 */
export function parsePositiveEuroAmount(
  raw: string | number | null | undefined
): number | null {
  if (raw === null || raw === undefined) return null;

  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) return null;
    return roundToEuroCents(raw);
  }

  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (/[^0-9.,]/.test(trimmed)) return null;

  let normalized = trimmed;
  if (trimmed.includes(',') && trimmed.includes('.')) {
    normalized = trimmed.replace(/\./g, '').replace(',', '.');
  } else if (trimmed.includes(',')) {
    if ((trimmed.match(/,/g) ?? []).length > 1) return null;
    normalized = trimmed.replace(',', '.');
  } else if ((trimmed.match(/\./g) ?? []).length > 1) {
    return null;
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return roundToEuroCents(parsed);
}

/**
 * 1. PRECIO ORIENTATIVO (SHITBID)
 * Estimación independiente calculada exclusivamente por SHITBID a partir de los datos y el estado
 * del vehículo. No constituye oferta de compra, no garantiza el precio final y JAMÁS consulta ni
 * depende del precio de reserva ni de expectativas del vendedor.
 */
export function calculateShitbidOrientativePrice(
  draft: Pick<
    PublishDraft,
    | 'category'
    | 'make'
    | 'model'
    | 'manufactureYear'
    | 'firstRegistrationYear'
    | 'mileageKm'
    | 'mileageType'
    | 'powerHp'
    | 'fichaTecnica'
    | 'permisoCirculacion'
    | 'trafficStatus'
    | 'itvStatus'
    | 'engineCurrentState'
    | 'hasCurrentFaults'
    | 'hasPastAccidents'
    | 'projectState'
  >
): number {
  const category = draft.category ?? 'used';
  const currentYear = new Date().getFullYear();
  const parsedYear = Number.parseInt(
    draft.manufactureYear || draft.firstRegistrationYear || '',
    10
  );
  const year =
    Number.isFinite(parsedYear) && parsedYear >= 1950 && parsedYear <= currentYear + 1
      ? parsedYear
      : category === 'classic'
      ? 1986
      : category === 'project'
      ? 1992
      : 2012;

  const parsedKm = Number.parseInt(
    (draft.mileageKm || '').replace(/[^\d]/g, ''),
    10
  );
  const km = Number.isFinite(parsedKm) && parsedKm >= 0 ? parsedKm : null;

  const parsedHp = Number.parseInt((draft.powerHp || '').replace(/[^\d]/g, ''), 10);
  const hp = Number.isFinite(parsedHp) && parsedHp > 0 ? parsedHp : null;

  let base = 4500;

  if (category === 'used') {
    const age = Math.max(0, currentYear - year);
    if (age <= 4) base = 14500;
    else if (age <= 8) base = 10500;
    else if (age <= 12) base = 7000;
    else if (age <= 16) base = 4600;
    else if (age <= 20) base = 3200;
    else base = 2400;

    if (km !== null) {
      if (km < 80000) base *= 1.15;
      else if (km > 250000) base *= 0.72;
      else if (km > 180000) base *= 0.85;
    }
  } else if (category === 'classic') {
    base = 5500;
    if (year <= 1975) base = 7000;
    else if (year <= 1985) base = 5800;
    else if (year <= 1995) base = 5200;

    if (km !== null && km < 100000) {
      base *= 1.1;
    }
  } else {
    // Proyecto
    base = 2600;
    if (draft.projectState?.isComplete === 'si') base += 900;
    else if (draft.projectState?.isComplete === 'no') base -= 500;

    if (draft.projectState?.starts === 'si') base += 700;
    if (draft.projectState?.movesByItself === 'si') base += 500;
    if (draft.projectState?.isDisassembled === 'si') base -= 400;
  }

  // Ajuste por potencia / gama
  if (hp !== null) {
    if (hp >= 220) base *= 1.3;
    else if (hp >= 150) base *= 1.15;
    else if (hp <= 75) base *= 0.9;
  }

  // Ajuste por marcas premium / deportivas habituales en catálogo
  const makeLower = (draft.make || '').trim().toLowerCase();
  if (
    ['porsche', 'bmw', 'mercedes-benz', 'mercedes', 'audi', 'lexus', 'alfa romeo'].includes(
      makeLower
    )
  ) {
    base *= 1.15;
  }

  // Ajuste por estado documental y administrativo en Tráfico
  if (draft.trafficStatus === 'baja_definitiva') {
    base *= 0.55;
  } else if (draft.trafficStatus === 'baja_temporal') {
    base *= 0.82;
  }
  if (draft.fichaTecnica === 'no' || draft.permisoCirculacion === 'no') {
    base *= 0.85;
  }

  // Ajuste por ITV y estado mecánico declarado
  if (category !== 'project') {
    if (draft.itvStatus === 'en_vigor') base *= 1.05;
    else if (draft.itvStatus === 'desfavorable' || draft.itvStatus === 'negativa') {
      base *= 0.8;
    } else if (draft.itvStatus === 'caducada') {
      base *= 0.92;
    }

    if (draft.engineCurrentState === 'averiado') base *= 0.6;
    else if (draft.engineCurrentState === 'fugas' || draft.engineCurrentState === 'ruidos') {
      base *= 0.88;
    }

    if (draft.hasCurrentFaults === 'si') base *= 0.88;
    if (draft.hasPastAccidents === 'si') base *= 0.9;
  }

  // Redondeo limpio a múltiplos de 50 €, mínimo 500 €
  const rounded = Math.max(500, Math.round(base / 50) * 50);
  return roundToEuroCents(rounded);
}

/**
 * Resuelve el precio orientativo SHITBID vigente para un borrador:
 * - Si SHITBID (o administración) ya fijó un orientativePrice positivo, lo respeta si es de origen admin.
 * - En modo automático, calcula siempre según los datos del vehículo (independiente de la reserva).
 * - Para compatibilidad histórica con borradores antiguos que solo tuvieran `orientativePrice` guardado, lo valida.
 */
export function resolveDraftOrientativePrice(draft: PublishDraft): number {
  if (
    draft.orientativePriceSource === 'shitbid_admin' &&
    typeof draft.orientativePrice === 'number' &&
    Number.isFinite(draft.orientativePrice) &&
    draft.orientativePrice > 0
  ) {
    return roundToEuroCents(draft.orientativePrice);
  }
  return calculateShitbidOrientativePrice(draft);
}

/**
 * 2. PRECIO DE SALIDA AUTOMÁTICO
 * Fórmula única SHITBID: PRECIO DE SALIDA = PRECIO ORIENTATIVO × 0,20
 * No editable manualmente por el vendedor y totalmente independiente de la reserva.
 */
export function calculateStartingPrice(orientativePrice: number): number | null {
  if (!Number.isFinite(orientativePrice) || orientativePrice <= 0) return null;
  const orientativeCents = Math.round(orientativePrice * 100);
  const startingCents = Math.round(orientativeCents * STARTING_PRICE_RATIO);
  if (startingCents <= 0) return null;
  return startingCents / 100;
}

/**
 * Formatea importes en euros (omite ",00" si es exacto y muestra 2 decimales cuando existen céntimos).
 */
export function formatEuroAmount(amount: number): string {
  const rounded = roundToEuroCents(amount);
  const hasCents = Math.round(rounded * 100) % 100 !== 0;
  return `${rounded.toLocaleString('es-ES', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  })} €`;
}

/**
 * Valida la configuración económica en capa de confianza (no depende de la UI).
 * - Calcula automáticamente el precio de salida como 20 % del precio orientativo SHITBID.
 * - Rechaza cualquier manipulación manual del precio de salida.
 * - Permite reserva >= precio de salida y rechaza estrictamente reserva < precio de salida.
 * - Si reserva > precio orientativo SHITBID, exige confirmación expresa tras advertencia naranja.
 * - Si la subasta está activa, rechaza cualquier modificación o retirada de la reserva.
 */
export function validateAuctionPricing(input: {
  orientativePrice: string | number | null | undefined;
  reserveChoice?: '' | 'with_reserve' | 'without_reserve';
  hasReservePrice?: boolean;
  reservePrice?: string | number | null | undefined;
  reserveAboveOrientativeConfirmed?: boolean;
  noReserveAccepted?: boolean;
  clientStartingPrice?: number | null;
  isAuctionActive?: boolean;
}): PricingValidationResult {
  const errors: PricingValidationError[] = [];

  if (input.isAuctionActive) {
    errors.push({
      code: 'AUCTION_ALREADY_ACTIVE',
      field: 'reservePrice',
      message:
        'La subasta ya está activa: el precio de reserva está bloqueado y no puede modificarse ni retirarse.',
    });
    return {
      valid: false,
      errors,
      data: null,
      orientativePrice: null,
      computedStartingPrice: null,
      requiresHighReserveConfirmation: false,
      highReserveWarningMessage: null,
    };
  }

  const parsedOrientative = parsePositiveEuroAmount(input.orientativePrice);
  const computedStartingPrice =
    parsedOrientative !== null ? calculateStartingPrice(parsedOrientative) : null;

  if (parsedOrientative === null || computedStartingPrice === null) {
    errors.push({
      code: 'INVALID_ORIENTATIVE_PRICE',
      field: 'orientativePrice',
      message:
        'No se ha podido determinar un precio orientativo de SHITBID válido para este vehículo.',
    });
  }

  // Protección frente a manipulación cliente del precio de salida
  if (
    computedStartingPrice !== null &&
    input.clientStartingPrice !== undefined &&
    input.clientStartingPrice !== null
  ) {
    const clientRounded = Number.isFinite(input.clientStartingPrice)
      ? roundToEuroCents(input.clientStartingPrice)
      : NaN;
    if (clientRounded !== computedStartingPrice) {
      errors.push({
        code: 'STARTING_PRICE_TAMPERED',
        field: 'startingPrice',
        message:
          'El precio de salida no puede modificarse manualmente: debe ser exactamente el 20 % del precio orientativo de SHITBID.',
      });
    }
  }

  const resolvedChoice: '' | 'with_reserve' | 'without_reserve' =
    input.reserveChoice === 'with_reserve' ||
    (input.reserveChoice !== 'without_reserve' && input.hasReservePrice)
      ? 'with_reserve'
      : input.reserveChoice === 'without_reserve'
      ? 'without_reserve'
      : '';

  if (resolvedChoice === '') {
    errors.push({
      code: 'MISSING_RESERVE_CHOICE',
      field: 'reserveChoice',
      message:
        'Debes indicar si quieres establecer un precio de reserva privado o subastar sin reserva.',
    });
  }

  let validatedReserve: number | null = null;
  let validatedNoReserveAck = false;
  let requiresHighReserveConfirmation = false;
  let validatedHighReserveConfirmed = false;

  if (resolvedChoice === 'with_reserve') {
    const parsedReserve = parsePositiveEuroAmount(input.reservePrice);
    if (parsedReserve === null) {
      errors.push({
        code: 'INVALID_RESERVE_PRICE',
        field: 'reservePrice',
        message:
          'Introduce un importe válido en euros para tu precio de reserva privado.',
      });
    } else if (
      computedStartingPrice !== null &&
      parsedReserve < computedStartingPrice
    ) {
      errors.push({
        code: 'RESERVE_BELOW_STARTING_PRICE',
        field: 'reservePrice',
        message: `El precio de reserva no puede ser inferior al precio de salida (${formatEuroAmount(computedStartingPrice)}). Introduce un importe igual o superior a ${formatEuroAmount(computedStartingPrice)}.`,
      });
    } else {
      validatedReserve = parsedReserve;

      if (parsedOrientative !== null && parsedReserve > parsedOrientative) {
        requiresHighReserveConfirmation = true;
        if (!input.reserveAboveOrientativeConfirmed) {
          errors.push({
            code: 'RESERVE_ABOVE_ORIENTATIVE_CONFIRM_REQUIRED',
            field: 'reserveAboveOrientativeConfirmed',
            message: HIGH_RESERVE_WARNING_MESSAGE,
          });
        } else {
          validatedHighReserveConfirmed = true;
        }
      }
    }
  } else if (resolvedChoice === 'without_reserve') {
    if (!input.noReserveAccepted) {
      errors.push({
        code: 'NO_RESERVE_ACK_REQUIRED',
        field: 'noReserveAccepted',
        message:
          'Debes marcar la casilla de aceptación para publicar sin precio de reserva.',
      });
    } else {
      validatedNoReserveAck = true;
    }
  }

  if (
    errors.length > 0 ||
    parsedOrientative === null ||
    computedStartingPrice === null ||
    resolvedChoice === ''
  ) {
    return {
      valid: false,
      errors,
      data: null,
      orientativePrice: parsedOrientative,
      computedStartingPrice,
      requiresHighReserveConfirmation,
      highReserveWarningMessage: requiresHighReserveConfirmation
        ? HIGH_RESERVE_WARNING_MESSAGE
        : null,
    };
  }

  return {
    valid: true,
    errors: [],
    orientativePrice: parsedOrientative,
    computedStartingPrice,
    requiresHighReserveConfirmation,
    highReserveWarningMessage: requiresHighReserveConfirmation
      ? HIGH_RESERVE_WARNING_MESSAGE
      : null,
    data: {
      orientativePrice: parsedOrientative,
      startingPrice: computedStartingPrice,
      reserveChoice: resolvedChoice,
      hasReservePrice: resolvedChoice === 'with_reserve',
      reservePrice: validatedReserve,
      reserveAboveOrientativeConfirmed: validatedHighReserveConfirmed,
      noReserveAccepted: validatedNoReserveAck,
      finalPrice: null,
    },
  };
}

/**
 * Construye el expediente económico privado validado a partir del borrador.
 */
export function buildPrivatePricingDossier(params: {
  draft: PublishDraft;
  sellerEmail: string;
  orientativePriceOverride?: number;
  clientStartingPrice?: number | null;
  nowIso?: string;
}):
  | { ok: true; dossier: PrivatePricingDossier }
  | { ok: false; errors: PricingValidationError[] } {
  const effectiveOrientative =
    params.orientativePriceOverride !== undefined
      ? params.orientativePriceOverride
      : resolveDraftOrientativePrice(params.draft);

  const validation = validateAuctionPricing({
    orientativePrice: effectiveOrientative,
    reserveChoice: params.draft.reserveChoice,
    hasReservePrice: params.draft.hasReservePrice,
    reservePrice: params.draft.reservePrice,
    reserveAboveOrientativeConfirmed: params.draft.reserveAboveOrientativeConfirmed,
    noReserveAccepted: params.draft.noReserveAccepted,
    clientStartingPrice: params.clientStartingPrice,
  });

  if (!validation.valid || !validation.data) {
    return { ok: false, errors: validation.errors };
  }

  const now = params.nowIso ?? new Date().toISOString();
  return {
    ok: true,
    dossier: {
      orientativePrice: validation.data.orientativePrice,
      orientativePriceSource:
        params.orientativePriceOverride !== undefined
          ? 'shitbid_admin'
          : params.draft.orientativePriceSource ?? 'shitbid_auto',
      startingPrice: validation.data.startingPrice,
      reserveChoice: validation.data.reserveChoice,
      hasReservePrice: validation.data.hasReservePrice,
      reservePrice: validation.data.reservePrice,
      reserveAboveOrientativeConfirmed:
        validation.data.reserveAboveOrientativeConfirmed,
      reserveAboveOrientativeConfirmedAt:
        validation.data.reserveAboveOrientativeConfirmed
          ? params.draft.reserveAboveOrientativeConfirmedAt ?? now
          : null,
      noReserveAccepted: validation.data.noReserveAccepted,
      noReserveAcceptedAt: validation.data.noReserveAccepted
        ? params.draft.noReserveAcceptedAt ?? now
        : null,
      finalPrice: null,
      sellerEmail: params.sellerEmail,
      category: params.draft.category ?? 'used',
      isAuctionActive: false,
      lockedAt: null,
    },
  };
}

/**
 * Migra de forma segura expedientes antiguos guardados en localStorage que solo tenían `expectedPrice`.
 * Mantiene compatibilidad histórica sin mezclar conceptos en expedientes nuevos.
 */
export function normalizeLegacyPricingDossier(
  dossier: PrivatePricingDossier
): PrivatePricingDossier {
  const legacyOrientative =
    typeof dossier.orientativePrice === 'number' &&
    Number.isFinite(dossier.orientativePrice) &&
    dossier.orientativePrice > 0
      ? roundToEuroCents(dossier.orientativePrice)
      : typeof dossier.expectedPrice === 'number' &&
          Number.isFinite(dossier.expectedPrice) &&
          dossier.expectedPrice > 0
        ? roundToEuroCents(dossier.expectedPrice)
        : roundToEuroCents(dossier.startingPrice / STARTING_PRICE_RATIO);

  const starting =
    calculateStartingPrice(legacyOrientative) ?? roundToEuroCents(dossier.startingPrice);

  return {
    ...dossier,
    orientativePrice: legacyOrientative,
    orientativePriceSource: dossier.orientativePriceSource ?? 'shitbid_auto',
    startingPrice: starting,
    reserveAboveOrientativeConfirmed: Boolean(
      dossier.reserveAboveOrientativeConfirmed
    ),
    reserveAboveOrientativeConfirmedAt:
      dossier.reserveAboveOrientativeConfirmedAt ?? null,
    finalPrice:
      typeof dossier.finalPrice === 'number' && Number.isFinite(dossier.finalPrice)
        ? roundToEuroCents(dossier.finalPrice)
        : null,
  };
}

/**
 * Bloquea el expediente económico al activarse la subasta para impedir modificaciones
 * o retiradas posteriores del precio de reserva.
 */
export function lockPricingDossierOnActivation(
  dossier: PrivatePricingDossier,
  nowIso?: string
): PrivatePricingDossier {
  const normalized = normalizeLegacyPricingDossier(dossier);
  if (normalized.isAuctionActive) return normalized;
  return {
    ...normalized,
    isAuctionActive: true,
    lockedAt: nowIso ?? new Date().toISOString(),
  };
}

/**
 * Intenta actualizar la configuración económica de un expediente.
 * - Si la subasta ya está activa, rechaza cualquier cambio o retirada de reserva.
 * - El precio orientativo solo puede ajustarlo un administrador autorizado de SHITBID (y nunca depende de la reserva).
 */
export function attemptUpdatePrivatePricing(
  dossier: PrivatePricingDossier,
  patch: {
    orientativePrice?: string | number;
    reserveChoice?: 'with_reserve' | 'without_reserve';
    reservePrice?: string | number | null;
    reserveAboveOrientativeConfirmed?: boolean;
    noReserveAccepted?: boolean;
    clientStartingPrice?: number | null;
    actorRole?: 'admin' | 'seller';
  }
):
  | { ok: true; dossier: PrivatePricingDossier }
  | { ok: false; errors: PricingValidationError[] } {
  const normalized = normalizeLegacyPricingDossier(dossier);

  if (normalized.isAuctionActive) {
    return {
      ok: false,
      errors: [
        {
          code: 'AUCTION_ALREADY_ACTIVE',
          field: 'reservePrice',
          message:
            'La subasta ya está activa: el precio de reserva está bloqueado y no puede modificarse ni retirarse.',
        },
      ],
    };
  }

  // Solo SHITBID (admin) puede modificar el precio orientativo; el vendedor nunca puede alterarlo.
  const nextOrientative =
    patch.orientativePrice !== undefined && patch.actorRole === 'admin'
      ? patch.orientativePrice
      : normalized.orientativePrice;

  const nextReserveChoice = patch.reserveChoice ?? normalized.reserveChoice;
  const nextReservePrice =
    nextReserveChoice === 'without_reserve'
      ? null
      : patch.reservePrice !== undefined
      ? patch.reservePrice
      : normalized.reservePrice;

  const reserveChanged =
    patch.reservePrice !== undefined &&
    parsePositiveEuroAmount(patch.reservePrice) !== normalized.reservePrice;
  const orientativeChanged =
    patch.orientativePrice !== undefined &&
    patch.actorRole === 'admin' &&
    parsePositiveEuroAmount(patch.orientativePrice) !== normalized.orientativePrice;

  const nextHighReserveConfirmed =
    patch.reserveAboveOrientativeConfirmed !== undefined
      ? patch.reserveAboveOrientativeConfirmed
      : reserveChanged || orientativeChanged
      ? false
      : normalized.reserveAboveOrientativeConfirmed;

  const validation = validateAuctionPricing({
    orientativePrice: nextOrientative,
    reserveChoice: nextReserveChoice,
    hasReservePrice: nextReserveChoice === 'with_reserve',
    reservePrice: nextReservePrice,
    reserveAboveOrientativeConfirmed: nextHighReserveConfirmed,
    noReserveAccepted:
      patch.noReserveAccepted !== undefined
        ? patch.noReserveAccepted
        : normalized.noReserveAccepted,
    clientStartingPrice: patch.clientStartingPrice,
    isAuctionActive: normalized.isAuctionActive,
  });

  if (!validation.valid || !validation.data) {
    return { ok: false, errors: validation.errors };
  }

  return {
    ok: true,
    dossier: {
      ...normalized,
      orientativePrice: validation.data.orientativePrice,
      orientativePriceSource:
        patch.orientativePrice !== undefined && patch.actorRole === 'admin'
          ? 'shitbid_admin'
          : normalized.orientativePriceSource,
      startingPrice: validation.data.startingPrice,
      reserveChoice: validation.data.reserveChoice,
      hasReservePrice: validation.data.hasReservePrice,
      reservePrice: validation.data.reservePrice,
      reserveAboveOrientativeConfirmed:
        validation.data.reserveAboveOrientativeConfirmed,
      reserveAboveOrientativeConfirmedAt:
        validation.data.reserveAboveOrientativeConfirmed
          ? normalized.reserveAboveOrientativeConfirmedAt ?? new Date().toISOString()
          : null,
      noReserveAccepted: validation.data.noReserveAccepted,
    },
  };
}

/**
 * Intenta retirar el precio de reserva de un expediente.
 * Si la subasta ya está activa, queda estrictamente rechazado.
 */
export function attemptRemovePrivateReserve(
  dossier: PrivatePricingDossier,
  noReserveAccepted = true
):
  | { ok: true; dossier: PrivatePricingDossier }
  | { ok: false; errors: PricingValidationError[] } {
  return attemptUpdatePrivatePricing(dossier, {
    reserveChoice: 'without_reserve',
    reservePrice: null,
    noReserveAccepted,
  });
}

/**
 * Control de acceso a datos económicos privados:
 * Solo administradores autorizados o el vendedor propietario del expediente pueden consultar
 * la existencia e importe del precio de reserva.
 * Los compradores y visitantes reciben ACCESS_DENIED.
 */
export function readPrivatePricingDossier(
  dossier: PrivatePricingDossier,
  actor: AccessActor
): AccessResult<PrivatePricingDossier> {
  const normalized = normalizeLegacyPricingDossier(dossier);
  if (actor.role === 'admin') {
    return { allowed: true, data: normalized };
  }
  if (
    actor.role === 'seller' &&
    actor.email &&
    actor.email.trim().toLowerCase() === normalized.sellerEmail.trim().toLowerCase()
  ) {
    return { allowed: true, data: normalized };
  }
  return {
    allowed: false,
    code: 'ACCESS_DENIED',
    message:
      'Acceso denegado: el precio de reserva es estrictamente confidencial y no está disponible para compradores ni terceros.',
  };
}

/**
 * 5. COMPORTAMIENTO DE LA ADJUDICACIÓN
 * Evalúa el resultado al finalizar la subasta separando los 4 conceptos:
 * - orientativePrice (referencia independiente de SHITBID, NUNCA actúa como suelo)
 * - startingPrice (puja mínima inicial = 20 % orientativo)
 * - reservePrice (mínimo privado opcional del vendedor, jamás revelado en el resultado)
 * - finalPrice (puja más alta válida al cierre)
 */
export function evaluateAuctionOutcome(params: {
  orientativePrice?: number;
  startingPrice: number;
  hasReservePrice: boolean;
  reservePrice: number | null;
  highestBid: number | null;
}): AuctionOutcomeResult {
  const bid =
    params.highestBid !== null && Number.isFinite(params.highestBid)
      ? roundToEuroCents(params.highestBid)
      : null;

  if (bid === null || bid < roundToEuroCents(params.startingPrice)) {
    return {
      status: params.hasReservePrice ? 'reserve_not_met' : 'no_bids',
      awarded: false,
      reserveMet: params.hasReservePrice ? false : null,
      finalPrice: null,
      awardedAmount: null,
      reason: params.hasReservePrice
        ? 'La subasta ha finalizado sin alcanzar la reserva privada; no se adjudica el vehículo.'
        : 'La subasta ha finalizado sin pujas válidas sobre el precio de salida.',
    };
  }

  if (params.hasReservePrice) {
    const reserve =
      params.reservePrice !== null ? roundToEuroCents(params.reservePrice) : null;
    if (reserve === null || bid < reserve) {
      return {
        status: 'reserve_not_met',
        awarded: false,
        reserveMet: false,
        finalPrice: null,
        awardedAmount: null,
        reason:
          'La subasta ha finalizado sin alcanzar el precio de reserva privado y el vehículo no ha sido adjudicado.',
      };
    }

    return {
      status: 'awarded',
      awarded: true,
      reserveMet: true,
      finalPrice: bid,
      awardedAmount: bid,
      reason:
        'Reserva privada alcanzada: el vehículo queda adjudicado al mejor postor conforme a las condiciones de SHITBID.',
    };
  }

  // Subasta sin reserva: la ausencia de reserva nunca equivale al orientativo ni impone mínimo adicional.
  return {
    status: 'awarded',
    awarded: true,
    reserveMet: null,
    finalPrice: bid,
    awardedAmount: bid,
    reason:
      'Subasta sin reserva: adjudicada al mejor postor válido conforme a las condiciones aceptadas por el vendedor.',
  };
}

/**
 * Puente de integración limpio entre el futuro módulo de pujas y GESTIÓN DE ADJUDICACIÓN.
 * - Nunca inventa adjudicaciones ni genera expediente sin un cierre válido de subasta.
 * - Respeta las comisiones aprobadas de SHITBID (50 € comprador + 50 € vendedor).
 * - Nunca revela el importe de reserva cuando no se alcanza.
 */
export function evaluateAuctionClosureForAdjudication(
  input: AuctionClosureEventInput
): AuctionClosureEvaluation {
  const normalized = normalizeLegacyPricingDossier(input.dossier);

  if (input.auctionState === 'open') {
    return {
      canCreateAdjudication: false,
      closureReason: 'still_open',
      outcome: null,
      updatedDossier: normalized,
      reason:
        'La subasta sigue abierta: no se puede generar un expediente de adjudicación hasta su cierre definitivo.',
    };
  }

  if (input.auctionState === 'cancelled') {
    return {
      canCreateAdjudication: false,
      closureReason: 'cancelled',
      outcome: null,
      updatedDossier: normalized,
      reason:
        'La subasta fue cancelada: no procede generar un expediente de adjudicación.',
    };
  }

  const outcome = evaluateAuctionOutcome({
    orientativePrice: normalized.orientativePrice,
    startingPrice: normalized.startingPrice,
    hasReservePrice: normalized.hasReservePrice,
    reservePrice: normalized.reservePrice,
    highestBid: input.highestBid,
  });

  if (!outcome.awarded || outcome.finalPrice === null || !input.winningBidder) {
    const closureReason: Exclude<AuctionClosureReason, 'closed_awarded'> =
      outcome.status === 'reserve_not_met' ? 'reserve_not_met' : 'no_winner';
    return {
      canCreateAdjudication: false,
      closureReason,
      outcome,
      updatedDossier: {
        ...normalized,
        finalPrice: null,
      },
      reason: outcome.reason,
    };
  }

  const updatedDossier: PrivatePricingDossier = {
    ...normalized,
    finalPrice: outcome.finalPrice,
  };

  const resolvedVehicleId =
    input.vehicleId?.trim() || `VEH-${input.auctionId.replace(/[^A-Za-z0-9_-]/g, '')}`;
  const resolvedSellerId =
    input.sellerId?.trim() ||
    input.seller.sellerId?.trim() ||
    `USR-SELL-${input.seller.email.trim().toLowerCase()}`;
  const resolvedBuyerId =
    input.winningBidder.buyerId?.trim() ||
    `USR-BUY-${input.winningBidder.email.trim().toLowerCase()}`;
  const reserveOutcome: 'no_reserve' | 'reserve_met' = normalized.hasReservePrice
    ? 'reserve_met'
    : 'no_reserve';

  const adjudicationInput: AuctionClosureInput = {
    auctionId: input.auctionId,
    vehicleId: resolvedVehicleId,
    sellerId: resolvedSellerId,
    buyerId: resolvedBuyerId,
    caseId: input.caseId,
    state: 'closed_awarded',
    finalAuctionState: 'closed_awarded',
    reserveOutcome,
    finalPrice: outcome.finalPrice,
    awardedAt: input.closedAt,
    vehicle: input.vehicle,
    buyer: {
      fullName: input.winningBidder.fullName,
      email: input.winningBidder.email,
      phone: input.winningBidder.phone,
      commissionAmount: SHITBID_BUYER_COMMISSION_EUR,
      bankConcept: input.winningBidder.bankConcept,
    },
    seller: {
      fullName: input.seller.fullName,
      email: input.seller.email,
      phone: input.seller.phone,
      commissionAmount: SHITBID_SELLER_COMMISSION_EUR,
      bankConcept: input.seller.bankConcept,
    },
  };

  return {
    canCreateAdjudication: true,
    closureReason: 'closed_awarded',
    outcome,
    updatedDossier,
    adjudicationInput,
  };
}

/**
 * Elimina todos los campos privados de reserva, así como el precio orientativo SHITBID
 * y el precio de salida calculado (20 %), antes de exponer un borrador en vistas públicas
 * (portada, tarjetas, filtros, búsqueda, Match o ficha individual del vehículo).
 * Los cálculos internos conservan sus datos originales sin alteraciones.
 */
export function sanitizeDraftForPublicView(draft: PublishDraft): PublishDraft {
  return {
    ...draft,
    expectedPrice: '',
    orientativePrice: null,
    orientativePriceSource: undefined,
    calculatedStartingPrice: null,
    reserveChoice: undefined,
    hasReservePrice: false,
    reservePrice: '',
    reserveAboveOrientativeConfirmed: undefined,
    reserveAboveOrientativeConfirmedAt: undefined,
    noReserveAccepted: undefined,
    noReserveAcceptedAt: undefined,
  };
}

/**
 * Proyección pública de un vehículo para vistas y props de portada/listados/ficha individual:
 * conserva currentBid y finalPrice, y purga orientativePrice, startingPrice y cualquier dato de reserva.
 * Nota arquitectónica: en esta SPA sin backend los valores internos permanecen en el catálogo interno
 * y en los módulos de cálculo/publicación/revisión; en producción deberán servirse solo en backend privado.
 */
export function sanitizeVehicleForPublicView(vehicle: Vehicle): Vehicle {
  const {
    orientativePrice: _removedOrientativePrice,
    startingPrice: _removedStartingPrice,
    ...publicBase
  } = vehicle;

  return {
    ...publicBase,
    listingDraft: vehicle.listingDraft
      ? sanitizeDraftForPublicView(vehicle.listingDraft)
      : undefined,
  };
}
