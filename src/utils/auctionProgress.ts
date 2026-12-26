import { DemoUser, Vehicle, VerificationStatus } from '../types';

export const STORAGE_AUCTION_SCHEDULES_KEY = 'shitbid_proto_auction_schedules_v1';
export const AUCTION_END_TIME_UPDATE_EVENT = 'shitbid:authoritative-auction-end-update';

/** Duración estándar de referencia de las subastas SHITBID (5 días = 120 horas) */
export const DEFAULT_AUCTION_DURATION_SECONDS = 5 * 86400;

/** Umbrales reales prioritarios por tiempo restante */
export const PHASE_4_REMAINING_THRESHOLD_SECONDS = 24 * 3600;
export const PHASE_5_REMAINING_THRESHOLD_SECONDS = 3 * 3600;

export type AuctionPhaseId = 1 | 2 | 3 | 4 | 5 | 'upcoming' | 'ended';

export interface AuctionScheduleRecord {
  vehicleId: string;
  startAtMs: number;
  initialEndAtMs: number;
  effectiveEndAtMs: number;
  extensionCount: number;
  lastUpdatedAtMs: number;
}

export type AuctionScheduleMap = Record<string, AuctionScheduleRecord>;

export interface AuctionProgressSnapshot {
  phaseId: AuctionPhaseId;
  message: string;
  progressPercent: number;
  remainingSeconds: number;
  isUpcoming: boolean;
  isEnded: boolean;
  /** Clases visuales sincronizadas con el color exacto de la fase */
  timerPillClass: string;
  timerIconClass: string;
  messageTextClass: string;
  markerBgClass: string;
  finTextClass: string;
}

export interface AuthoritativeEndTimeUpdate {
  vehicleId: string;
  newEffectiveEndAtMs: number;
  /** Solo las pujas confirmadas como válidas por un motor autoritativo pueden ampliar el cierre */
  bidAccepted: boolean;
}

export interface AuthoritativeEndTimeUpdateResult {
  updated: boolean;
  map: AuctionScheduleMap;
  reason?:
    | 'bid_not_accepted'
    | 'schedule_not_found'
    | 'auction_already_ended'
    | 'invalid_end_time'
    | 'not_extended';
}

export interface BidAccessDecision {
  allowed: boolean;
  status:
    | 'requires_auth'
    | 'requires_verification'
    | 'auction_unavailable'
    | 'ready_for_individual_bid_page';
  vehicleId: string;
  verificationStatus?: VerificationStatus;
  unavailableReason?: 'upcoming' | 'ended';
  /** Contrato preparado para conectar la futura página individual de puja */
  preparedTarget?: {
    targetKind: 'individual_vehicle_bid_page';
    vehicleId: string;
  };
}

/**
 * Carga del almacenamiento local las fechas de inicio y cierre efectivo de subastas,
 * permitiendo conservar actualizaciones de cierre efectivo tras recargar la aplicación.
 */
