import { PrivatePricingDossier, PublishDraft, Vehicle } from '../types';

export type { PrivatePricingDossier };

export const STARTING_PRICE_RATIO = 0.2;

export type PricingValidationErrorCode =
  | 'INVALID_EXPECTED_PRICE'
  | 'STARTING_PRICE_TAMPERED'
  | 'MISSING_RESERVE_CHOICE'
  | 'INVALID_RESERVE_PRICE'
  | 'RESERVE_NOT_ABOVE_STARTING_PRICE'
  | 'NO_RESERVE_ACK_REQUIRED'
  | 'AUCTION_ALREADY_ACTIVE';

export interface PricingValidationError {
  code: PricingValidationErrorCode;
  field: 'expectedPrice' | 'startingPrice' | 'reserveChoice' | 'reservePrice' | 'noReserveAccepted';
  message: string;
}

export interface ValidatedPricingConfiguration {
  expectedPrice: number;
  startingPrice: number;
  reserveChoice: 'with_reserve' | 'without_reserve';
  hasReservePrice: boolean;
  reservePrice: number | null;
  noReserveAccepted: boolean;
}

export interface PricingValidationResult {
  valid: boolean;
  errors: PricingValidationError[];
  data: ValidatedPricingConfiguration | null;
  computedStartingPrice: number | null;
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
  awardedAmount: number | null;
  reason: string;
}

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

  // Rechaza signos negativos o caracteres no numéricos inesperados
  if (/[^0-9.,]/.test(trimmed)) return null;

  // Normalizar formato español (coma decimal) o punto decimal simple
  let normalized = trimmed;
  if (trimmed.includes(',') && trimmed.includes('.')) {
    // Ej. "5.000,50" -> "5000.50"
    normalized = trimmed.replace(/\./g, '').replace(',', '.');
  } else if (trimmed.includes(',')) {
    // Asegurar como máximo una coma decimal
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
 * Regla uniforme SHITBID para todas las categorías (Usados/Seminuevos, Clásicos y Proyectos):
 * Precio de salida = 20 % del importe deseado por el vendedor, redondeado a céntimos de euro.
 * No depende de categoría, antigüedad, estado mecánico, estado documental ni precio de reserva.
 */
export function calculateStartingPrice(expectedPrice: number): number | null {
  if (!Number.isFinite(expectedPrice) || expectedPrice <= 0) return null;
  const expectedCents = Math.round(expectedPrice * 100);
  const startingCents = Math.round(expectedCents * STARTING_PRICE_RATIO);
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
 * Rechaza cualquier manipulación del precio de salida enviada desde el cliente.
 */
export function validateAuctionPricing(input: {
  expectedPrice: string | number | null | undefined;
  reserveChoice?: '' | 'with_reserve' | 'without_reserve';
  hasReservePrice?: boolean;
  reservePrice?: string | number | null | undefined;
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
        'La subasta ya está activa: el precio de salida y la reserva privada están bloqueados frente a modificaciones.',
    });
    return { valid: false, errors, data: null, computedStartingPrice: null };
  }

  const parsedExpected = parsePositiveEuroAmount(input.expectedPrice);
  const computedStartingPrice =
    parsedExpected !== null ? calculateStartingPrice(parsedExpected) : null;

  if (parsedExpected === null || computedStartingPrice === null) {
    errors.push({
      code: 'INVALID_EXPECTED_PRICE',
      field: 'expectedPrice',
      message:
        'Introduce un importe válido y mayor que 0 € para la cantidad que te gustaría obtener.',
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
          'El precio de salida no puede modificarse manualmente: debe ser exactamente el 20 % del importe deseado.',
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
        'Debes indicar si quieres establecer un precio mínimo privado (reserva) o subastar sin reserva.',
    });
  }

  let validatedReserve: number | null = null;
  let validatedNoReserveAck = false;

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
      parsedReserve <= computedStartingPrice
    ) {
      errors.push({
        code: 'RESERVE_NOT_ABOVE_STARTING_PRICE',
        field: 'reservePrice',
        message: `El precio de reserva debe ser superior al precio de salida calculado (${formatEuroAmount(computedStartingPrice)}).`,
      });
    } else {
      validatedReserve = parsedReserve;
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
    parsedExpected === null ||
    computedStartingPrice === null ||
    resolvedChoice === ''
  ) {
    return {
      valid: false,
      errors,
      data: null,
      computedStartingPrice,
    };
  }

  return {
    valid: true,
    errors: [],
    computedStartingPrice,
    data: {
      expectedPrice: parsedExpected,
      startingPrice: computedStartingPrice,
      reserveChoice: resolvedChoice,
      hasReservePrice: resolvedChoice === 'with_reserve',
      reservePrice: validatedReserve,
      noReserveAccepted: validatedNoReserveAck,
    },
  };
}

/**
 * Construye el expediente económico privado validado a partir del borrador.
 */
export function buildPrivatePricingDossier(params: {
  draft: PublishDraft;
  sellerEmail: string;
  clientStartingPrice?: number | null;
  nowIso?: string;
}):
  | { ok: true; dossier: PrivatePricingDossier }
  | { ok: false; errors: PricingValidationError[] } {
  const validation = validateAuctionPricing({
    expectedPrice: params.draft.expectedPrice,
    reserveChoice: params.draft.reserveChoice,
    hasReservePrice: params.draft.hasReservePrice,
    reservePrice: params.draft.reservePrice,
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
      expectedPrice: validation.data.expectedPrice,
      startingPrice: validation.data.startingPrice,
      reserveChoice: validation.data.reserveChoice,
      hasReservePrice: validation.data.hasReservePrice,
      reservePrice: validation.data.reservePrice,
      noReserveAccepted: validation.data.noReserveAccepted,
      noReserveAcceptedAt: validation.data.noReserveAccepted
        ? params.draft.noReserveAcceptedAt ?? now
        : null,
      sellerEmail: params.sellerEmail,
      category: params.draft.category ?? 'used',
      isAuctionActive: false,
      lockedAt: null,
    },
  };
}

