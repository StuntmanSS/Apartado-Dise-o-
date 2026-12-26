import { Vehicle } from '../types';
import { formatMileageNumber } from './listingFormatters';

export const STORAGE_FAVORITES_KEY = 'shitbid_proto_favorites_v1';
export const STORAGE_MATCH_REJECTED_KEY = 'shitbid_proto_match_rejected_v1';

export type FavoritesByUserMap = Record<string, string[]>;
export type RejectedByUserMap = Record<string, string[]>;

export interface UserMatchFavoritesState {
  favoritesByUser: FavoritesByUserMap;
  rejectedByUser: RejectedByUserMap;
}

export type MatchDecisionType = 'like' | 'reject';

export interface MatchVehicleDisplayMeta {
  title: string;
  year: string | null;
  mileageLabel: string | null;
  location: string | null;
  bidCount: number;
  hasBidCount: boolean;
  primaryPhotoUrl: string;
  primaryPhotoAlt: string;
}

export interface MatchQueueSummary {
  /** Vehículos reales del catálogo actualmente elegibles para subasta activa */
  eligibleVehicles: Vehicle[];
  /** Cola filtrada para este usuario (sin favoritos previos ni rechazados previos) */
  queue: Vehicle[];
  /** Estado semántico exacto de la vista */
  emptyKind: 'none' | 'no_catalog_available' | 'all_discovered';
}

export function normalizeUserKey(email: string | null | undefined): string {
  return (email ?? '').trim().toLowerCase();
}

/**
 * Carga del almacenamiento local del navegador el mapa privado de vehículos rechazados por usuario.
 * Limitación conocida del prototipo SPA: no existe sincronización entre dispositivos ni backend.
 */
export function loadRejectedByUserMap(): {
  map: RejectedByUserMap;
  error: string | null;
} {
  try {
    const raw = window.localStorage.getItem(STORAGE_MATCH_REJECTED_KEY);
    if (!raw) return { map: {}, error: null };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { map: {}, error: null };
    }
    const clean: RejectedByUserMap = {};
    for (const [key, value] of Object.entries(parsed)) {
      const normKey = normalizeUserKey(key);
      if (!normKey || !Array.isArray(value)) continue;
      clean[normKey] = Array.from(
        new Set(value.filter((id): id is string => typeof id === 'string' && id.trim().length > 0))
      );
    }
    return { map: clean, error: null };
  } catch {
    return {
      map: {},
      error:
        'No se pudo leer el historial local de descartes del navegador. Continuamos en memoria para esta sesión.',
    };
  }
}

export function saveRejectedByUserMap(map: RejectedByUserMap): {
  ok: boolean;
  error: string | null;
} {
  try {
    window.localStorage.setItem(STORAGE_MATCH_REJECTED_KEY, JSON.stringify(map));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error:
        'No se pudo guardar el descarte en el almacenamiento local del navegador. Tu decisión sigue activa en esta sesión.',
    };
  }
}

export function getUserRejectedIds(
  map: RejectedByUserMap,
  userEmail: string | null | undefined
): string[] {
  const key = normalizeUserKey(userEmail);
  if (!key) return [];
  return map[key] ?? [];
}

export function addUserRejectedId(
  map: RejectedByUserMap,
  userEmail: string,
  vehicleId: string
): RejectedByUserMap {
  const key = normalizeUserKey(userEmail);
  const cleanVehicleId = vehicleId.trim();
  if (!key || !cleanVehicleId) return map;
  const current = map[key] ?? [];
  if (current.includes(cleanVehicleId)) return map;
  return {
    ...map,
    [key]: [...current, cleanVehicleId],
  };
}

export function removeUserRejectedId(
  map: RejectedByUserMap,
  userEmail: string,
  vehicleId: string
): RejectedByUserMap {
  const key = normalizeUserKey(userEmail);
  const cleanVehicleId = vehicleId.trim();
  if (!key || !cleanVehicleId) return map;
  const current = map[key];
  if (!current || !current.includes(cleanVehicleId)) return map;
  return {
    ...map,
    [key]: current.filter((id) => id !== cleanVehicleId),
  };
}

/**
 * Carga del almacenamiento local el mapa privado de favoritos por usuario.
 * Mantiene compatibilidad automática con el formato legado plano string[].
 */
