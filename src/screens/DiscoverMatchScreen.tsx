import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Car,
  CheckCircle2,
  Heart,
  RefreshCw,
} from 'lucide-react';
import { Vehicle } from '../types';
import {
  buildMatchDiscoveryQueue,
  isVehicleEligibleForMatchDiscovery,
  MatchDecisionType,
} from '../utils/matchDiscovery';
import { MatchSwipeCard } from '../components/match/MatchSwipeCard';

export interface MatchActionResult {
  ok: boolean;
  error?: string;
}

interface DiscoverMatchScreenProps {
  vehicles: Vehicle[];
  remainingByVehicle: Record<string, number>;
  favoriteIds: string[];
  rejectedIds: string[];
  adjudicatedKeys?: ReadonlySet<string>;
  catalogError?: string | null;
  persistenceWarning?: string | null;
  onRetryCatalog?: () => void;
  onAcceptVehicle: (vehicleId: string) => MatchActionResult;
  onRejectVehicle: (vehicleId: string) => MatchActionResult;
  onOpenVehicle: (vehicleId: string) => void;
  onOpenFavorites: () => void;
  onBackToCatalog: () => void;
  onBack: () => void;
}

interface ExitingSnapshot {
  exitingVehicle: Vehicle;
  nextVehicle: Vehicle | null;
  direction: MatchDecisionType;
}