/**
 * Bloquea el expediente económico al activarse la subasta para impedir modificaciones posteriores de la reserva.
 */
export function lockPricingDossierOnActivation(
  dossier: PrivatePricingDossier,
  nowIso?: string
): PrivatePricingDossier {
  if (dossier.isAuctionActive) return dossier;
  return {
    ...dossier,
    isAuctionActive: true,
    lockedAt: nowIso ?? new Date().toISOString(),
  };
}

/**
 * Intenta actualizar la reserva de un expediente, bloqueando cualquier cambio si la subasta ya está activa.
 */
export function attemptUpdatePrivatePricing(
  dossier: PrivatePricingDossier,
  patch: {
    expectedPrice?: string | number;
    reserveChoice?: 'with_reserve' | 'without_reserve';
    reservePrice?: string | number | null;
    noReserveAccepted?: boolean;
    clientStartingPrice?: number | null;
  }
):
  | { ok: true; dossier: PrivatePricingDossier }
  | { ok: false; errors: PricingValidationError[] } {
  const validation = validateAuctionPricing({
    expectedPrice: patch.expectedPrice ?? dossier.expectedPrice,
    reserveChoice: patch.reserveChoice ?? dossier.reserveChoice,
    hasReservePrice:
      patch.reserveChoice !== undefined
        ? patch.reserveChoice === 'with_reserve'
        : dossier.hasReservePrice,
    reservePrice:
      patch.reservePrice !== undefined ? patch.reservePrice : dossier.reservePrice,
    noReserveAccepted:
      patch.noReserveAccepted !== undefined
        ? patch.noReserveAccepted
        : dossier.noReserveAccepted,
    clientStartingPrice: patch.clientStartingPrice,
    isAuctionActive: dossier.isAuctionActive,
  });

  if (!validation.valid || !validation.data) {
    return { ok: false, errors: validation.errors };
  }

  return {
    ok: true,
    dossier: {
      ...dossier,
      expectedPrice: validation.data.expectedPrice,
      startingPrice: validation.data.startingPrice,
      reserveChoice: validation.data.reserveChoice,
      hasReservePrice: validation.data.hasReservePrice,
      reservePrice: validation.data.reservePrice,
      noReserveAccepted: validation.data.noReserveAccepted,
    },
  };
}

/**
 * Control de acceso a datos económicos privados:
 * Solo administradores autorizados o el vendedor propietario del expediente pueden consultar
 * expectedPrice, existencia/importe de reserva y aceptación sin reserva.
 * Los compradores y visitantes reciben ACCESS_DENIED.
 */
export function readPrivatePricingDossier(
  dossier: PrivatePricingDossier,
  actor: AccessActor
): AccessResult<PrivatePricingDossier> {
  if (actor.role === 'admin') {
    return { allowed: true, data: dossier };
  }
  if (
    actor.role === 'seller' &&
    actor.email &&
    actor.email.trim().toLowerCase() === dossier.sellerEmail.trim().toLowerCase()
  ) {
    return { allowed: true, data: dossier };
  }
  return {
    allowed: false,
    code: 'ACCESS_DENIED',
    message:
      'Acceso denegado: los datos económicos privados del vendedor y la reserva no están disponibles para compradores.',
  };
}

/**
 * Evalúa el resultado al finalizar la subasta sin revelar nunca el importe de reserva ni usar
 * el importe deseado por el vendedor como suelo oculto.
 */
export function evaluateAuctionOutcome(params: {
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
      awardedAmount: null,
      reason: params.hasReservePrice
        ? 'La subasta ha finalizado sin alcanzar la reserva privada; no se adjudica como venta cerrada.'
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
        awardedAmount: null,
        reason:
          'La puja más alta no ha alcanzado la reserva privada; la subasta queda como reserva no alcanzada y no se adjudica automáticamente.',
      };
    }

    return {
      status: 'awarded',
      awarded: true,
      reserveMet: true,
      awardedAmount: bid,
      reason:
        'Reserva privada alcanzada: la subasta se adjudica a la puja ganadora conforme a las reglas generales de SHITBID.',
    };
  }

  // Subasta sin reserva: adjudicación directa a la puja ganadora, sin umbral mínimo adicional
  return {
    status: 'awarded',
    awarded: true,
    reserveMet: null,
    awardedAmount: bid,
    reason:
      'Subasta sin reserva: adjudicada al mejor postor conforme a las reglas generales de SHITBID.',
  };
}

/**
 * Elimina todos los campos económicos privados de un borrador antes de exponerlo en vistas públicas
 * (portada, tarjetas, filtros, búsqueda, ficha pública del vehículo o respuestas para compradores).
 */
export function sanitizeDraftForPublicView(draft: PublishDraft): PublishDraft {
  return {
    ...draft,
    expectedPrice: '',
    reserveChoice: undefined,
    hasReservePrice: false,
    reservePrice: '',
    noReserveAccepted: undefined,
    noReserveAcceptedAt: undefined,
  };
}

/**
 * Proyección pública segura de un vehículo para compradores:
 * solo conserva startingPrice / currentBid y purga cualquier dato económico privado del expediente.
 */
export function sanitizeVehicleForPublicView(vehicle: Vehicle): Vehicle {
  return {
    ...vehicle,
    listingDraft: vehicle.listingDraft
      ? sanitizeDraftForPublicView(vehicle.listingDraft)
      : undefined,
  };
}