export function loadFavoritesByUserMap(
  legacyOwnerEmail?: string | null
): FavoritesByUserMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_FAVORITES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);

    // Migración transparente del formato legado (array plano) al usuario activo/demo
    if (Array.isArray(parsed)) {
      const cleaned = Array.from(
        new Set(
          parsed.filter(
            (id): id is string => typeof id === 'string' && id.trim().length > 0
          )
        )
      );
      const ownerKey = normalizeUserKey(legacyOwnerEmail);
      if (!ownerKey || cleaned.length === 0) return {};
      return { [ownerKey]: cleaned };
    }

    if (!parsed || typeof parsed !== 'object') {
      return {};
    }

    const clean: FavoritesByUserMap = {};
    for (const [key, value] of Object.entries(parsed)) {
      const normKey = normalizeUserKey(key);
      if (!normKey || !Array.isArray(value)) continue;
      clean[normKey] = Array.from(
        new Set(
          value.filter(
            (id): id is string => typeof id === 'string' && id.trim().length > 0
          )
        )
      );
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveFavoritesByUserMap(map: FavoritesByUserMap): {
  ok: boolean;
  error: string | null;
} {
  try {
    window.localStorage.setItem(STORAGE_FAVORITES_KEY, JSON.stringify(map));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error:
        'No se pudo guardar el favorito en el almacenamiento local del navegador. Permanece guardado en esta sesión.',
    };
  }
}

export function getUserFavoriteIds(
  map: FavoritesByUserMap,
  userEmail: string | null | undefined
): string[] {
  const key = normalizeUserKey(userEmail);
  if (!key) return [];
  return map[key] ?? [];
}

/**
 * Sincronización central al añadir un vehículo a Favoritos desde cualquier pantalla
 * (Principal, Favoritos, Ficha de vehículo, Match o intención post-login):
 * - Añade el vehículo a los favoritos del usuario sin duplicados.
 * - Elimina cualquier rechazo previo en Match de ese mismo vehículo para ese usuario.
 * - No modifica ningún otro usuario.
 */
export function addVehicleToUserFavoritesSynced(
  state: UserMatchFavoritesState,
  userEmail: string,
  vehicleId: string
): UserMatchFavoritesState {
  const key = normalizeUserKey(userEmail);
  const cleanVehicleId = vehicleId.trim();
  if (!key || !cleanVehicleId) return state;

  const currentFavs = state.favoritesByUser[key] ?? [];
  const nextFavoritesByUser: FavoritesByUserMap = currentFavs.includes(cleanVehicleId)
    ? state.favoritesByUser
    : {
        ...state.favoritesByUser,
        [key]: [...currentFavs, cleanVehicleId],
      };

  const nextRejectedByUser = removeUserRejectedId(
    state.rejectedByUser,
    key,
    cleanVehicleId
  );

  return {
    favoritesByUser: nextFavoritesByUser,
    rejectedByUser: nextRejectedByUser,
  };
}

/**
 * Sincronización central al eliminar un vehículo de Favoritos desde cualquier pantalla
 * (Principal, Favoritos o Ficha de vehículo):
 * - Elimina el vehículo de los favoritos del usuario.
 * - Garantiza que no quede un rechazo previo obsoleto que le impida volver a Match
 *   si sigue cumpliendo todos los criterios de elegibilidad.
 * - No modifica ningún otro usuario.
 */
export function removeVehicleFromUserFavoritesSynced(
  state: UserMatchFavoritesState,
  userEmail: string,
  vehicleId: string
): UserMatchFavoritesState {
  const key = normalizeUserKey(userEmail);
  const cleanVehicleId = vehicleId.trim();
  if (!key || !cleanVehicleId) return state;

  const currentFavs = state.favoritesByUser[key];
  const nextFavoritesByUser: FavoritesByUserMap =
    currentFavs && currentFavs.includes(cleanVehicleId)
      ? {
          ...state.favoritesByUser,
          [key]: currentFavs.filter((id) => id !== cleanVehicleId),
        }
      : state.favoritesByUser;

  const nextRejectedByUser = removeUserRejectedId(
    state.rejectedByUser,
    key,
    cleanVehicleId
  );

  return {
    favoritesByUser: nextFavoritesByUser,
    rejectedByUser: nextRejectedByUser,
  };
}

/**
 * Alterna el estado de favorito de un vehículo para un usuario autenticado,
 * manteniendo sincronizados Favoritos y Rechazados de Match.
 */
