import assert from 'node:assert/strict';
import module from 'node:module';
import { sanitizeVehicleForPublicView } from '../src/utils/auctionPricing';
import {
  addUserRejectedId,
  addVehicleToUserFavoritesSynced,
  buildMatchDiscoveryQueue,
  computeSwipeThresholdPx,
  evaluateSwipeRelease,
  extractMatchVehicleDisplayMeta,
  getUserFavoriteIds,
  getUserRejectedIds,
  isVehicleEligibleForMatchDiscovery,
  loadFavoritesByUserMap,
  loadRejectedByUserMap,
  RejectedByUserMap,
  rejectVehicleInMatchSynced,
  removeVehicleFromUserFavoritesSynced,
  saveFavoritesByUserMap,
  saveRejectedByUserMap,
  STORAGE_FAVORITES_KEY,
  STORAGE_MATCH_REJECTED_KEY,
  toggleVehicleUserFavoriteSynced,
  UserMatchFavoritesState,
} from '../src/utils/matchDiscovery';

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

async function main() {
  const { INITIAL_VEHICLES } = await import('../src/data/vehicles');

  interface TestResult {
    name: string;
    passed: boolean;
    error?: string;
  }

  const results: TestResult[] = [];

  function runTest(name: string, fn: () => void) {
    try {
      fn();
      results.push({ name, passed: true });
      console.log(`PASS | ${name}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      results.push({ name, passed: false, error: message });
      console.error(`FAIL | ${name}\n       ${message}`);
    }
  }

  const publicCatalog = INITIAL_VEHICLES.map(sanitizeVehicleForPublicView);

  function buildInitialRemainingMap(): Record<string, number> {
    const map: Record<string, number> = {};
    for (const v of publicCatalog) {
      map[v.id] =
        v.auctionStatus === 'upcoming'
          ? v.startsInSeconds ?? v.initialRemainingSeconds
          : v.initialRemainingSeconds;
    }
    return map;
  }

  runTest('1. Fuente real única: solo vehículos en subasta activa (live) y excluye upcoming', () => {
    const remaining = buildInitialRemainingMap();
    const summary = buildMatchDiscoveryQueue({
      catalogVehicles: publicCatalog,
      remainingByVehicle: remaining,
      favoriteIds: [],
      rejectedIds: [],
    });

    const liveCount = publicCatalog.filter((v) => v.auctionStatus === 'live').length;
    const upcomingIds = publicCatalog
      .filter((v) => v.auctionStatus === 'upcoming')
      .map((v) => v.id);

    assert.equal(liveCount > 0, true);
    assert.equal(upcomingIds.length > 0, true);
    assert.equal(summary.eligibleVehicles.length, liveCount);
    assert.equal(summary.queue.length, liveCount);
    assert.equal(summary.emptyKind, 'none');

    for (const upId of upcomingIds) {
      assert.equal(
        summary.queue.some((v) => v.id === upId),
        false,
        `Upcoming vehicle ${upId} must not appear in active discovery`
      );
    }
  });

  runTest('2. Exclusión de subastas finalizadas (remaining === 0) y vehículos adjudicados', () => {
    const remaining = buildInitialRemainingMap();
    const liveList = publicCatalog.filter((v) => v.auctionStatus === 'live');
    const targetLive = liveList[0];
    const secondLive = liveList[1];

    remaining[targetLive.id] = 0;
    const adjudicatedKeys = new Set<string>([secondLive.id.toLowerCase()]);

    assert.equal(
      isVehicleEligibleForMatchDiscovery(targetLive, remaining, adjudicatedKeys),
      false
    );
    assert.equal(
      isVehicleEligibleForMatchDiscovery(secondLive, remaining, adjudicatedKeys),
      false
    );

    const summary = buildMatchDiscoveryQueue({
      catalogVehicles: publicCatalog,
      remainingByVehicle: remaining,
      favoriteIds: [],
      rejectedIds: [],
      adjudicatedKeys,
    });

    assert.equal(summary.queue.some((v) => v.id === targetLive.id), false);
    assert.equal(summary.queue.some((v) => v.id === secondLive.id), false);
  });

  runTest('3. Exclusión de favoritos, rechazados y prevención estricta de duplicados', () => {
    const remaining = buildInitialRemainingMap();
    const liveVehicles = publicCatalog.filter((v) => v.auctionStatus === 'live');
    const likedId = liveVehicles[0].id;
    const rejectedId = liveVehicles[1].id;

    const duplicatedCatalog = [...publicCatalog, liveVehicles[2]];

    const summary = buildMatchDiscoveryQueue({
      catalogVehicles: duplicatedCatalog,
      remainingByVehicle: remaining,
      favoriteIds: [likedId],
      rejectedIds: [rejectedId],
    });

    assert.equal(summary.queue.some((v) => v.id === likedId), false);
    assert.equal(summary.queue.some((v) => v.id === rejectedId), false);

    const uniqueIds = new Set(summary.queue.map((v) => v.id));
    assert.equal(uniqueIds.size, summary.queue.length);
    assert.equal(summary.queue.length, liveVehicles.length - 2);
  });

  runTest('4. Rechazos privados por usuario: no afectan a otros usuarios ni duplican registros', () => {
    let map: RejectedByUserMap = {};
    map = addUserRejectedId(map, 'UsuarioA@shitbid.es', 'renault-megane-3');
    map = addUserRejectedId(map, 'usuarioa@shitbid.es', 'renault-megane-3');
    map = addUserRejectedId(map, 'usuarioa@shitbid.es', 'ford-focus-2');

    assert.deepEqual(getUserRejectedIds(map, 'usuarioa@shitbid.es'), [
      'renault-megane-3',
      'ford-focus-2',
    ]);
    assert.deepEqual(getUserRejectedIds(map, 'otro.usuario@shitbid.es'), []);
  });

  runTest('5. Estados vacíos diferenciados: sin catálogo disponible vs final del garaje', () => {
    const remaining = buildInitialRemainingMap();

    const expiredRemaining: Record<string, number> = {};
    for (const v of publicCatalog) {
      expiredRemaining[v.id] = 0;
    }
    const emptyCatalogSummary = buildMatchDiscoveryQueue({
      catalogVehicles: publicCatalog,
      remainingByVehicle: expiredRemaining,
      favoriteIds: [],
      rejectedIds: [],
    });
    assert.equal(emptyCatalogSummary.emptyKind, 'no_catalog_available');
    assert.equal(emptyCatalogSummary.queue.length, 0);

    const liveIds = publicCatalog
      .filter((v) => v.auctionStatus === 'live')
      .map((v) => v.id);
    const allDiscoveredSummary = buildMatchDiscoveryQueue({
      catalogVehicles: publicCatalog,
      remainingByVehicle: remaining,
      favoriteIds: liveIds.slice(0, 3),
      rejectedIds: liveIds.slice(3),
    });
    assert.equal(allDiscoveredSummary.emptyKind, 'all_discovered');
    assert.equal(allDiscoveredSummary.queue.length, 0);
    assert.equal(allDiscoveredSummary.eligibleVehicles.length, liveIds.length);
  });

  runTest('6. Extracción real de metadatos públicos sin exponer reserva confidencial', () => {
    const liveVehicles = publicCatalog.filter((v) => v.auctionStatus === 'live');
    for (const v of liveVehicles) {
      const meta = extractMatchVehicleDisplayMeta(v);
      assert.equal(meta.title, v.name);
      assert.equal(meta.primaryPhotoUrl, v.imageUrl);
      assert.equal(Boolean(meta.primaryPhotoUrl), true);
      assert.equal(v.listingDraft?.hasReservePrice ?? false, false);
      assert.equal(v.listingDraft?.reservePrice ?? '', '');
    }
  });

  runTest('7. Umbrales de gestos: arrastre corto vuelve a posición; arrastre completo decide', () => {
    const threshold = computeSwipeThresholdPx(380);
    assert.equal(threshold >= 88 && threshold <= 124, true);

    assert.equal(
      evaluateSwipeRelease({ dx: 35, velocityXPxPerMs: 0.1, thresholdPx: threshold }),
      null
    );
    assert.equal(
      evaluateSwipeRelease({ dx: -48, velocityXPxPerMs: -0.2, thresholdPx: threshold }),
      null
    );
    assert.equal(
      evaluateSwipeRelease({
        dx: threshold + 8,
        velocityXPxPerMs: 0.2,
        thresholdPx: threshold,
      }),
      'like'
    );
    assert.equal(
      evaluateSwipeRelease({
        dx: -(threshold + 12),
        velocityXPxPerMs: -0.2,
        thresholdPx: threshold,
      }),
      'reject'
    );
    assert.equal(
      evaluateSwipeRelease({ dx: 72, velocityXPxPerMs: 0.85, thresholdPx: threshold }),
      'like'
    );
    assert.equal(
      evaluateSwipeRelease({ dx: -72, velocityXPxPerMs: -0.85, thresholdPx: threshold }),
      'reject'
    );
    assert.equal(
      evaluateSwipeRelease({ dx: 25, velocityXPxPerMs: 1.2, thresholdPx: threshold }),
      null
    );
  });

  runTest('Prueba A — Rechazo en Match y recuperación mediante Principal', () => {
    const remaining = buildInitialRemainingMap();
    const liveVehicles = publicCatalog.filter((v) => v.auctionStatus === 'live');
    const userEmail = 'usuario.a@shitbid.es';
    const targetId = liveVehicles[0].id;

    // 1. Descartar todos los vehículos en Match (incluido targetId) hasta llegar al final del garaje
    let state: UserMatchFavoritesState = { favoritesByUser: {}, rejectedByUser: {} };
    for (const v of liveVehicles) {
      state = rejectVehicleInMatchSynced(state, userEmail, v.id);
    }

    // 2. Comprobar que targetId queda rechazado y el garaje muestra all_discovered
    assert.equal(getUserRejectedIds(state.rejectedByUser, userEmail).includes(targetId), true);
    const emptyBefore = buildMatchDiscoveryQueue({
      catalogVehicles: publicCatalog,
      remainingByVehicle: remaining,
      favoriteIds: getUserFavoriteIds(state.favoritesByUser, userEmail),
      rejectedIds: getUserRejectedIds(state.rejectedByUser, userEmail),
    });
    assert.equal(emptyBefore.emptyKind, 'all_discovered');
    assert.equal(emptyBefore.queue.length, 0);

    // 3. Añadirlo a Favoritos desde Principal (handleToggleFavorite -> toggleVehicleUserFavoriteSynced)
    const addedFromHome = toggleVehicleUserFavoriteSynced(state, userEmail, targetId);
    assert.equal(addedFromHome.action, 'added');
    state = addedFromHome.nextState;

    // 4. Comprobar que entra en Favoritos y desaparece inmediatamente de rechazados
    assert.equal(getUserFavoriteIds(state.favoritesByUser, userEmail).includes(targetId), true);
    assert.equal(getUserRejectedIds(state.rejectedByUser, userEmail).includes(targetId), false);

    // 5. Eliminarlo de Favoritos desde Principal
    const removedFromHome = toggleVehicleUserFavoriteSynced(state, userEmail, targetId);
    assert.equal(removedFromHome.action, 'removed');
    state = removedFromHome.nextState;

    // 6-7. Volver a Match y comprobar que vuelve a estar disponible (sin ser favorito)
    assert.equal(getUserFavoriteIds(state.favoritesByUser, userEmail).includes(targetId), false);
    assert.equal(getUserRejectedIds(state.rejectedByUser, userEmail).includes(targetId), false);
    const queueAfterReturn = buildMatchDiscoveryQueue({
      catalogVehicles: publicCatalog,
      remainingByVehicle: remaining,
      favoriteIds: getUserFavoriteIds(state.favoritesByUser, userEmail),
      rejectedIds: getUserRejectedIds(state.rejectedByUser, userEmail),
    });
    assert.equal(queueAfterReturn.emptyKind, 'none');
    assert.deepEqual(
      queueAfterReturn.queue.map((v) => v.id),
      [targetId]
    );

    // Confirmación adicional: si vuelve a descartarse en Match, queda nuevamente rechazado
    state = rejectVehicleInMatchSynced(state, userEmail, targetId);
    assert.equal(getUserRejectedIds(state.rejectedByUser, userEmail).includes(targetId), true);
    const queueAfterSecondReject = buildMatchDiscoveryQueue({
      catalogVehicles: publicCatalog,
      remainingByVehicle: remaining,
      favoriteIds: getUserFavoriteIds(state.favoritesByUser, userEmail),
      rejectedIds: getUserRejectedIds(state.rejectedByUser, userEmail),
    });
    assert.equal(queueAfterSecondReject.emptyKind, 'all_discovered');
  });

  runTest('Prueba B — Recuperación eliminando el favorito desde la pantalla Favoritos', () => {
    const remaining = buildInitialRemainingMap();
    const liveVehicles = publicCatalog.filter((v) => v.auctionStatus === 'live');
    const userEmail = 'usuario.b@shitbid.es';
    const targetId = liveVehicles[1].id;

    let state: UserMatchFavoritesState = { favoritesByUser: {}, rejectedByUser: {} };
    // 1. Descartar en Match
    state = rejectVehicleInMatchSynced(state, userEmail, targetId);
    assert.equal(getUserRejectedIds(state.rejectedByUser, userEmail).includes(targetId), true);

    // 2. Añadir a Favoritos desde Principal
    state = addVehicleToUserFavoritesSynced(state, userEmail, targetId);
    assert.equal(getUserFavoriteIds(state.favoritesByUser, userEmail).includes(targetId), true);
    assert.equal(getUserRejectedIds(state.rejectedByUser, userEmail).includes(targetId), false);

    // 3. Quitar de Favoritos desde la pantalla Favoritos (onToggleFavorite -> toggle / remove)
    state = removeVehicleFromUserFavoritesSynced(state, userEmail, targetId);
    assert.equal(getUserFavoriteIds(state.favoritesByUser, userEmail).includes(targetId), false);
    assert.equal(getUserRejectedIds(state.rejectedByUser, userEmail).includes(targetId), false);

    // 4. Volver a Match y verificar que reaparece disponible
    const queueAfterFavoritesRemoval = buildMatchDiscoveryQueue({
      catalogVehicles: publicCatalog,
      remainingByVehicle: remaining,
      favoriteIds: getUserFavoriteIds(state.favoritesByUser, userEmail),
      rejectedIds: getUserRejectedIds(state.rejectedByUser, userEmail),
    });
    assert.equal(
      queueAfterFavoritesRemoval.queue.some((v) => v.id === targetId),
      true
    );
  });

  runTest('Prueba C — Persistencia real en localStorage tras recarga completa', () => {
    const remaining = buildInitialRemainingMap();
    const liveVehicles = publicCatalog.filter((v) => v.auctionStatus === 'live');
    const userEmail = 'persistencia@shitbid.es';
    const targetId = liveVehicles[0].id;

    // Simular window.localStorage aislado para probar exactamente las funciones de producción
    const storageBacking = new Map<string, string>();
    const fakeLocalStorage = {
      getItem: (k: string) => (storageBacking.has(k) ? storageBacking.get(k)! : null),
      setItem: (k: string, v: string) => {
        storageBacking.set(k, String(v));
      },
      removeItem: (k: string) => {
        storageBacking.delete(k);
      },
      clear: () => {
        storageBacking.clear();
      },
    };
    const prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = { localStorage: fakeLocalStorage };

    try {
      // 1. Descartar un vehículo en Match y persistir en localStorage
      let state: UserMatchFavoritesState = {
        favoritesByUser: loadFavoritesByUserMap(userEmail),
        rejectedByUser: loadRejectedByUserMap().map,
      };
      state = rejectVehicleInMatchSynced(state, userEmail, targetId);
      assert.equal(saveFavoritesByUserMap(state.favoritesByUser).ok, true);
      assert.equal(saveRejectedByUserMap(state.rejectedByUser).ok, true);
      assert.equal(
        JSON.parse(storageBacking.get(STORAGE_MATCH_REJECTED_KEY) || '{}')[userEmail].includes(targetId),
        true
      );

      // 2. Añadirlo a Favoritos y persistir en localStorage
      state = toggleVehicleUserFavoriteSynced(state, userEmail, targetId).nextState;
      assert.equal(saveFavoritesByUserMap(state.favoritesByUser).ok, true);
      assert.equal(saveRejectedByUserMap(state.rejectedByUser).ok, true);
      assert.equal(
        JSON.parse(storageBacking.get(STORAGE_MATCH_REJECTED_KEY) || '{}')[userEmail].includes(targetId),
        false,
        'El rechazo debe haberse borrado también en localStorage al añadir a Favoritos'
      );

      // 3. Simular recarga completa: descartar estado en memoria y recargar desde localStorage
      let reloadedState: UserMatchFavoritesState = {
        favoritesByUser: loadFavoritesByUserMap(userEmail),
        rejectedByUser: loadRejectedByUserMap().map,
      };
      assert.equal(getUserFavoriteIds(reloadedState.favoritesByUser, userEmail).includes(targetId), true);
      assert.equal(getUserRejectedIds(reloadedState.rejectedByUser, userEmail).includes(targetId), false);

      // 4. Eliminarlo de Favoritos tras la recarga y persistir
      reloadedState = toggleVehicleUserFavoriteSynced(reloadedState, userEmail, targetId).nextState;
      assert.equal(saveFavoritesByUserMap(reloadedState.favoritesByUser).ok, true);
      assert.equal(saveRejectedByUserMap(reloadedState.rejectedByUser).ok, true);

      // 5. Segunda recarga completa y comprobación de disponibilidad en Match
      const finalState: UserMatchFavoritesState = {
        favoritesByUser: loadFavoritesByUserMap(userEmail),
        rejectedByUser: loadRejectedByUserMap().map,
      };
      assert.equal(getUserFavoriteIds(finalState.favoritesByUser, userEmail).includes(targetId), false);
      assert.equal(getUserRejectedIds(finalState.rejectedByUser, userEmail).includes(targetId), false);

      const queue = buildMatchDiscoveryQueue({
        catalogVehicles: publicCatalog,
        remainingByVehicle: remaining,
        favoriteIds: getUserFavoriteIds(finalState.favoritesByUser, userEmail),
        rejectedIds: getUserRejectedIds(finalState.rejectedByUser, userEmail),
      });
      assert.equal(queue.queue.some((v) => v.id === targetId), true);

      // Compatibilidad con formato legado plano string[] en shitbid_proto_favorites_v1
      storageBacking.set(STORAGE_FAVORITES_KEY, JSON.stringify([targetId]));
      const migrated = loadFavoritesByUserMap(userEmail);
      assert.deepEqual(getUserFavoriteIds(migrated, userEmail), [targetId]);
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = prevWindow;
      }
    }
  });

  runTest('Prueba D — Aislamiento estricto entre usuarios autenticados', () => {
    const remaining = buildInitialRemainingMap();
    const liveVehicles = publicCatalog.filter((v) => v.auctionStatus === 'live');
    const userA = 'UsuarioA@shitbid.es';
    const userB = 'UsuarioB@shitbid.es';
    const sharedVehicleId = liveVehicles[0].id;
    const userBFavoriteId = liveVehicles[1].id;

    let state: UserMatchFavoritesState = { favoritesByUser: {}, rejectedByUser: {} };
    // Ambos descartan sharedVehicleId y Usuario B tiene su propio favorito
    state = rejectVehicleInMatchSynced(state, userA, sharedVehicleId);
    state = rejectVehicleInMatchSynced(state, userB, sharedVehicleId);
    state = addVehicleToUserFavoritesSynced(state, userB, userBFavoriteId);

    // Usuario A añade y luego quita sharedVehicleId en Favoritos
    state = toggleVehicleUserFavoriteSynced(state, userA, sharedVehicleId).nextState;
    assert.equal(getUserFavoriteIds(state.favoritesByUser, userA).includes(sharedVehicleId), true);
    assert.equal(getUserFavoriteIds(state.favoritesByUser, userB).includes(sharedVehicleId), false);
    assert.equal(getUserRejectedIds(state.rejectedByUser, userA).includes(sharedVehicleId), false);
    assert.equal(getUserRejectedIds(state.rejectedByUser, userB).includes(sharedVehicleId), true);

    state = toggleVehicleUserFavoriteSynced(state, userA, sharedVehicleId).nextState;

    // Usuario A recupera sharedVehicleId en Match; Usuario B sigue teniéndolo rechazado y conserva su favorito
    const queueA = buildMatchDiscoveryQueue({
      catalogVehicles: publicCatalog,
      remainingByVehicle: remaining,
      favoriteIds: getUserFavoriteIds(state.favoritesByUser, userA),
      rejectedIds: getUserRejectedIds(state.rejectedByUser, userA),
    });
    const queueB = buildMatchDiscoveryQueue({
      catalogVehicles: publicCatalog,
      remainingByVehicle: remaining,
      favoriteIds: getUserFavoriteIds(state.favoritesByUser, userB),
      rejectedIds: getUserRejectedIds(state.rejectedByUser, userB),
    });

    assert.equal(queueA.queue.some((v) => v.id === sharedVehicleId), true);
    assert.equal(queueA.queue.some((v) => v.id === userBFavoriteId), true);
    assert.equal(queueB.queue.some((v) => v.id === sharedVehicleId), false);
    assert.equal(queueB.queue.some((v) => v.id === userBFavoriteId), false);
    assert.deepEqual(getUserFavoriteIds(state.favoritesByUser, userB), [userBFavoriteId]);
  });

  runTest('Prueba E — Vehículos no elegibles nunca reaparecen en Match al quitar favorito', () => {
    const remaining = buildInitialRemainingMap();
    const liveVehicles = publicCatalog.filter((v) => v.auctionStatus === 'live');
    const upcomingVehicle = publicCatalog.find((v) => v.auctionStatus === 'upcoming');
    assert.ok(upcomingVehicle, 'Debe existir un vehículo upcoming en el catálogo real');

    const userEmail = 'elegibilidad@shitbid.es';
    const endedId = liveVehicles[0].id;
    const adjudicatedId = liveVehicles[1].id;
    const withFinalPriceId = liveVehicles[2].id;
    const upcomingId = upcomingVehicle.id;

    // Simular subasta finalizada, vehículo adjudicado por expediente y vehículo con finalPrice
    remaining[endedId] = 0;
    const adjudicatedKeys = new Set<string>([adjudicatedId.toLowerCase()]);
    const mutatedCatalog = publicCatalog.map((v) =>
      v.id === withFinalPriceId ? { ...v, finalPrice: 4200 } : v
    );

    let state: UserMatchFavoritesState = { favoritesByUser: {}, rejectedByUser: {} };
    for (const id of [endedId, adjudicatedId, withFinalPriceId, upcomingId]) {
      state = rejectVehicleInMatchSynced(state, userEmail, id);
      state = addVehicleToUserFavoritesSynced(state, userEmail, id);
      state = removeVehicleFromUserFavoritesSynced(state, userEmail, id);
    }

    const queue = buildMatchDiscoveryQueue({
      catalogVehicles: mutatedCatalog,
      remainingByVehicle: remaining,
      favoriteIds: getUserFavoriteIds(state.favoritesByUser, userEmail),
      rejectedIds: getUserRejectedIds(state.rejectedByUser, userEmail),
      adjudicatedKeys,
    });

    for (const ineligibleId of [endedId, adjudicatedId, withFinalPriceId, upcomingId]) {
      assert.equal(
        queue.queue.some((v) => v.id === ineligibleId),
        false,
        `El vehículo no elegible ${ineligibleId} nunca debe reaparecer en Match`
      );
    }
  });

  runTest('Prueba F — Sin duplicados en cola de Match, Favoritos ni Rechazados tras ciclos repetidos', () => {
    const remaining = buildInitialRemainingMap();
    const liveVehicles = publicCatalog.filter((v) => v.auctionStatus === 'live');
    const userEmail = 'sin.duplicados@shitbid.es';
    const targetId = liveVehicles[0].id;

    let state: UserMatchFavoritesState = { favoritesByUser: {}, rejectedByUser: {} };

    // Ejecutar múltiples ciclos repetidos de descarte, favorito desde Principal/Match y eliminación
    for (let cycle = 0; cycle < 3; cycle++) {
      state = rejectVehicleInMatchSynced(state, userEmail, targetId);
      state = rejectVehicleInMatchSynced(state, userEmail, targetId);
      state = addVehicleToUserFavoritesSynced(state, userEmail, targetId);
      state = addVehicleToUserFavoritesSynced(state, userEmail, targetId);
      state = removeVehicleFromUserFavoritesSynced(state, userEmail, targetId);
    }

    const duplicatedCatalog = [...publicCatalog, liveVehicles[0], liveVehicles[0]];
    const queue = buildMatchDiscoveryQueue({
      catalogVehicles: duplicatedCatalog,
      remainingByVehicle: remaining,
      favoriteIds: getUserFavoriteIds(state.favoritesByUser, userEmail),
      rejectedIds: getUserRejectedIds(state.rejectedByUser, userEmail),
    });

    const occurrencesInQueue = queue.queue.filter((v) => v.id === targetId).length;
    assert.equal(occurrencesInQueue, 1, 'El vehículo recuperado debe aparecer exactamente una vez');
    assert.equal(new Set(queue.queue.map((v) => v.id)).size, queue.queue.length);
    assert.equal(
      new Set(getUserFavoriteIds(state.favoritesByUser, userEmail)).size,
      getUserFavoriteIds(state.favoritesByUser, userEmail).length
    );
    assert.equal(
      new Set(getUserRejectedIds(state.rejectedByUser, userEmail)).size,
      getUserRejectedIds(state.rejectedByUser, userEmail).length
    );
  });

  const failedCount = results.filter((r) => !r.passed).length;
  console.log(`\nResumen: ${results.length - failedCount}/${results.length} pruebas superadas.`);
  if (failedCount > 0) {
    process.exit(1);
  }
}

void main();