export function loadPersistedAuctionSchedules(): AuctionScheduleMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_AUCTION_SCHEDULES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const clean: AuctionScheduleMap = {};
    for (const [vehicleId, entry] of Object.entries(parsed)) {
      if (!entry || typeof entry !== 'object') continue;
      const rec = entry as Partial<AuctionScheduleRecord>;
      if (
        typeof rec.startAtMs === 'number' &&
        Number.isFinite(rec.startAtMs) &&
        typeof rec.effectiveEndAtMs === 'number' &&
        Number.isFinite(rec.effectiveEndAtMs) &&
        rec.effectiveEndAtMs > rec.startAtMs
      ) {
        clean[vehicleId] = {
          vehicleId,
          startAtMs: rec.startAtMs,
          initialEndAtMs:
            typeof rec.initialEndAtMs === 'number' &&
            Number.isFinite(rec.initialEndAtMs) &&
            rec.initialEndAtMs > rec.startAtMs
              ? rec.initialEndAtMs
              : rec.effectiveEndAtMs,
          effectiveEndAtMs: rec.effectiveEndAtMs,
          extensionCount:
            typeof rec.extensionCount === 'number' && rec.extensionCount >= 0
              ? Math.floor(rec.extensionCount)
              : 0,
          lastUpdatedAtMs:
            typeof rec.lastUpdatedAtMs === 'number' && Number.isFinite(rec.lastUpdatedAtMs)
              ? rec.lastUpdatedAtMs
              : rec.startAtMs,
        };
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function savePersistedAuctionSchedules(map: AuctionScheduleMap): {
  ok: boolean;
  error: string | null;
} {
  try {
    window.localStorage.setItem(STORAGE_AUCTION_SCHEDULES_KEY, JSON.stringify(map));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: 'No se pudo persistir el calendario de subastas en el almacenamiento local.',
    };
  }
}

/**
 * Construye el calendario real por vehículo a partir del catálogo oficial,
 * conservando cualquier cierre efectivo persistido que aún siga vigente o finalizado.
 */
export function buildInitialAuctionSchedules(
  vehicles: Vehicle[],
  nowMs: number,
  persistedMap: AuctionScheduleMap = {}
): AuctionScheduleMap {
  const result: AuctionScheduleMap = {};

  for (const vehicle of vehicles) {
    const existing = persistedMap[vehicle.id];
    // Conservar fechas reales persistidas si pertenecen al mismo vehículo y son coherentes
    if (
      existing &&
      existing.effectiveEndAtMs > existing.startAtMs &&
      (vehicle.auctionStatus === 'upcoming' ||
        existing.effectiveEndAtMs > nowMs ||
        existing.extensionCount > 0)
    ) {
      result[vehicle.id] = existing;
      continue;
    }

    if (vehicle.auctionStatus === 'upcoming') {
      const startsInMs = Math.max(0, vehicle.startsInSeconds ?? 0) * 1000;
      const durationMs =
        Math.max(60, vehicle.initialRemainingSeconds || DEFAULT_AUCTION_DURATION_SECONDS) * 1000;
      const startAtMs = nowMs + startsInMs;
      const endAtMs = startAtMs + durationMs;
      result[vehicle.id] = {
        vehicleId: vehicle.id,
        startAtMs,
        initialEndAtMs: endAtMs,
        effectiveEndAtMs: endAtMs,
        extensionCount: 0,
        lastUpdatedAtMs: nowMs,
      };
      continue;
    }

    const remainingMs = Math.max(0, vehicle.initialRemainingSeconds) * 1000;
    const totalDurationMs =
      Math.max(DEFAULT_AUCTION_DURATION_SECONDS, vehicle.initialRemainingSeconds) * 1000;
    const endAtMs = nowMs + remainingMs;
    const startAtMs = endAtMs - totalDurationMs;

    result[vehicle.id] = {
      vehicleId: vehicle.id,
      startAtMs,
      initialEndAtMs: endAtMs,
      effectiveEndAtMs: endAtMs,
      extensionCount: 0,
      lastUpdatedAtMs: nowMs,
    };
  }

  return result;
}

/**
 * Calcula los segundos restantes reales para todo el catálogo a partir de las fechas efectivas.
 */
export function deriveRemainingSecondsMap(
  vehicles: Vehicle[],
  schedules: AuctionScheduleMap,
  nowMs: number
): Record<string, number> {
  const map: Record<string, number> = {};
  for (const vehicle of vehicles) {
    const schedule = schedules[vehicle.id];
    if (!schedule) {
      map[vehicle.id] =
        vehicle.auctionStatus === 'upcoming'
          ? vehicle.startsInSeconds ?? vehicle.initialRemainingSeconds
          : vehicle.initialRemainingSeconds;
      continue;
    }

    if (vehicle.auctionStatus === 'upcoming' && nowMs < schedule.startAtMs) {
      map[vehicle.id] = Math.max(0, Math.ceil((schedule.startAtMs - nowMs) / 1000));
    } else {
      map[vehicle.id] = Math.max(0, Math.ceil((schedule.effectiveEndAtMs - nowMs) / 1000));
    }
  }
  return map;
}

/**
 * Aplica únicamente una actualización autoritativa de fecha de cierre efectiva
 * (procedente de una puja aceptada por el motor de subastas).
 *
 * Reglas estrictas:
 * - Nunca amplía por pujas rechazadas o no confirmadas (bidAccepted === false).
 * - Nunca inventa duraciones de ampliación: usa exactamente newEffectiveEndAtMs.
 * - Nunca reabre una subasta ya finalizada (nowMs >= effectiveEndAtMs).
 * - Nunca retrocede la fecha de cierre efectivo.
 */
export function applyAuthoritativeAuctionEndTimeUpdate(
  schedules: AuctionScheduleMap,
  update: AuthoritativeEndTimeUpdate,
  nowMs: number
): AuthoritativeEndTimeUpdateResult {
  if (!update.bidAccepted) {
    return { updated: false, map: schedules, reason: 'bid_not_accepted' };
  }

  const current = schedules[update.vehicleId];
  if (!current) {
    return { updated: false, map: schedules, reason: 'schedule_not_found' };
  }

  if (nowMs >= current.effectiveEndAtMs) {
    return { updated: false, map: schedules, reason: 'auction_already_ended' };
  }

  if (
    !Number.isFinite(update.newEffectiveEndAtMs) ||
    update.newEffectiveEndAtMs <= current.startAtMs
  ) {
    return { updated: false, map: schedules, reason: 'invalid_end_time' };
  }

  if (update.newEffectiveEndAtMs <= current.effectiveEndAtMs) {
    return { updated: false, map: schedules, reason: 'not_extended' };
  }

  return {
    updated: true,
    map: {
      ...schedules,
      [update.vehicleId]: {
        ...current,
        effectiveEndAtMs: update.newEffectiveEndAtMs,
        extensionCount: current.extensionCount + 1,
        lastUpdatedAtMs: nowMs,
      },
    },
  };
}

/**
 * Calcula el progreso real (0–100 %) y la fase activa de una subasta según sus fechas reales.
 *
 * Fórmula obligatoria:
 *   progreso = (ahora - fechaInicio) / (fechaCierreEfectiva - fechaInicio)
 *
 * Prioridad obligatoria de estados:
 *   1. Si quedan <= 3 horas reales -> FASE 5 («¡Cierra pronto!», rojo).
 *   2. Si quedan > 3 horas y <= 24 horas reales -> FASE 4 («¡Últimas 24 horas!», naranja).
 *   3. En los demás casos, según el porcentaje transcurrido:
 *      - 0 % a 24 %  -> FASE 1 («¡La puja ha comenzado!», verde).
 *      - 25 % a 49 % -> FASE 2 («¡La subasta sigue en marcha!», verde amarillento).
 *      - 50 % a 74 % (y restantes con > 24 h) -> FASE 3 («¡Mitad de subasta!», amarillo).
 */
export function computeAuctionProgressSnapshot(params: {
  startAtMs: number;
  effectiveEndAtMs: number;
  nowMs: number;
  auctionStatus?: 'live' | 'upcoming';
}): AuctionProgressSnapshot {
  const { startAtMs, effectiveEndAtMs, nowMs, auctionStatus = 'live' } = params;

  if (auctionStatus === 'upcoming' && nowMs < startAtMs) {
    const startsInSeconds = Math.max(0, Math.ceil((startAtMs - nowMs) / 1000));
    return {
      phaseId: 'upcoming',
      message: 'Próximamente',
      progressPercent: 0,
      remainingSeconds: startsInSeconds,
      isUpcoming: true,
      isEnded: false,
      timerPillClass: 'bg-[#F3F5F7] border border-black/[0.08] text-[#3F4750]',
      timerIconClass: 'text-[#525A62]',
      messageTextClass: 'text-[#525A62]',
      markerBgClass: 'bg-[#64748B]',
      finTextClass: 'text-[#5B636B]',
    };
  }

  const totalMs = Math.max(1, effectiveEndAtMs - startAtMs);
  const remainingMs = Math.max(0, effectiveEndAtMs - nowMs);
  const remainingSeconds = Math.ceil(remainingMs / 1000);

  if (remainingMs <= 0) {
    return {
      phaseId: 'ended',
      message: 'Subasta finalizada',
      progressPercent: 100,
      remainingSeconds: 0,
      isUpcoming: false,
      isEnded: true,
      timerPillClass: 'bg-[#F3F4F6] border border-black/[0.1] text-[#374151]',
      timerIconClass: 'text-[#6B7280]',
      messageTextClass: 'text-[#4B5563]',
      markerBgClass: 'bg-[#6B7280]',
      finTextClass: 'text-[#374151]',
    };
  }

  const rawRatio = (nowMs - startAtMs) / totalMs;
  const progressPercent = Math.max(0, Math.min(100, rawRatio * 100));

  // Prioridad 1: <= 3 horas reales -> FASE 5 (Rojo)
  if (remainingSeconds <= PHASE_5_REMAINING_THRESHOLD_SECONDS) {
    return {
      phaseId: 5,
      message: '¡Cierra pronto!',
      progressPercent,
      remainingSeconds,
      isUpcoming: false,
      isEnded: false,
      timerPillClass: 'bg-[#FEE2E2]/85 border border-[#DC2626]/30 text-[#B91C1C]',
      timerIconClass: 'text-[#DC2626]',
      messageTextClass: 'text-[#DC2626]',
      markerBgClass: 'bg-[#DC2626]',
      finTextClass: 'text-[#DC2626]',
    };
  }

  // Prioridad 2: > 3 horas y <= 24 horas reales -> FASE 4 (Naranja)
  if (remainingSeconds <= PHASE_4_REMAINING_THRESHOLD_SECONDS) {
    return {
      phaseId: 4,
      message: '¡Últimas 24 horas!',
      progressPercent,
      remainingSeconds,
      isUpcoming: false,
      isEnded: false,
      timerPillClass: 'bg-[#FFEDD5]/90 border border-[#EA580C]/30 text-[#C2410C]',
      timerIconClass: 'text-[#EA580C]',
      messageTextClass: 'text-[#EA580C]',
      markerBgClass: 'bg-[#F97316]',
      finTextClass: 'text-[#C2410C]',
    };
  }

  // Prioridad 3: Resto de casos según porcentaje transcurrido (0-24 %, 25-49 %, 50-74 %+)
  if (progressPercent < 25) {
    return {
      phaseId: 1,
      message: '¡La puja ha comenzado!',
      progressPercent,
      remainingSeconds,
      isUpcoming: false,
      isEnded: false,
      timerPillClass: 'bg-[#DCFCE7]/90 border border-[#16A34A]/30 text-[#15803D]',
      timerIconClass: 'text-[#16A34A]',
      messageTextClass: 'text-[#16A34A]',
      markerBgClass: 'bg-[#22C55E]',
      finTextClass: 'text-[#5B636B]',
    };
  }

  if (progressPercent < 50) {
    return {
      phaseId: 2,
      message: '¡La subasta sigue en marcha!',
      progressPercent,
      remainingSeconds,
      isUpcoming: false,
      isEnded: false,
      timerPillClass: 'bg-[#ECFCCB]/95 border border-[#65A30D]/30 text-[#4D7C0F]',
      timerIconClass: 'text-[#65A30D]',
      messageTextClass: 'text-[#65A30D]',
      markerBgClass: 'bg-[#84CC16]',
      finTextClass: 'text-[#5B636B]',
    };
  }

  return {
    phaseId: 3,
    message: '¡Mitad de subasta!',
    progressPercent,
    remainingSeconds,
    isUpcoming: false,
    isEnded: false,
    timerPillClass: 'bg-[#FEF9C3]/95 border border-[#CA8A04]/30 text-[#A16207]',
    timerIconClass: 'text-[#CA8A04]',
    messageTextClass: 'text-[#CA8A04]',
    markerBgClass: 'bg-[#EAB308]',
    finTextClass: 'text-[#5B636B]',
  };
}

/**
 * Evalúa el control de acceso obligatorio para el botón PUJAR de cada ficha:
 * 1. La subasta debe estar activa (ni próximamente ni finalizada).
 * 2. Debe existir sesión iniciada.
 * 3. La verificación de identidad debe estar aprobada ('verified').
 *
 * Nunca marca automáticamente al usuario como verificado ni inventa rutas inexistentes.
 */
export function evaluateBidAccess(params: {
  user: DemoUser | null;
  vehicle: Pick<Vehicle, 'id' | 'auctionStatus'>;
  remainingSeconds: number;
}): BidAccessDecision {
  const { user, vehicle, remainingSeconds } = params;

  if (vehicle.auctionStatus === 'upcoming') {
    return {
      allowed: false,
      status: 'auction_unavailable',
      vehicleId: vehicle.id,
      unavailableReason: 'upcoming',
    };
  }

  if (!Number.isFinite(remainingSeconds) || remainingSeconds <= 0) {
    return {
      allowed: false,
      status: 'auction_unavailable',
      vehicleId: vehicle.id,
      unavailableReason: 'ended',
    };
  }

  if (!user) {
    return {
      allowed: false,
      status: 'requires_auth',
      vehicleId: vehicle.id,
    };
  }

  if (user.verificationStatus !== 'verified') {
    return {
      allowed: false,
      status: 'requires_verification',
      vehicleId: vehicle.id,
      verificationStatus: user.verificationStatus,
    };
  }

  return {
    allowed: true,
    status: 'ready_for_individual_bid_page',
    vehicleId: vehicle.id,
    verificationStatus: user.verificationStatus,
    preparedTarget: {
      targetKind: 'individual_vehicle_bid_page',
      vehicleId: vehicle.id,
    },
  };
}