export function toggleVehicleUserFavoriteSynced(
  state: UserMatchFavoritesState,
  userEmail: string,
  vehicleId: string
): {
  nextState: UserMatchFavoritesState;
  action: 'added' | 'removed' | 'noop';
} {
  const key = normalizeUserKey(userEmail);
  const cleanVehicleId = vehicleId.trim();
  if (!key || !cleanVehicleId) {
    return { nextState: state, action: 'noop' };
  }

  const currentFavs = state.favoritesByUser[key] ?? [];
  if (currentFavs.includes(cleanVehicleId)) {
    return {
      nextState: removeVehicleFromUserFavoritesSynced(state, key, cleanVehicleId),
      action: 'removed',
    };
  }

  return {
    nextState: addVehicleToUserFavoritesSynced(state, key, cleanVehicleId),
    action: 'added',
  };
}

/**
 * Registra el rechazo de un vehículo en Match para un usuario autenticado,
 * manteniendo separación estricta entre usuarios y evitando duplicados.
 */
export function rejectVehicleInMatchSynced(
  state: UserMatchFavoritesState,
  userEmail: string,
  vehicleId: string
): UserMatchFavoritesState {
  const key = normalizeUserKey(userEmail);
  const cleanVehicleId = vehicleId.trim();
  if (!key || !cleanVehicleId) return state;

  const currentFavs = state.favoritesByUser[key];
  const nextFavoritesByUser: FavoritesByUserMap =
    currentFavs && currentFavs.includes(cleanVehicleId)
      ? {
          ...state.favoritesByUser,
          [key]: currentFavs.filter((id) => id !== cleanVehicleId),
        }
      : state.favoritesByUser;

  const nextRejectedByUser = addUserRejectedId(
    state.rejectedByUser,
    key,
    cleanVehicleId
  );

  return {
    favoritesByUser: nextFavoritesByUser,
    rejectedByUser: nextRejectedByUser,
  };
}

/**
 * Evalúa si un vehículo del catálogo real de SHITBID cumple TODAS las condiciones
 * para participar en una subasta activa y aparecer en «Descubre tu próximo match».
 *
 * Excluye explícitamente:
 * - Subastas no activas (p. ej. 'upcoming', retiradas, borrador o sin publicar).
 * - Subastas finalizadas (tiempo restante <= 0).
 * - Vehículos ya adjudicados (con finalPrice o presentes en expedientes de adjudicación).
 * - Registros incompletos sin identificador o fotografía real.
 */
export function isVehicleEligibleForMatchDiscovery(
  vehicle: Vehicle,
  remainingByVehicle: Record<string, number>,
  adjudicatedKeys?: ReadonlySet<string>
): boolean {
  if (!vehicle || !vehicle.id?.trim() || !vehicle.name?.trim() || !vehicle.imageUrl?.trim()) {
    return false;
  }

  // Solo subastas activas en directo (excluye 'upcoming' o cualquier estado no activo)
  if (vehicle.auctionStatus && vehicle.auctionStatus !== 'live') {
    return false;
  }

  // Excluir vehículos ya adjudicados por precio final definitivo
  if (typeof vehicle.finalPrice === 'number' && vehicle.finalPrice > 0) {
    return false;
  }

  // Excluir si el vehículo o código de subasta figura en un expediente de adjudicación activo/cerrado
  if (adjudicatedKeys && adjudicatedKeys.size > 0) {
    if (
      adjudicatedKeys.has(vehicle.id.trim().toLowerCase()) ||
      (vehicle.auctionCode &&
        adjudicatedKeys.has(vehicle.auctionCode.trim().toLowerCase()))
    ) {
      return false;
    }
  }

  // Tiempo restante real > 0 (si llega a 0, la subasta ha finalizado)
  const remainingSeconds =
    vehicle.id in remainingByVehicle
      ? remainingByVehicle[vehicle.id]
      : vehicle.initialRemainingSeconds;

  if (!Number.isFinite(remainingSeconds) || remainingSeconds <= 0) {
    return false;
  }

  return true;
}

/**
 * Construye la cola personalizada de descubrimiento a partir del catálogo real de SHITBID.
 * - Excluye vehículos no disponibles o finalizados.
 * - Excluye vehículos ya guardados en favoritos del usuario.
 * - Excluye vehículos ya rechazados por este usuario.
 * - Garantiza que nunca aparezcan duplicados.
 */
