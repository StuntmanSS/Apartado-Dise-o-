import { Vehicle } from '../types';

export interface PendingBidScrollIntent {
  vehicleId: string;
  requestId: number;
}

export interface SafeScrollMetrics {
  elementTopInViewport: number;
  elementHeight: number;
  currentScrollY: number;
  viewportHeight: number;
  documentScrollHeight: number;
  topObstructionPx: number;
  bottomObstructionPx: number;
  contextMarginAbovePx?: number;
}

export interface SafeScrollComputation {
  targetScrollY: number;
  resultingTopInViewport: number;
  resultingBottomInViewport: number;
  isClearOfTop: boolean;
  isClearOfBottom: boolean;
}

/**
 * Comprueba si el vehículo sigue disponible para abrir el acceso directo de puja.
 * Bloquea subastas próximamente ('upcoming') y subastas ya finalizadas (remainingSeconds <= 0).
 */
export function canOpenBidShortcut(
  vehicle: Pick<Vehicle, 'id' | 'auctionStatus'> | null | undefined,
  remainingSeconds: number
): boolean {
  if (!vehicle) return false;
  if (vehicle.auctionStatus === 'upcoming') return false;
  return Number.isFinite(remainingSeconds) && remainingSeconds > 0;
}

/**
 * Valida que una intención pendiente de desplazamiento automático coincide exactamente
 * con el vehículo activo en la ficha individual y con el botón real renderizado.
 */
export function doesScrollIntentMatchButton(params: {
  intent: PendingBidScrollIntent | null;
  activeVehicleId: string;
  buttonVehicleId: string | null | undefined;
  isButtonVisible: boolean;
  lastConsumedRequestId: number;
}): boolean {
  const {
    intent,
    activeVehicleId,
    buttonVehicleId,
    isButtonVisible,
    lastConsumedRequestId,
  } = params;

  if (!intent) return false;
  if (intent.requestId <= lastConsumedRequestId) return false;
  if (intent.vehicleId !== activeVehicleId) return false;
  if (!buttonVehicleId || buttonVehicleId !== intent.vehicleId) return false;
  if (!isButtonVisible) return false;

  return true;
}

/**
 * Calcula una posición vertical de desplazamiento suave que:
 * 1) Deja margen visual suficiente por encima del botón para contextualizar la puja.
 * 2) Garantiza que el botón real quede por debajo de la cabecera fija superior.
 * 3) Garantiza que el botón real no quede tapado por la navegación fija inferior.
 */
export function computeSafeScrollTargetY(
  metrics: SafeScrollMetrics
): SafeScrollComputation {
  const {
    elementTopInViewport,
    elementHeight,
    currentScrollY,
    viewportHeight,
    documentScrollHeight,
    topObstructionPx,
    bottomObstructionPx,
    contextMarginAbovePx = 150,
  } = metrics;

  const maxScrollY = Math.max(0, documentScrollHeight - viewportHeight);
  const elementAbsoluteTop = currentScrollY + elementTopInViewport;
  const elementAbsoluteBottom = elementAbsoluteTop + elementHeight;

  const safeTop = Math.max(0, topObstructionPx + 16);
  const safeBottom = Math.max(
    safeTop + elementHeight + 8,
    viewportHeight - Math.max(0, bottomObstructionPx + 24)
  );
  const usableHeight = Math.max(elementHeight, safeBottom - safeTop);

  // Colocamos el botón en la zona cómoda inferior-media para mostrar contexto (precio/tiempo) encima
  // sin acercarlo nunca a la barra fija inferior.
  const desiredTopInViewport = Math.min(
    safeBottom - elementHeight,
    Math.max(
      safeTop + Math.min(contextMarginAbovePx, Math.max(0, usableHeight - elementHeight)),
      safeTop + (usableHeight - elementHeight) * 0.58
    )
  );

  const rawTargetY = elementAbsoluteTop - desiredTopInViewport;
  const targetScrollY = Math.max(0, Math.min(maxScrollY, Math.round(rawTargetY)));

  const resultingTopInViewport = elementAbsoluteTop - targetScrollY;
  const resultingBottomInViewport = elementAbsoluteBottom - targetScrollY;

  return {
    targetScrollY,
    resultingTopInViewport,
    resultingBottomInViewport,
    isClearOfTop: resultingTopInViewport >= topObstructionPx,
    isClearOfBottom:
      resultingBottomInViewport <= viewportHeight - bottomObstructionPx,
  };
}

/**
 * Mide en el DOM real la altura de la cabecera fija superior y la navegación fija inferior
 * para evitar desplazamientos aproximados o solapamientos.
 */
export function measureViewportObstructions(): {
  topObstructionPx: number;
  bottomObstructionPx: number;
} {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { topObstructionPx: 72, bottomObstructionPx: 88 };
  }

  let topObstructionPx = 0;
  const headerEl = document.querySelector('header');
  if (headerEl) {
    const style = window.getComputedStyle(headerEl);
    if (style.position === 'fixed' || style.position === 'sticky') {
      const rect = headerEl.getBoundingClientRect();
      if (rect.height > 0 && rect.bottom > 0) {
        topObstructionPx = Math.max(topObstructionPx, rect.bottom);
      }
    }
  }

  let bottomObstructionPx = 0;
  const bottomNavEl = document.querySelector('nav[aria-label="Navegación principal"]');
  if (bottomNavEl) {
    const rect = bottomNavEl.getBoundingClientRect();
    if (rect.height > 0 && rect.top < window.innerHeight) {
      bottomObstructionPx = Math.max(
        bottomObstructionPx,
        window.innerHeight - rect.top
      );
    }
  }

  return {
    topObstructionPx: topObstructionPx || 68,
    bottomObstructionPx: bottomObstructionPx || 84,
  };
}

/**
 * Localiza en el DOM el botón real y visible «Pujar por este vehículo» correspondiente
 * al vehicleId exacto (distinguiendo entre la variante móvil y la de escritorio).
 */
export function findVisibleDetailBidButton(
  container: ParentNode | null,
  expectedVehicleId: string
): HTMLButtonElement | null {
  if (!container) return null;
  const candidates = container.querySelectorAll<HTMLButtonElement>(
    'button[data-bid-cta="true"]'
  );
  for (const btn of Array.from(candidates)) {
    if (btn.dataset.bidVehicleId !== expectedVehicleId) continue;
    const rect = btn.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return btn;
    }
  }
  return null;
}
