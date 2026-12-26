import assert from 'node:assert/strict';
import module from 'node:module';
import { computeDocumentalStatus } from '../src/utils/publishScoring';
import {
  applyAuthoritativeAuctionEndTimeUpdate,
  buildInitialAuctionSchedules,
  computeAuctionProgressSnapshot,
  DEFAULT_AUCTION_DURATION_SECONDS,
  deriveRemainingSecondsMap,
  evaluateBidAccess,
  loadPersistedAuctionSchedules,
  PHASE_4_REMAINING_THRESHOLD_SECONDS,
  PHASE_5_REMAINING_THRESHOLD_SECONDS,
  savePersistedAuctionSchedules,
  STORAGE_AUCTION_SCHEDULES_KEY,
} from '../src/utils/auctionProgress';
import { DemoUser } from '../src/types';

// Permite que Node/tsx importe src/data/vehicles.ts (que referencia assets .jpg gestionados por Vite)
if (typeof module.registerHooks === 'function') {
  module.registerHooks({
    load(url, context, nextLoad) {
      if (/\.(jpe?g|png|webp|svg)$/i.test(url)) {
        return {
          format: 'module',
          shortCircuit: true,
          source: `export default ${JSON.stringify(url)};`,
        };
      }
      return nextLoad(url, context);
    },
  });
}

// Entorno mínimo de localStorage en Node para probar persistencia tras recarga
const memoryStorage = new Map<string, string>();
(globalThis as unknown as { window: { localStorage: Storage } }).window = {
  localStorage: {
    get length() {
      return memoryStorage.size;
    },
    clear: () => memoryStorage.clear(),
    getItem: (key: string) => memoryStorage.get(key) ?? null,
    key: (index: number) => Array.from(memoryStorage.keys())[index] ?? null,
    removeItem: (key: string) => {
      memoryStorage.delete(key);
    },
    setItem: (key: string, value: string) => {
      memoryStorage.set(key, String(value));
    },
  },
};

const HOUR_MS = 3600 * 1000;
const DAY_MS = 24 * HOUR_MS;
const BASE_START_MS = Date.UTC(2026, 11, 20, 12, 0, 0);
const FIVE_DAYS_END_MS = BASE_START_MS + 5 * DAY_MS; // 120 horas

