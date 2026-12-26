import React, { useEffect, useRef, useState } from 'react';
import { Car, ChevronRight, Clock, Heart, X } from 'lucide-react';
import { Vehicle } from '../../types';
import { formatCountdown, formatEuro } from '../../data/vehicles';
import {
  computeSwipeThresholdPx,
  evaluateSwipeRelease,
  extractMatchVehicleDisplayMeta,
  MatchDecisionType,
} from '../../utils/matchDiscovery';

const ONE_HOUR_SECONDS = 3600;
const TWENTY_FOUR_HOURS_SECONDS = 24 * 3600;

interface MatchSwipeCardProps {
  vehicle: Vehicle;
  remainingSeconds: number;
  /** Cuando es true, la tarjeta se renderiza detrás como siguiente carta apilada */
  isBackground?: boolean;
  /** Progreso 0..1 del arrastre de la tarjeta superior para animar la aparición de la posterior */
  backgroundRevealProgress?: number;
  /** Dirección de salida programada (p. ej. al pulsar botones X / Corazón) */
  programmaticExit?: MatchDecisionType | null;
  /** Bloqueo de interacción mientras se completa una animación de decisión */
  interactionLocked?: boolean;
  /** Preferencia de movimiento reducido del sistema */
  reducedMotion?: boolean;
  /** Notifica progreso 0..1 del arrastre hacia la pantalla padre para revelar la tarjeta trasera */
  onDragProgressChange?: (progress: number) => void;
  /** Dispara decisión confirmada (swipe completado por gesto táctil/puntero) */
  onSwipeDecision?: (decision: MatchDecisionType) => void;
  /** Abre la ficha real del vehículo sin registrar rechazo ni favorito */
  onOpenVehicle?: (vehicleId: string) => void;
}

function getTimerTone(totalSeconds: number): {
  box: string;
  label: string;
  value: string;
  icon: string;
} {
  const safe = Math.max(0, Math.floor(totalSeconds));
  if (safe < ONE_HOUR_SECONDS) {
    return {
      box: 'bg-[#FEE2E2] border border-[#DC2626]/25',
      label: 'text-[#7F1D1D]',
      value: 'text-[#DC2626]',
      icon: 'text-[#DC2626]',
    };
  }
  if (safe < TWENTY_FOUR_HOURS_SECONDS) {
    return {
      box: 'bg-[#FEF3C7] border border-[#D97706]/25',
      label: 'text-[#78350F]',
      value: 'text-[#B45309]',
      icon: 'text-[#B45309]',
    };
  }
  return {
    box: 'bg-[#E6F8F9] border border-[#00B5C2]/25',
    label: 'text-[#0B0C0E]',
    value: 'text-[#008E99]',
    icon: 'text-[#009AA6]',
  };
}