export const DiscoverMatchScreen: React.FC<DiscoverMatchScreenProps> = ({
  vehicles,
  remainingByVehicle,
  favoriteIds,
  rejectedIds,
  adjudicatedKeys,
  catalogError = null,
  persistenceWarning = null,
  onRetryCatalog,
  onAcceptVehicle,
  onRejectVehicle,
  onOpenVehicle,
  onOpenFavorites,
  onBackToCatalog,
  onBack,
}) => {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [dragProgress, setDragProgress] = useState(0);
  const [exitingSnapshot, setExitingSnapshot] =
    useState<ExitingSnapshot | null>(null);
  const [statusNotice, setStatusNotice] = useState<{
    tone: 'info' | 'warn' | 'like';
    text: string;
  } | null>(null);
  const [localPersistenceError, setLocalPersistenceError] = useState<
    string | null
  >(null);

  const exitTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const decisionLockRef = useRef<boolean>(false);
  const lastTrackedTopVehicleRef = useRef<{ id: string; name: string } | null>(
    null
  );

  // Respetar preferencia de movimiento reducido del sistema operativo
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const showTemporaryNotice = useCallback(
    (tone: 'info' | 'warn' | 'like', text: string) => {
      setStatusNotice({ tone, text });
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
      noticeTimerRef.current = window.setTimeout(() => {
        setStatusNotice(null);
        noticeTimerRef.current = null;
      }, 2800);
    },
    []
  );

  const queueSummary = useMemo(
    () =>
      buildMatchDiscoveryQueue({
        catalogVehicles: vehicles,
        remainingByVehicle,
        favoriteIds,
        rejectedIds,
        adjudicatedKeys,
      }),
    [vehicles, remainingByVehicle, favoriteIds, rejectedIds, adjudicatedKeys]
  );

  // Detectar en directo si el vehículo visible dejó de estar disponible (p. ej. subasta finalizada)
  useEffect(() => {
    if (exitingSnapshot) return;
    const prev = lastTrackedTopVehicleRef.current;
    const currentTop = queueSummary.queue[0] ?? null;

    if (
      prev &&
      (!currentTop || currentTop.id !== prev.id) &&
      !favoriteIds.includes(prev.id) &&
      !rejectedIds.includes(prev.id)
    ) {
      const stillEligible = queueSummary.eligibleVehicles.some(
        (v) => v.id === prev.id
      );
      if (!stillEligible) {
        showTemporaryNotice(
          'warn',
          `La subasta de ${prev.name} ha finalizado y se ha retirado de tu cola.`
        );
      }
    }

    lastTrackedTopVehicleRef.current = currentTop
      ? { id: currentTop.id, name: currentTop.name }
      : null;
  }, [
    queueSummary,
    exitingSnapshot,
    favoriteIds,
    rejectedIds,
    showTemporaryNotice,
  ]);

  const activeTopVehicle = exitingSnapshot
    ? exitingSnapshot.exitingVehicle
    : (queueSummary.queue[0] ?? null);

  const activeBackVehicle = exitingSnapshot
    ? exitingSnapshot.nextVehicle
    : (queueSummary.queue[1] ?? null);

  const executeDecision = useCallback(
    (decision: MatchDecisionType) => {
      if (decisionLockRef.current || exitingSnapshot) return;
      const target = queueSummary.queue[0];
      if (!target) return;

      // Comprobación obligatoria en el instante exacto de la decisión:
      // nunca aceptar como favorito un vehículo que ya no está disponible.
      const stillAvailable = isVehicleEligibleForMatchDiscovery(
        target,
        remainingByVehicle,
        adjudicatedKeys
      );
      if (!stillAvailable) {
        showTemporaryNotice(
          'warn',
          `${target.name} ya no está disponible. Continuamos con el siguiente vehículo.`
        );
        return;
      }

      decisionLockRef.current = true;
      setDragProgress(1);

      // 1. Congelar la transición visual con la tarjeta saliente y la siguiente preparada
      const nextCard = queueSummary.queue[1] ?? null;
      setExitingSnapshot({
        exitingVehicle: target,
        nextVehicle: nextCard,
        direction: decision,
      });

      // 2. Registrar y persistir la decisión inmediatamente para no perderla aunque falle la animación
      const result =
        decision === 'like'
          ? onAcceptVehicle(target.id)
          : onRejectVehicle(target.id);

      if (!result.ok && result.error) {
        setLocalPersistenceError(result.error);
      } else {
        setLocalPersistenceError(null);
      }

      if (decision === 'like') {
        showTemporaryNotice(
          'like',
          `${target.name} añadido a tus favoritos`
        );
      }

      const durationMs = reducedMotion ? 140 : 280;
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
      exitTimerRef.current = window.setTimeout(() => {
        setExitingSnapshot(null);
        setDragProgress(0);
        decisionLockRef.current = false;
        exitTimerRef.current = null;
      }, durationMs);
    },
    [
      exitingSnapshot,
      queueSummary.queue,
      remainingByVehicle,
      adjudicatedKeys,
      onAcceptVehicle,
      onRejectVehicle,
      reducedMotion,
      showTemporaryNotice,
    ]
  );

  // Atajos de teclado en escritorio (Flecha izquierda = Pasar, Flecha derecha = Me gusta)
  useEffect(() => {
    if (catalogError || !activeTopVehicle) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        executeDecision('reject');
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        executeDecision('like');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [catalogError, activeTopVehicle, executeDecision]);

  const combinedPersistenceWarning = localPersistenceError || persistenceWarning;

  return (
    <section
      aria-label="Descubre tu próximo match"
      className="pt-2 pb-4 sm:py-5 overscroll-x-none"
    >
      {/* Cabecera compacta de navegación y contexto */}
      <div className="flex items-center justify-between gap-3 mb-3 sm:mb-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="Volver a favoritos"
          className="inline-flex items-center gap-1.5 min-h-[40px] pr-2 text-xs sm:text-sm font-extrabold text-[#111315] hover:text-[#009AA6] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2] rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2.5} />
          <span>Favoritos</span>
        </button>

        <h1 className="text-sm sm:text-base font-black text-[#0B0C0E] tracking-[-0.01em] truncate">
          Descubre tu próximo match
        </h1>

        <div className="text-right text-[11px] sm:text-xs font-bold text-[#5B636B] tabular-nums whitespace-nowrap shrink-0">
          {!catalogError && queueSummary.queue.length > 0 ? (
            <span>
              {queueSummary.queue.length}{' '}
              {queueSummary.queue.length === 1 ? 'disponible' : 'disponibles'}
            </span>
          ) : (
            <button
              type="button"
              onClick={onBackToCatalog}
              className="text-[#009AA6] hover:underline font-extrabold cursor-pointer"
            >
              Catálogo
            </button>
          )}
        </div>
      </div>

      {/* Avisos no bloqueantes (persistencia o estado de subasta) */}
      {combinedPersistenceWarning && (
        <div
          role="alert"
          className="mb-3 max-w-[440px] mx-auto rounded-xl bg-[#FFF7ED] border border-[#D97706]/30 px-3.5 py-2.5 text-xs font-semibold text-[#7C2D12] flex items-start gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
          <span>{combinedPersistenceWarning}</span>
        </div>
      )}

      {/* Estado de error de carga (nunca camuflado como catálogo vacío) */}
      {catalogError ? (
        <div className="max-w-[460px] mx-auto bg-white rounded-[24px] border border-[#DC2626]/20 shadow-[0_12px_32px_rgba(11,12,14,0.08)] px-6 py-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#FEE2E2] text-[#DC2626] mx-auto flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" strokeWidth={2.2} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-black text-[#0B0C0E]">
              No hemos podido cargar las subastas
            </h2>
            <p className="text-sm text-[#5B636B] leading-relaxed">
              {catalogError}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {onRetryCatalog && (
              <button
                type="button"
                onClick={onRetryCatalog}
                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#00B5C2] hover:bg-[#00A4B0] text-white text-sm font-extrabold transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" strokeWidth={2.4} />
                <span>Reintentar</span>
              </button>
            )}
            <button
              type="button"
              onClick={onBackToCatalog}
              className="h-11 px-5 rounded-xl bg-[#F2F4F6] hover:bg-[#E5E9EE] text-[#111315] text-sm font-extrabold transition-colors cursor-pointer"
            >
              Volver al catálogo
            </button>
          </div>
        </div>
      ) : !activeTopVehicle ? (
        /* Estados vacíos diferenciados: sin vehículos en catálogo vs todos descubiertos */
        queueSummary.emptyKind === 'no_catalog_available' ? (
          <div className="max-w-[460px] mx-auto bg-white rounded-[24px] border border-black/[0.07] shadow-[0_12px_32px_rgba(11,12,14,0.07)] px-6 py-11 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#F2F4F6] text-[#0B0C0E] mx-auto flex items-center justify-center">
              <Car className="w-8 h-8 text-[#00A5B1]" strokeWidth={2.1} />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg sm:text-xl font-black text-[#0B0C0E] text-balance">
                Parece que hoy no hay más coches esperando un match
              </h2>
              <p className="text-sm text-[#5B636B] leading-relaxed">
                En cuanto se publiquen nuevas subastas activas aparecerán aquí automáticamente.
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={onBackToCatalog}
                className="h-11 px-6 rounded-xl bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.98] text-white text-sm font-extrabold tracking-wide transition-all cursor-pointer"
              >
                Volver al catálogo
              </button>
            </div>
          </div>
        ) : (
          <div className="max-w-[460px] mx-auto bg-white rounded-[24px] border border-black/[0.07] shadow-[0_12px_32px_rgba(11,12,14,0.07)] px-6 py-11 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#E6F8F9] text-[#009AA6] mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" strokeWidth={2.2} />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-black text-[#0B0C0E] text-balance">
                ¡Has llegado al final del garaje!
              </h2>
              <p className="text-sm text-[#5B636B] leading-relaxed">
                Ya has descubierto todos los coches disponibles por ahora
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={onBackToCatalog}
                className="h-11 px-5 rounded-xl bg-[#0B0C0E] hover:bg-[#1F2328] active:scale-[0.98] text-white text-sm font-extrabold tracking-wide transition-all cursor-pointer"
              >
                Volver al catálogo
              </button>
              {favoriteIds.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenFavorites}
                  className="inline-flex items-center gap-1.5 h-11 px-5 rounded-xl bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.98] text-white text-sm font-extrabold tracking-wide transition-all cursor-pointer"
                >
                  <Heart className="w-4 h-4 fill-white text-white" />
                  <span>Ver favoritos ({favoriteIds.length})</span>
                </button>
              )}
            </div>
          </div>
        )
      ) : (
        /* Escenario principal de cartas apiladas + controles circulares */
        <div className="flex flex-col items-center">
          {/* Pila de tarjetas: solo la tarjeta principal + asomo sutil de la siguiente detrás */}
          <div className="relative w-full max-w-[390px] sm:max-w-[430px] h-[465px] sm:h-[525px] pr-2.5 pb-3">
            {/* Tarjeta posterior asomando ligeramente para dar profundidad (key estable para promocionar sin remontaje) */}
            {activeBackVehicle && (
              <MatchSwipeCard
                key={activeBackVehicle.id}
                vehicle={activeBackVehicle}
                remainingSeconds={
                  remainingByVehicle[activeBackVehicle.id] ??
                  activeBackVehicle.initialRemainingSeconds
                }
                isBackground={true}
                backgroundRevealProgress={exitingSnapshot ? 1 : dragProgress}
                reducedMotion={reducedMotion}
              />
            )}

            {/* Tarjeta protagonista interactiva */}
            <MatchSwipeCard
              key={activeTopVehicle.id}
              vehicle={activeTopVehicle}
              remainingSeconds={
                remainingByVehicle[activeTopVehicle.id] ??
                activeTopVehicle.initialRemainingSeconds
              }
              isBackground={false}
              programmaticExit={exitingSnapshot?.direction ?? null}
              interactionLocked={exitingSnapshot !== null}
              reducedMotion={reducedMotion}
              onDragProgressChange={setDragProgress}
              onSwipeDecision={(decision) => executeDecision(decision)}
              onOpenVehicle={onOpenVehicle}
            />
          </div>

          {/* Feedback breve no intrusivo al guardar favorito o retirar subasta finalizada */}
          <div className="h-6 mt-1 flex items-center justify-center" aria-live="polite">
            {statusNotice && (
              <p
                className={`text-xs font-extrabold text-center truncate max-w-[360px] ${
                  statusNotice.tone === 'like'
                    ? 'text-[#009AA6]'
                    : statusNotice.tone === 'warn'
                      ? 'text-[#B45309]'
                      : 'text-[#5B636B]'
                }`}
              >
                {statusNotice.text}
              </p>
            )}
          </div>

          {/* Aclaración discreta de confianza: deslizar a la derecha solo guarda favoritos */}
          <p className="mt-1.5 text-[11px] font-semibold text-[#6E7781] text-center max-w-[340px]">
            Deslizar a la derecha solo guarda en tus favoritos · Nunca realiza pujas ni reservas
          </p>
        </div>
      )}
    </section>
  );
};