async function main() {
  const { INITIAL_VEHICLES } = await import('../src/data/vehicles');

  let passed = 0;
  function test(name: string, fn: () => void) {
    fn();
    passed += 1;
    console.log(`  ✔ ${name}`);
  }

  console.log('\n=== GRUPO A: Pruebas de fases temporales ===');

test('A1. Subasta recién iniciada (0%–24%) -> FASE 1 «¡La puja ha comenzado!» (verde)', () => {
  const snap = computeAuctionProgressSnapshot({
    startAtMs: BASE_START_MS,
    effectiveEndAtMs: FIVE_DAYS_END_MS,
    nowMs: BASE_START_MS + 6 * HOUR_MS, // 5% transcurrido, quedan 114 h
  });
  assert.equal(snap.phaseId, 1);
  assert.equal(snap.message, '¡La puja ha comenzado!');
  assert.ok(snap.progressPercent >= 4.9 && snap.progressPercent <= 5.1);
  assert.ok(snap.messageTextClass.includes('#16A34A'));
});

test('A2. Subasta entre 25% y 49% (> 24h restantes) -> FASE 2 «¡La subasta sigue en marcha!»', () => {
  const snap = computeAuctionProgressSnapshot({
    startAtMs: BASE_START_MS,
    effectiveEndAtMs: FIVE_DAYS_END_MS,
    nowMs: BASE_START_MS + 42 * HOUR_MS, // 35% transcurrido, quedan 78 h
  });
  assert.equal(snap.phaseId, 2);
  assert.equal(snap.message, '¡La subasta sigue en marcha!');
  assert.ok(snap.progressPercent >= 34.9 && snap.progressPercent <= 35.1);
  assert.ok(snap.messageTextClass.includes('#65A30D'));
});

test('A3. Subasta en el 50% (> 24h restantes) -> FASE 3 «¡Mitad de subasta!»', () => {
  const snap = computeAuctionProgressSnapshot({
    startAtMs: BASE_START_MS,
    effectiveEndAtMs: FIVE_DAYS_END_MS,
    nowMs: BASE_START_MS + 60 * HOUR_MS, // 50% exacto, quedan 60 h
  });
  assert.equal(snap.phaseId, 3);
  assert.equal(snap.message, '¡Mitad de subasta!');
  assert.equal(Math.round(snap.progressPercent), 50);
  assert.ok(snap.messageTextClass.includes('#CA8A04'));
});

test('A4. Subasta en el 74% (> 24h restantes) -> FASE 3 «¡Mitad de subasta!»', () => {
  const snap = computeAuctionProgressSnapshot({
    startAtMs: BASE_START_MS,
    effectiveEndAtMs: FIVE_DAYS_END_MS,
    nowMs: BASE_START_MS + 88.8 * HOUR_MS, // 74% exacto, quedan 31.2 h
  });
  assert.equal(snap.phaseId, 3);
  assert.equal(snap.message, '¡Mitad de subasta!');
  assert.equal(Math.round(snap.progressPercent), 74);
});

test('A5. Prioridad FASE 4: <= 24h restantes prevalece aunque el porcentaje sea bajo', () => {
  // Subasta corta de 30 horas donde a las 7 horas (23.3%!) ya quedan 23h <= 24h
  const shortEnd = BASE_START_MS + 30 * HOUR_MS;
  const snap = computeAuctionProgressSnapshot({
    startAtMs: BASE_START_MS,
    effectiveEndAtMs: shortEnd,
    nowMs: BASE_START_MS + 7 * HOUR_MS, // 23.3%, pero quedan 23h <= 24h
  });
  assert.equal(snap.phaseId, 4);
  assert.equal(snap.message, '¡Últimas 24 horas!');
  assert.ok(snap.remainingSeconds <= PHASE_4_REMAINING_THRESHOLD_SECONDS);
  assert.ok(snap.messageTextClass.includes('#EA580C'));
});

test('A6. Prioridad FASE 5: <= 3h restantes prevalece siempre sobre FASE 4 y porcentaje', () => {
  // Subasta de 5 días con 2h 30m restantes -> FASE 5 (rojo)
  const snap = computeAuctionProgressSnapshot({
    startAtMs: BASE_START_MS,
    effectiveEndAtMs: FIVE_DAYS_END_MS,
    nowMs: FIVE_DAYS_END_MS - 2.5 * HOUR_MS,
  });
  assert.equal(snap.phaseId, 5);
  assert.equal(snap.message, '¡Cierra pronto!');
  assert.ok(snap.remainingSeconds <= PHASE_5_REMAINING_THRESHOLD_SECONDS);
  assert.ok(snap.messageTextClass.includes('#DC2626'));

  // Incluso en subasta corta de 4h a los 70 min (29%, pero quedan 2h50m <= 3h)
  const ultraShortSnap = computeAuctionProgressSnapshot({
    startAtMs: BASE_START_MS,
    effectiveEndAtMs: BASE_START_MS + 4 * HOUR_MS,
    nowMs: BASE_START_MS + 70 * 60 * 1000,
  });
  assert.equal(ultraShortSnap.phaseId, 5);
  assert.equal(ultraShortSnap.message, '¡Cierra pronto!');
});

console.log('\n=== GRUPO B: Pruebas de ampliaciones de cierre ===');

const liveCatalogVehicles = INITIAL_VEHICLES.filter(
  (v) => v.auctionStatus === 'live'
);
assert.ok(liveCatalogVehicles.length >= 2, 'Se requieren al menos 2 vehículos activos reales');
const primaryLiveVehicle = liveCatalogVehicles[0];
const secondaryLiveVehicle = liveCatalogVehicles[1];

test('B1. Puja válida SIN ampliación no altera effectiveEndAtMs ni extensionCount', () => {
  const focus = primaryLiveVehicle;
  const nowMs = BASE_START_MS + 100 * HOUR_MS;
  const initialSchedules = buildInitialAuctionSchedules(INITIAL_VEHICLES, nowMs);
  const before = initialSchedules[focus.id];

  const res = applyAuthoritativeAuctionEndTimeUpdate(
    initialSchedules,
    {
      vehicleId: focus.id,
      newEffectiveEndAtMs: before.effectiveEndAtMs,
      bidAccepted: true,
    },
    nowMs + 5000
  );

  assert.equal(res.updated, false);
  assert.equal(res.reason, 'not_extended');
  assert.equal(res.map[focus.id].effectiveEndAtMs, before.effectiveEndAtMs);
  assert.equal(res.map[focus.id].extensionCount, 0);
});

test('B2. Puja válida con ampliación recalcula progreso real y actualiza fase si cambia de umbral', () => {
  const focus = primaryLiveVehicle;
  // Forzar subasta cerca del cierre (2h 58m restantes -> Fase 5)
  const startAtMs = BASE_START_MS;
  const initialEndAtMs = startAtMs + DEFAULT_AUCTION_DURATION_SECONDS * 1000;
  const nowMs = initialEndAtMs - 178 * 60 * 1000; // 2h 58m restantes
  const schedules = {
    [focus.id]: {
      vehicleId: focus.id,
      startAtMs,
      initialEndAtMs,
      effectiveEndAtMs: initialEndAtMs,
      extensionCount: 0,
      lastUpdatedAtMs: nowMs,
    },
  };

  const snapBefore = computeAuctionProgressSnapshot({
    startAtMs,
    effectiveEndAtMs: schedules[focus.id].effectiveEndAtMs,
    nowMs,
  });
  assert.equal(snapBefore.phaseId, 5);

  // Motor autoritativo devuelve una nueva fecha de cierre (+5 min = 3h 03m restantes -> vuelve a Fase 4)
  const extendedEndMs = initialEndAtMs + 5 * 60 * 1000;
  const res = applyAuthoritativeAuctionEndTimeUpdate(
    schedules,
    {
      vehicleId: focus.id,
      newEffectiveEndAtMs: extendedEndMs,
      bidAccepted: true,
    },
    nowMs
  );

  assert.equal(res.updated, true);
  assert.equal(res.map[focus.id].extensionCount, 1);
  assert.equal(res.map[focus.id].effectiveEndAtMs, extendedEndMs);

  const snapAfter = computeAuctionProgressSnapshot({
    startAtMs,
    effectiveEndAtMs: res.map[focus.id].effectiveEndAtMs,
    nowMs,
  });
  assert.ok(
    snapAfter.progressPercent < snapBefore.progressPercent,
    'El progreso real debe retroceder suavemente al ampliarse la duración total'
  );
  assert.equal(snapAfter.phaseId, 4);
  assert.equal(snapAfter.message, '¡Últimas 24 horas!');
});

test('B3. Dos ampliaciones consecutivas acumulan extensionCount y recalculan sobre nueva duración total', () => {
  const focus = primaryLiveVehicle;
  const startAtMs = BASE_START_MS;
  const initialEndAtMs = startAtMs + 10 * HOUR_MS;
  const nowMs = initialEndAtMs - 10 * 60 * 1000;
  const base = {
    [focus.id]: {
      vehicleId: focus.id,
      startAtMs,
      initialEndAtMs,
      effectiveEndAtMs: initialEndAtMs,
      extensionCount: 0,
      lastUpdatedAtMs: nowMs,
    },
  };

  const ext1 = applyAuthoritativeAuctionEndTimeUpdate(
    base,
    {
      vehicleId: focus.id,
      newEffectiveEndAtMs: initialEndAtMs + 10 * 60 * 1000,
      bidAccepted: true,
    },
    nowMs
  );
  assert.equal(ext1.updated, true);
  assert.equal(ext1.map[focus.id].extensionCount, 1);

  const ext2 = applyAuthoritativeAuctionEndTimeUpdate(
    ext1.map,
    {
      vehicleId: focus.id,
      newEffectiveEndAtMs: initialEndAtMs + 25 * 60 * 1000,
      bidAccepted: true,
    },
    nowMs + 30_000
  );
  assert.equal(ext2.updated, true);
  assert.equal(ext2.map[focus.id].extensionCount, 2);
  assert.equal(ext2.map[focus.id].effectiveEndAtMs, initialEndAtMs + 25 * 60 * 1000);
});

test('B4. Puja rechazada o no confirmada (bidAccepted: false) nunca amplía ni modifica la barra', () => {
  const focus = primaryLiveVehicle;
  const nowMs = BASE_START_MS + 50 * HOUR_MS;
  const initialSchedules = buildInitialAuctionSchedules(INITIAL_VEHICLES, nowMs);
  const before = initialSchedules[focus.id];

  const rejected = applyAuthoritativeAuctionEndTimeUpdate(
    initialSchedules,
    {
      vehicleId: focus.id,
      newEffectiveEndAtMs: before.effectiveEndAtMs + 30 * 60 * 1000,
      bidAccepted: false,
    },
    nowMs
  );

  assert.equal(rejected.updated, false);
  assert.equal(rejected.reason, 'bid_not_accepted');
  assert.equal(rejected.map[focus.id].effectiveEndAtMs, before.effectiveEndAtMs);
  assert.equal(rejected.map[focus.id].extensionCount, 0);
});

test('B5. Mismo estado reflejado en todas las vistas (Home, Favoritos, Detalle) y persistido tras recarga', () => {
  memoryStorage.clear();
  const nowMs = BASE_START_MS + 90 * HOUR_MS;
  const initial = buildInitialAuctionSchedules(INITIAL_VEHICLES, nowMs);
  const targetId = secondaryLiveVehicle.id;
  const updatedEnd = initial[targetId].effectiveEndAtMs + 15 * 60 * 1000;

  const updated = applyAuthoritativeAuctionEndTimeUpdate(
    initial,
    { vehicleId: targetId, newEffectiveEndAtMs: updatedEnd, bidAccepted: true },
    nowMs
  );
  assert.equal(updated.updated, true);

  const saved = savePersistedAuctionSchedules(updated.map);
  assert.equal(saved.ok, true);
  assert.ok(memoryStorage.has(STORAGE_AUCTION_SCHEDULES_KEY));

  // Simular recarga completa de la aplicación
  const reloadedPersisted = loadPersistedAuctionSchedules();
  const rebuilt = buildInitialAuctionSchedules(
    INITIAL_VEHICLES,
    nowMs + 2000,
    reloadedPersisted
  );
  assert.equal(rebuilt[targetId].effectiveEndAtMs, updatedEnd);
  assert.equal(rebuilt[targetId].extensionCount, 1);

  // Todas las vistas derivan del mismo mapa sincronizado
  const remainingMap = deriveRemainingSecondsMap(
    INITIAL_VEHICLES,
    rebuilt,
    nowMs + 2000
  );
  const expectedRemaining = Math.ceil((updatedEnd - (nowMs + 2000)) / 1000);
  assert.equal(remainingMap[targetId], expectedRemaining);
});

test('B6. Subasta ya finalizada bloquea ampliaciones y reporta fase «ended» (100%)', () => {
  const focus = primaryLiveVehicle;
  const startAtMs = BASE_START_MS;
  const endAtMs = BASE_START_MS + 24 * HOUR_MS;
  const afterEndMs = endAtMs + 1000;
  const schedules = {
    [focus.id]: {
      vehicleId: focus.id,
      startAtMs,
      initialEndAtMs: endAtMs,
      effectiveEndAtMs: endAtMs,
      extensionCount: 0,
      lastUpdatedAtMs: startAtMs,
    },
  };

  const res = applyAuthoritativeAuctionEndTimeUpdate(
    schedules,
    {
      vehicleId: focus.id,
      newEffectiveEndAtMs: endAtMs + 10 * 60 * 1000,
      bidAccepted: true,
    },
    afterEndMs
  );
  assert.equal(res.updated, false);
  assert.equal(res.reason, 'auction_already_ended');

  const snap = computeAuctionProgressSnapshot({
    startAtMs,
    effectiveEndAtMs: endAtMs,
    nowMs: afterEndMs,
  });
  assert.equal(snap.phaseId, 'ended');
  assert.equal(snap.isEnded, true);
  assert.equal(snap.progressPercent, 100);
  assert.equal(snap.remainingSeconds, 0);
});

console.log('\n=== GRUPO C: Pruebas del círculo de información documental ===');

test('C1. El catálogo real produce los 3 estados documentales (verde, naranja, rojo) sin alterar criterios', () => {
  const counts = { verde: 0, naranja: 0, rojo: 0 };
  for (const vehicle of INITIAL_VEHICLES) {
    assert.ok(vehicle.listingDraft, `Vehículo ${vehicle.id} debe tener listingDraft`);
    const status = computeDocumentalStatus(vehicle.listingDraft);
    counts[status.color] += 1;
    assert.ok(status.legendItems.length > 0, `Leyenda documental vacía en ${vehicle.id}`);
    assert.ok(status.shortLabel.length > 0);
    if (status.color === 'rojo') {
      assert.ok(
        status.missingItems.length > 0 || status.legendItems.length > 0,
        `Estado rojo en ${vehicle.id} debe explicar qué falta`
      );
    }
  }
  assert.ok(counts.verde > 0, 'Debe haber vehículos reales en estado verde');
  assert.ok(counts.naranja > 0, 'Debe haber vehículos reales en estado naranja');
  assert.ok(counts.rojo > 0, 'Debe haber vehículos reales en estado rojo');
});

console.log('\n=== GRUPO D: Pruebas del botón PUJAR y control de acceso ===');

const liveVehicle = INITIAL_VEHICLES.find((v) => v.auctionStatus === 'live')!;
const upcomingVehicle = INITIAL_VEHICLES.find(
  (v) => v.auctionStatus === 'upcoming'
)!;

const unverifiedUser: DemoUser = {
  email: 'noverificado@shitbid.es',
  displayName: 'Usuario Sin Verificar',
  keepSignedIn: true,
  verificationStatus: 'unverified',
};

const pendingUser: DemoUser = {
  email: 'pendiente@shitbid.es',
  displayName: 'Usuario Pendiente',
  keepSignedIn: true,
  verificationStatus: 'pending',
};

const verifiedUser: DemoUser = {
  email: 'verificado@shitbid.es',
  displayName: 'Usuario Verificado',
  keepSignedIn: true,
  verificationStatus: 'verified',
};

test('D1. Visitante sin sesión -> exige inicio de sesión (requires_auth)', () => {
  const decision = evaluateBidAccess({
    user: null,
    vehicle: liveVehicle,
    remainingSeconds: liveVehicle.initialRemainingSeconds,
  });
  assert.equal(decision.allowed, false);
  assert.equal(decision.status, 'requires_auth');
  assert.equal(decision.vehicleId, liveVehicle.id);
});

test('D2. Usuario registrado sin verificar -> exige verificación de identidad (requires_verification)', () => {
  const decision = evaluateBidAccess({
    user: unverifiedUser,
    vehicle: liveVehicle,
    remainingSeconds: liveVehicle.initialRemainingSeconds,
  });
  assert.equal(decision.allowed, false);
  assert.equal(decision.status, 'requires_verification');
  assert.equal(decision.verificationStatus, 'unverified');
});

test('D3. Usuario con verificación pendiente -> bloqueado hasta aprobación (requires_verification)', () => {
  const decision = evaluateBidAccess({
    user: pendingUser,
    vehicle: liveVehicle,
    remainingSeconds: liveVehicle.initialRemainingSeconds,
  });
  assert.equal(decision.allowed, false);
  assert.equal(decision.status, 'requires_verification');
  assert.equal(decision.verificationStatus, 'pending');
});

test('D4. Usuario verificado -> acceso autorizado al punto preparado del vehículo concreto (sin ruta falsa)', () => {
  const decision = evaluateBidAccess({
    user: verifiedUser,
    vehicle: liveVehicle,
    remainingSeconds: liveVehicle.initialRemainingSeconds,
  });
  assert.equal(decision.allowed, true);
  assert.equal(decision.status, 'ready_for_individual_bid_page');
  assert.equal(decision.preparedTarget?.targetKind, 'individual_vehicle_bid_page');
  assert.equal(decision.preparedTarget?.vehicleId, liveVehicle.id);
});

test('D5. Subasta próximamente o finalizada -> botón PUJAR no disponible (auction_unavailable)', () => {
  const upcomingDecision = evaluateBidAccess({
    user: verifiedUser,
    vehicle: upcomingVehicle,
    remainingSeconds: upcomingVehicle.startsInSeconds ?? 1000,
  });
  assert.equal(upcomingDecision.allowed, false);
  assert.equal(upcomingDecision.status, 'auction_unavailable');
  assert.equal(upcomingDecision.unavailableReason, 'upcoming');

  const endedDecision = evaluateBidAccess({
    user: verifiedUser,
    vehicle: liveVehicle,
    remainingSeconds: 0,
  });
  assert.equal(endedDecision.allowed, false);
  assert.equal(endedDecision.status, 'auction_unavailable');
  assert.equal(endedDecision.unavailableReason, 'ended');
});

console.log('\n=== GRUPO E: Pruebas de plantilla matriz sobre catálogo real ===');

test('E1. Todos los vehículos reales de INITIAL_VEHICLES producen snapshots válidos y diferenciados', () => {
  memoryStorage.clear();
  const nowMs = Date.UTC(2026, 11, 25, 18, 0, 0);
  const schedules = buildInitialAuctionSchedules(INITIAL_VEHICLES, nowMs);
  const observedPhases = new Set<string | number>();

  for (const v of INITIAL_VEHICLES) {
    const schedule = schedules[v.id];
    assert.ok(schedule, `Falta schedule para ${v.id}`);
    const snap = computeAuctionProgressSnapshot({
      startAtMs: schedule.startAtMs,
      effectiveEndAtMs: schedule.effectiveEndAtMs,
      nowMs,
      auctionStatus: v.auctionStatus,
    });
    assert.ok(snap.progressPercent >= 0 && snap.progressPercent <= 100);
    assert.ok(snap.message.length > 0);
    observedPhases.add(snap.phaseId);
  }

  // En el catálogo real conviven múltiples fases distintas usando la misma plantilla
  assert.ok(
    observedPhases.size >= 4,
    `Se esperaban al menos 4 fases distintas en el catálogo real, se observaron: ${Array.from(observedPhases).join(', ')}`
  );
});

  console.log(`\n✅ TODAS LAS PRUEBAS SUPERADAS (${passed}/${passed})\n`);
}

main().catch((err) => {
  console.error('❌ Error en verificación de fichas de portada:', err);
  process.exit(1);
});