export function buildMatchDiscoveryQueue(params: {
  catalogVehicles: Vehicle[];
  remainingByVehicle: Record<string, number>;
  favoriteIds: string[];
  rejectedIds: string[];
  adjudicatedKeys?: ReadonlySet<string>;
}): MatchQueueSummary {
  const seenIds = new Set<string>();
  const favoriteSet = new Set(params.favoriteIds);
  const rejectedSet = new Set(params.rejectedIds);

  const eligibleVehicles: Vehicle[] = [];
  const queue: Vehicle[] = [];

  for (const vehicle of params.catalogVehicles) {
    if (!vehicle?.id || seenIds.has(vehicle.id)) continue;
    seenIds.add(vehicle.id);

    if (
      !isVehicleEligibleForMatchDiscovery(
        vehicle,
        params.remainingByVehicle,
        params.adjudicatedKeys
      )
    ) {
      continue;
    }

    eligibleVehicles.push(vehicle);

    if (!favoriteSet.has(vehicle.id) && !rejectedSet.has(vehicle.id)) {
      queue.push(vehicle);
    }
  }

  if (eligibleVehicles.length === 0) {
    return {
      eligibleVehicles,
      queue: [],
      emptyKind: 'no_catalog_available',
    };
  }

  if (queue.length === 0) {
    return {
      eligibleVehicles,
      queue: [],
      emptyKind: 'all_discovered',
    };
  }

  return {
    eligibleVehicles,
    queue,
    emptyKind: 'none',
  };
}

/**
 * Extrae únicamente metadatos públicos reales del vehículo para la tarjeta de descubrimiento.
 * Nunca lee ni expone precios de reserva privados ni expectativas económicas del vendedor.
 */
export function extractMatchVehicleDisplayMeta(
  vehicle: Vehicle
): MatchVehicleDisplayMeta {
  const draft = vehicle.listingDraft;

  const yearRaw =
    draft?.manufactureYear?.trim() || draft?.firstRegistrationYear?.trim() || '';
  const yearMatch = /\b(19\d{2}|20\d{2})\b/.exec(yearRaw);
  const year = yearMatch ? yearMatch[1] : null;

  const mileageRaw = draft?.mileageKm?.trim() || '';
  const hasDigits = /\d/.test(mileageRaw);
  const mileageLabel = hasDigits ? formatMileageNumber(mileageRaw) : null;

  const hasBidCount =
    typeof vehicle.bidCount === 'number' && Number.isFinite(vehicle.bidCount);
  const bidCount = hasBidCount ? Math.max(0, Math.floor(vehicle.bidCount!)) : 0;

  // Priorizar la foto principal oficial del anuncio real (nunca inventar imágenes)
  const primaryPhotoUrl = vehicle.imageUrl;
  const primaryPhotoAlt = vehicle.imageAlt || vehicle.name;

  return {
    title: vehicle.name,
    year,
    mileageLabel,
    location: vehicle.location?.trim() || null,
    bidCount,
    hasBidCount,
    primaryPhotoUrl,
    primaryPhotoAlt,
  };
}

/**
 * Calcula el umbral horizontal de decisión cómodo para móvil y escritorio.
 */
export function computeSwipeThresholdPx(cardWidthPx: number): number {
  if (!Number.isFinite(cardWidthPx) || cardWidthPx <= 0) {
    return 104;
  }
  return Math.round(Math.min(124, Math.max(88, cardWidthPx * 0.3)));
}

/**
 * Evalúa si un gesto de arrastre debe confirmar una decisión ('like' / 'reject')
 * o volver suavemente a su posición inicial (null).
 */
export function evaluateSwipeRelease(params: {
  dx: number;
  velocityXPxPerMs: number;
  thresholdPx: number;
}): MatchDecisionType | null {
  const { dx, velocityXPxPerMs, thresholdPx } = params;
  const absDx = Math.abs(dx);
  const absVx = Math.abs(velocityXPxPerMs);

  // Decisión por desplazamiento suficiente
  if (absDx >= thresholdPx) {
    return dx > 0 ? 'like' : 'reject';
  }

  // Decisión asistida por gesto rápido intencionado (solo si supera mínimo seguro de 60 px
  // y la velocidad coincide con la dirección del arrastre, evitando toques accidentales)
  const minFlickDistance = Math.max(60, Math.round(thresholdPx * 0.58));
  if (
    absDx >= minFlickDistance &&
    absVx >= 0.6 &&
    Math.sign(dx) === Math.sign(velocityXPxPerMs)
  ) {
    return dx > 0 ? 'like' : 'reject';
  }

  return null;
}