export const MatchSwipeCard: React.FC<MatchSwipeCardProps> = ({
  vehicle,
  remainingSeconds,
  isBackground = false,
  backgroundRevealProgress = 0,
  programmaticExit = null,
  interactionLocked = false,
  reducedMotion = false,
  onDragProgressChange,
  onSwipeDecision,
  onOpenVehicle,
}) => {
  const [imageError, setImageError] = useState(false);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [isDragging, setIsDragging] = useState(false);
  const [exitingDirection, setExitingDirection] =
    useState<MatchDecisionType | null>(null);

  const cardRef = useRef<HTMLElement | null>(null);
  const pointerStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
    axisLock: 'none' | 'horizontal' | 'vertical';
    movedEnoughToCancelTap: boolean;
    cardWidth: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    velocityX: 0,
    axisLock: 'none',
    movedEnoughToCancelTap: false,
    cardWidth: 360,
  });

  // Reiniciar estado visual al cambiar de vehículo
  useEffect(() => {
    setImageError(false);
    setDragOffset({ x: 0, y: 0 });
    setIsDragging(false);
    setExitingDirection(null);
    pointerStateRef.current.active = false;
    pointerStateRef.current.pointerId = null;
    pointerStateRef.current.axisLock = 'none';
  }, [vehicle.id]);

  // Reflejar salida programática iniciada desde botones X / Corazón
  useEffect(() => {
    if (programmaticExit) {
      setIsDragging(false);
      setExitingDirection(programmaticExit);
    }
  }, [programmaticExit]);

  const meta = extractMatchVehicleDisplayMeta(vehicle);
  const timerTone = getTimerTone(remainingSeconds);

  const effectiveExit = exitingDirection ?? programmaticExit;
  const thresholdPx = computeSwipeThresholdPx(pointerStateRef.current.cardWidth);

  // Opacidad dinámica proporcional a la distancia de arrastre (0 en reposo -> 1 al umbral de swipe)
  const rawProgress =
    effectiveExit === 'like'
      ? 1
      : effectiveExit === 'reject'
        ? -1
        : Math.max(-1, Math.min(1, dragOffset.x / thresholdPx));

  const likeReactionOpacity = Math.max(0, rawProgress);
  const rejectReactionOpacity = Math.max(0, -rawProgress);
  const badgeOpacityTransition = isDragging
    ? 'none'
    : reducedMotion
      ? 'opacity 120ms ease-out'
      : 'opacity 260ms cubic-bezier(0.16, 1, 0.3, 1)';

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (isBackground || interactionLocked || effectiveExit) return;
    // Ignorar botones explícitos dentro de la tarjeta (p. ej. "VER ANUNCIO")
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest('button, a')) return;
    // Solo botón primario en ratón
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const width = cardRef.current?.getBoundingClientRect().width ?? 360;
    pointerStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocityX: 0,
      axisLock: 'none',
      movedEnoughToCancelTap: false,
      cardWidth: width,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const ps = pointerStateRef.current;
    if (!ps.active || ps.pointerId !== e.pointerId || isBackground || interactionLocked) {
      return;
    }

    const dx = e.clientX - ps.startX;
    const dy = e.clientY - ps.startY;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    if (absDx > 8 || absDy > 8) {
      ps.movedEnoughToCancelTap = true;
    }

    // Determinar eje del gesto para no interferir con el scroll vertical normal
    if (ps.axisLock === 'none') {
      if (absDy > 12 && absDy > absDx * 1.15) {
        ps.axisLock = 'vertical';
        ps.active = false;
        return;
      }
      if (absDx > 10 && absDx >= absDy) {
        ps.axisLock = 'horizontal';
        setIsDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Algunos navegadores no requieren captura explícita
        }
      } else {
        return;
      }
    }

    if (ps.axisLock !== 'horizontal') return;

    const now = performance.now();
    const dt = Math.max(1, now - ps.lastTime);
    ps.velocityX = (e.clientX - ps.lastX) / dt;
    ps.lastX = e.clientX;
    ps.lastTime = now;

    setDragOffset({ x: dx, y: dy * 0.18 });
    const progress = Math.min(1, absDx / computeSwipeThresholdPx(ps.cardWidth));
    onDragProgressChange?.(progress);
  };

  const finishPointerInteraction = (
    e: React.PointerEvent<HTMLElement>,
    cancelled: boolean
  ) => {
    const ps = pointerStateRef.current;
    if (!ps.active || ps.pointerId !== e.pointerId) return;

    const wasHorizontal = ps.axisLock === 'horizontal';
    const dx = e.clientX - ps.startX;
    const velocityX = ps.velocityX;
    const cardWidth = ps.cardWidth;

    ps.active = false;
    ps.pointerId = null;
    ps.axisLock = 'none';

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignorar si la captura ya fue liberada
    }

    setIsDragging(false);

    if (!wasHorizontal || cancelled) {
      setDragOffset({ x: 0, y: 0 });
      onDragProgressChange?.(0);
      return;
    }

    const decision = evaluateSwipeRelease({
      dx,
      velocityXPxPerMs: velocityX,
      thresholdPx: computeSwipeThresholdPx(cardWidth),
    });

    if (decision && onSwipeDecision) {
      setExitingDirection(decision);
      onDragProgressChange?.(1);
      onSwipeDecision(decision);
    } else {
      // Arrastre corto o insuficiente: retorno suave sin registrar nada
      setDragOffset({ x: 0, y: 0 });
      onDragProgressChange?.(0);
    }
  };

  const handleOpenDetailFromInfo = () => {
    if (
      isBackground ||
      interactionLocked ||
      effectiveExit ||
      pointerStateRef.current.movedEnoughToCancelTap
    ) {
      return;
    }
    onOpenVehicle?.(vehicle.id);
  };

  // Transformación compositor-only (transform + opacity)
  let cardTransform = 'translate3d(0px, 0px, 0px) rotate(0deg)';
  let cardOpacity = 1;
  let cardTransition = 'none';

  if (isBackground) {
    // Misma escala real (1:1) en todo momento para eliminar cualquier efecto de zoom en la foto.
    // Solo un desplazamiento sutil de pila apilada que se asienta suavemente en (0, 0) al revelar.
    const clampedReveal = Math.max(0, Math.min(1, backgroundRevealProgress));
    const tx = reducedMotion ? 0 : (1 - clampedReveal) * 8;
    const ty = reducedMotion ? (1 - clampedReveal) * 4 : (1 - clampedReveal) * 8;
    cardTransform = `translate3d(${tx}px, ${ty}px, 0px)`;
    cardOpacity = 0.92 + clampedReveal * 0.08;
    cardTransition =
      clampedReveal === 0 || clampedReveal === 1
        ? reducedMotion
          ? 'opacity 140ms ease-out'
          : 'transform 240ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease-out'
        : 'none';
  } else if (effectiveExit) {
    const dir = effectiveExit === 'like' ? 1 : -1;
    if (reducedMotion) {
      cardTransform = `translate3d(${dir * 28}px, 0px, 0px)`;
      cardOpacity = 0;
      cardTransition = 'transform 140ms ease-out, opacity 140ms ease-out';
    } else {
      cardTransform = `translate3d(${dir * 520}px, 28px, 0px) rotate(${dir * 18}deg)`;
      cardOpacity = 0;
      cardTransition =
        'transform 300ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease-out';
    }
  } else if (isDragging) {
    const rot = reducedMotion
      ? 0
      : Math.max(-16, Math.min(16, dragOffset.x * 0.05));
    cardTransform = `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0px) rotate(${rot}deg)`;
    cardTransition = 'none';
  } else {
    cardTransform = 'translate3d(0px, 0px, 0px) rotate(0deg)';
    cardTransition = reducedMotion
      ? 'opacity 120ms ease-out'
      : 'transform 280ms cubic-bezier(0.16, 1, 0.3, 1)';
  }

  return (
    <article
      ref={cardRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishPointerInteraction(e, false)}
      onPointerCancel={(e) => finishPointerInteraction(e, true)}
      aria-hidden={isBackground ? true : undefined}
      style={{
        transform: cardTransform,
        opacity: cardOpacity,
        transition: cardTransition,
      }}
      className={`absolute inset-0 w-full h-full rounded-[24px] bg-white border border-black/[0.08] overflow-hidden flex flex-col select-none will-change-transform ${
        isBackground
          ? 'pointer-events-none z-10 shadow-[0_10px_28px_rgba(11,12,14,0.08)]'
          : 'z-20 touch-pan-y cursor-grab active:cursor-grabbing shadow-[0_18px_42px_rgba(11,12,14,0.14)]'
      }`}
    >
      {/* 1. Fotografía real del vehículo (protagonista) */}
      <div className="relative flex-1 min-h-[250px] sm:min-h-[300px] w-full bg-[#111315] overflow-hidden">
        {!imageError ? (
          <img
            src={meta.primaryPhotoUrl}
            alt={meta.primaryPhotoAlt}
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImageError(true)}
            className="w-full h-full object-cover object-center pointer-events-none select-none"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#1A1D21] text-white/80 p-6 text-center">
            <Car className="w-10 h-10 opacity-70" />
            <span className="text-sm font-bold">{meta.title}</span>
          </div>
        )}

        {/* Scrim sutil inferior para separar limpiamente la foto del bloque informativo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 via-black/15 to-transparent"
        />

        {/* Insignia cápsula ME GUSTA (arrastre derecha / botón corazón) */}
        {!isBackground && (
          <div
            aria-hidden="true"
            style={{
              opacity: likeReactionOpacity,
              transition: badgeOpacityTransition,
            }}
            className="pointer-events-none absolute top-6 sm:top-7 left-5 sm:left-6 z-30 -rotate-[11deg] inline-flex items-center gap-2 sm:gap-2.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-[#00B4C5] text-white shadow-[0_8px_22px_rgba(0,180,197,0.35)] select-none will-change-[opacity]"
          >
            <Heart
              className="w-5 h-5 sm:w-6 sm:h-6 fill-white text-white shrink-0"
              strokeWidth={2.2}
            />
            <span className="text-base sm:text-xl font-extrabold uppercase tracking-wide leading-none whitespace-nowrap">
              ME GUSTA
            </span>
          </div>
        )}

        {/* Insignia cápsula NOPE (arrastre izquierda / botón X) */}
        {!isBackground && (
          <div
            aria-hidden="true"
            style={{
              opacity: rejectReactionOpacity,
              transition: badgeOpacityTransition,
            }}
            className="pointer-events-none absolute top-6 sm:top-7 right-5 sm:right-6 z-30 rotate-[11deg] inline-flex items-center gap-2 sm:gap-2.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-[#E5252A] text-white shadow-[0_8px_22px_rgba(229,37,42,0.35)] select-none will-change-[opacity]"
          >
            <X
              className="w-5 h-5 sm:w-6 sm:h-6 text-white shrink-0"
              strokeWidth={3.2}
            />
            <span className="text-base sm:text-xl font-extrabold uppercase tracking-wide leading-none whitespace-nowrap">
              NOPE
            </span>
          </div>
        )}

        {/* Referencia discreta de ubicación sobre el scrim inferior si existe */}
        {meta.location && (
          <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex items-center justify-between text-white/95 text-xs font-bold drop-shadow-sm">
            <span className="truncate">{meta.location}</span>
            {vehicle.auctionCode && (
              <span className="tabular-nums text-[11px] font-semibold text-white/80 shrink-0 ml-2">
                {vehicle.auctionCode}
              </span>
            )}
          </div>
        )}
      </div>

      {/* 2. Bloque de información esencial y jerarquizada */}
      <div
        onClick={handleOpenDetailFromInfo}
        className="bg-white px-4 sm:px-5 pt-3.5 pb-4 shrink-0 flex flex-col gap-3"
      >
        {/* Marca/modelo + metadatos limpios (Año · Kilometraje · Pujas) */}
        <div className="space-y-1">
          <h2 className="text-lg sm:text-[21px] font-extrabold text-[#0B0C0E] leading-tight tracking-[-0.015em] line-clamp-1">
            {meta.title}
          </h2>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-[13px] font-semibold text-[#5B636B] tabular-nums">
            {meta.year && <span>{meta.year}</span>}
            {meta.year && meta.mileageLabel && (
              <span aria-hidden="true" className="text-[#9AA3AC]">
                ·
              </span>
            )}
            {meta.mileageLabel && <span>{meta.mileageLabel}</span>}
            {(meta.year || meta.mileageLabel) && meta.hasBidCount && (
              <span aria-hidden="true" className="text-[#9AA3AC]">
                ·
              </span>
            )}
            {meta.hasBidCount && (
              <span>
                {meta.bidCount === 0
                  ? 'Sin pujas'
                  : meta.bidCount === 1
                    ? '1 puja'
                    : `${meta.bidCount} pujas`}
              </span>
            )}
          </div>
        </div>

        {/* Puja actual destacada + Tiempo restante muy visible */}
        <div className="flex items-end justify-between gap-3 pt-1">
          <div className="min-w-0 flex flex-col">
            <span className="text-[10px] sm:text-[11px] font-extrabold text-[#5B636B] tracking-wide uppercase leading-none whitespace-nowrap">
              PUJA ACTUAL
            </span>
            <span className="text-[24px] sm:text-[28px] font-black text-[#00A5B1] tabular-nums leading-none tracking-[-0.025em] mt-1 whitespace-nowrap">
              {formatEuro(vehicle.currentBid)}
            </span>
          </div>

          <div
            className={`rounded-xl px-3 py-2 min-w-[120px] sm:min-w-[136px] flex flex-col items-center justify-center shrink-0 ${timerTone.box}`}
          >
            <div className="flex items-center gap-1">
              <Clock className={`w-3 h-3 shrink-0 ${timerTone.icon}`} strokeWidth={2.5} />
              <span
                className={`text-[9px] sm:text-[9.5px] font-extrabold uppercase tracking-tight leading-none whitespace-nowrap ${timerTone.label}`}
              >
                TIEMPO RESTANTE
              </span>
            </div>
            <span
              className={`text-sm sm:text-base font-black tabular-nums leading-none mt-1 tracking-tight whitespace-nowrap ${timerTone.value}`}
            >
              {formatCountdown(remainingSeconds)}
            </span>
          </div>
        </div>

        {/* Acceso claro al anuncio completo (presente también en tarjeta trasera para mantener altura idéntica de foto) */}
        <div className="pt-2 border-t border-black/[0.06] flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[#6E7781] truncate">
            Consulta ficha, fotos y estado real
          </span>
          <button
            type="button"
            disabled={isBackground}
            tabIndex={isBackground ? -1 : undefined}
            onClick={(e) => {
              e.stopPropagation();
              if (!isBackground) {
                onOpenVehicle?.(vehicle.id);
              }
            }}
            className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg bg-[#0B0C0E] hover:bg-[#1F2328] active:scale-[0.98] text-white text-xs font-extrabold tracking-wide transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2]"
          >
            <span>VER ANUNCIO</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#00C2D1]" strokeWidth={2.8} />
          </button>
        </div>
      </div>
    </article>
  );
};
