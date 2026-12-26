import assert from 'node:assert/strict';
import fs from 'node:fs';
import module from 'node:module';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  canOpenBidShortcut,
  computeSafeScrollTargetY,
  doesScrollIntentMatchButton,
  findVisibleDetailBidButton,
  PendingBidScrollIntent,
} from '../src/utils/bidShortcutNavigation';
import { evaluateBidAccess } from '../src/utils/auctionProgress';
import { DemoUser, Vehicle } from '../src/types';

// Permite importar componentes y catálogo con assets .jpg/.png gestionados por Vite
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
  const { sanitizeVehicleForPublicView } = await import(
    '../src/utils/auctionPricing'
  );
  const { VehicleDetailScreen } = await import(
    '../src/screens/VehicleDetailScreen'
  );
  const { SearchScreen } = await import('../src/screens/SearchScreen');
  const { FavoritesScreen } = await import('../src/screens/FavoritesScreen');
  const { VehicleCard } = await import('../src/components/VehicleCard');

  const publicVehicles = INITIAL_VEHICLES.map((v) =>
    sanitizeVehicleForPublicView(v)
  );
  const liveVehicleA = publicVehicles.find((v) => v.id === 'ford-focus-2')!;
  const liveVehicleB = publicVehicles.find((v) => v.id === 'pontiac-firebird')!;
  const upcomingVehicle = publicVehicles.find(
    (v) => v.auctionStatus === 'upcoming'
  )!;

  assert.ok(liveVehicleA, 'Debe existir ford-focus-2 en el catálogo');
  assert.ok(liveVehicleB, 'Debe existir pontiac-firebird en el catálogo');
  assert.ok(upcomingVehicle, 'Debe existir un vehículo upcoming en el catálogo');

  const appSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/App.tsx'),
    'utf8'
  );
  const detailSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/screens/VehicleDetailScreen.tsx'),
    'utf8'
  );

  let passed = 0;
  function test(name: string, fn: () => void) {
    fn();
    passed += 1;
    console.log(`  ✔ ${name}`);
  }

  console.log(
    '\n=== VERIFICACIÓN DEL ACCESO DIRECTO PUJAR Y CONTROL DE ACCESO EN FICHA ==='
  );

  test('1. Primer botón PUJAR en Portada (VehicleCard) apunta al vehicle.id exacto y habilita acceso directo en subasta activa', () => {
    const html = renderToStaticMarkup(
      React.createElement(VehicleCard, {
        vehicle: liveVehicleA,
        remainingSeconds: liveVehicleA.initialRemainingSeconds,
        nowMs: Date.now(),
        isFavorite: false,
        onToggleFavorite: () => {},
        onOpenVehicle: () => {},
        onBidClick: () => {},
      })
    );
    assert.ok(
      html.includes(`Pujar por ${liveVehicleA.name}`),
      'VehicleCard debe renderizar el botón PUJAR con aria-label del vehículo exacto'
    );
    assert.equal(
      canOpenBidShortcut(liveVehicleA, liveVehicleA.initialRemainingSeconds),
      true
    );
    assert.ok(
      appSource.includes('onBidClick={handleCardBidShortcut}'),
      'HomeScreen debe usar handleCardBidShortcut como primer botón PUJAR'
    );
  });

  test('2. Primer botón PUJAR en Favoritos (FavoritesScreen) reutiliza acceso directo y preserva vehicle.id exacto', () => {
    const html = renderToStaticMarkup(
      React.createElement(FavoritesScreen, {
        vehicles: publicVehicles,
        remainingByVehicle: {
          [liveVehicleB.id]: liveVehicleB.initialRemainingSeconds,
        },
        auctionSchedules: {},
        nowMs: Date.now(),
        favoriteIds: [liveVehicleB.id],
        onToggleFavorite: () => {},
        onOpenVehicle: () => {},
        onBidClick: () => {},
        onOpenDiscoverMatch: () => {},
      })
    );
    assert.ok(
      html.includes(`Pujar por ${liveVehicleB.name}`),
      'FavoritesScreen debe exponer el botón PUJAR del vehículo favorito exacto'
    );
    const favMatches = appSource.match(
      /<FavoritesScreen[\s\S]*?onBidClick=\{handleCardBidShortcut\}/
    );
    assert.ok(
      favMatches,
      'FavoritesScreen en App.tsx debe conectar onBidClick={handleCardBidShortcut}'
    );
  });

  test('3. Primer botón PUJAR en Buscador (SearchScreen) aparece en subastas activas y se omite/bloquea en upcoming o finalizadas', () => {
    const htmlLive = renderToStaticMarkup(
      React.createElement(SearchScreen, {
        query: 'Ford Focus',
        onQueryChange: () => {},
        vehicles: [liveVehicleA, upcomingVehicle],
        remainingByVehicle: {
          [liveVehicleA.id]: liveVehicleA.initialRemainingSeconds,
          [upcomingVehicle.id]: upcomingVehicle.startsInSeconds ?? 7200,
        },
        onSelectVehicle: () => {},
        onBidClick: () => {},
      })
    );
    assert.ok(
      htmlLive.includes(`Pujar por ${liveVehicleA.name}`),
      'SearchScreen debe renderizar botón PUJAR para resultados activos'
    );

    const htmlUnavailable = renderToStaticMarkup(
      React.createElement(SearchScreen, {
        query: '',
        onQueryChange: () => {},
        vehicles: [liveVehicleA, upcomingVehicle],
        remainingByVehicle: {
          [liveVehicleA.id]: 0,
          [upcomingVehicle.id]: upcomingVehicle.startsInSeconds ?? 7200,
        },
        onSelectVehicle: () => {},
        onBidClick: () => {},
      })
    );
    assert.equal(
      htmlUnavailable.includes(`Pujar por ${liveVehicleA.name}`),
      false,
      'SearchScreen no debe mostrar PUJAR activo si remainingSeconds <= 0'
    );
    assert.equal(
      htmlUnavailable.includes(`Pujar por ${upcomingVehicle.name}`),
      false,
      'SearchScreen no debe mostrar PUJAR activo para subastas upcoming'
    );
  });

  test('4. Localización del botón real visible en ficha (móvil vs escritorio) ignorando duplicado responsive oculto', () => {
    const fakeHiddenBtn = {
      dataset: { bidVehicleId: liveVehicleA.id },
      getBoundingClientRect: () => ({ width: 0, height: 0, top: 0, bottom: 0 }),
    };
    const fakeWrongVehicleBtn = {
      dataset: { bidVehicleId: liveVehicleB.id },
      getBoundingClientRect: () => ({ width: 280, height: 48, top: 640, bottom: 688 }),
    };
    const fakeVisibleBtn = {
      dataset: { bidVehicleId: liveVehicleA.id },
      getBoundingClientRect: () => ({ width: 320, height: 48, top: 720, bottom: 768 }),
    };
    const mockContainer = {
      querySelectorAll: () => [
        fakeHiddenBtn,
        fakeWrongVehicleBtn,
        fakeVisibleBtn,
      ],
    } as unknown as ParentNode;

    const found = findVisibleDetailBidButton(mockContainer, liveVehicleA.id);
    assert.equal(
      found,
      fakeVisibleBtn,
      'Debe seleccionar únicamente el botón visible cuyo data-bid-vehicle-id coincide exactamente'
    );

    const notFound = findVisibleDetailBidButton(mockContainer, 'inexistente-id');
    assert.equal(notFound, null);
  });

  test('5. Cálculo de scroll seguro deja contexto encima y evita solapamiento con TopHeader y BottomNav (móvil y escritorio)', () => {
    // Escenario móvil típico (iPhone SE / Android 390x667)
    const mobileScroll = computeSafeScrollTargetY({
      elementTopInViewport: 920,
      elementHeight: 48,
      currentScrollY: 0,
      viewportHeight: 667,
      documentScrollHeight: 2800,
      topObstructionPx: 66,
      bottomObstructionPx: 84,
      contextMarginAbovePx: 160,
    });
    assert.ok(mobileScroll.targetScrollY > 0, 'Debe desplazar hacia abajo hasta el botón');
    assert.equal(mobileScroll.isClearOfTop, true, 'No debe quedar tapado por cabecera superior');
    assert.equal(mobileScroll.isClearOfBottom, true, 'No debe quedar tapado por BottomNav');
    assert.ok(
      mobileScroll.resultingTopInViewport >= 66 + 100,
      'Debe dejar margen visual de contexto suficiente encima del botón en móvil'
    );
    assert.ok(
      mobileScroll.resultingBottomInViewport <= 667 - 84 - 16,
      'Debe dejar holgura clara por encima de la barra fija inferior'
    );

    // Escenario escritorio (1280x900)
    const desktopScroll = computeSafeScrollTargetY({
      elementTopInViewport: 1120,
      elementHeight: 48,
      currentScrollY: 0,
      viewportHeight: 900,
      documentScrollHeight: 2600,
      topObstructionPx: 66,
      bottomObstructionPx: 84,
      contextMarginAbovePx: 160,
    });
    assert.equal(desktopScroll.isClearOfTop, true);
    assert.equal(desktopScroll.isClearOfBottom, true);
    assert.ok(desktopScroll.resultingTopInViewport >= 66 + 150);
  });

  test('6. Prevención de scroll prematuro (botón no visible) o duplicado (requestId ya consumido)', () => {
    const intent: PendingBidScrollIntent = {
      vehicleId: liveVehicleA.id,
      requestId: 4,
    };

    // Botón aún no visible en layout
    assert.equal(
      doesScrollIntentMatchButton({
        intent,
        activeVehicleId: liveVehicleA.id,
        buttonVehicleId: liveVehicleA.id,
        isButtonVisible: false,
        lastConsumedRequestId: 3,
      }),
      false
    );

    // Botón ya visible y requestId nuevo -> válido
    assert.equal(
      doesScrollIntentMatchButton({
        intent,
        activeVehicleId: liveVehicleA.id,
        buttonVehicleId: liveVehicleA.id,
        isButtonVisible: true,
        lastConsumedRequestId: 3,
      }),
      true
    );

    // Mismo requestId ya consumido -> NO repite scroll
    assert.equal(
      doesScrollIntentMatchButton({
        intent,
        activeVehicleId: liveVehicleA.id,
        buttonVehicleId: liveVehicleA.id,
        isButtonVisible: true,
        lastConsumedRequestId: 4,
      }),
      false
    );
  });

  test('7. Cancelación limpia si el usuario interrumpe la navegación o sale de la ficha', () => {
    assert.equal(
      doesScrollIntentMatchButton({
        intent: null,
        activeVehicleId: liveVehicleA.id,
        buttonVehicleId: liveVehicleA.id,
        isButtonVisible: true,
        lastConsumedRequestId: 0,
      }),
      false
    );
    assert.ok(
      appSource.includes("if (activeScreen !== 'vehicle-detail')"),
      'App.tsx debe cancelar pendingBidScrollIntent al abandonar vehicle-detail'
    );
    assert.ok(
      detailSource.includes('cancelAnimationFrame(rafId)'),
      'VehicleDetailScreen debe cancelar frames pendientes al desmontar o cambiar de vehículo'
    );
  });

  test('8. Aislamiento estricto por vehicle.id: una intención del Vehículo A nunca dispara scroll en el Vehículo B', () => {
    const intentForA: PendingBidScrollIntent = {
      vehicleId: liveVehicleA.id,
      requestId: 7,
    };

    // Ficha activa es B, botón es B
    assert.equal(
      doesScrollIntentMatchButton({
        intent: intentForA,
        activeVehicleId: liveVehicleB.id,
        buttonVehicleId: liveVehicleB.id,
        isButtonVisible: true,
        lastConsumedRequestId: 0,
      }),
      false
    );

    // Ficha activa es A, pero el botón encontrado pertenece a B
    assert.equal(
      doesScrollIntentMatchButton({
        intent: intentForA,
        activeVehicleId: liveVehicleA.id,
        buttonVehicleId: liveVehicleB.id,
        isButtonVisible: true,
        lastConsumedRequestId: 0,
      }),
      false
    );
  });

  test('9. Segundo botón en ficha como visitante: requiere autenticación y conserva el vehicle.id exacto', () => {
    const decision = evaluateBidAccess({
      user: null,
      vehicle: liveVehicleA,
      remainingSeconds: liveVehicleA.initialRemainingSeconds,
    });
    assert.equal(decision.status, 'requires_auth');
    assert.equal(decision.vehicleId, liveVehicleA.id);
    assert.ok(
      appSource.includes("if (intent.type === 'bid')"),
      'Tras iniciar sesión, applyPendingIntent debe restaurar el flujo de puja del vehicleId exacto'
    );
    assert.ok(
      appSource.includes('handleDetailBidAction(intent.vehicleId, loggedUser)'),
      'applyPendingIntent debe reevaluar el control de acceso sobre el vehicle.id exacto'
    );
  });

  test('10. Segundo botón en ficha como usuario sin verificar o pendiente: exige verificación y nunca autoverifica', () => {
    const unverifiedUser: DemoUser = {
      email: 'sin.verificar@shitbid.es',
      displayName: 'Usuario Sin Verificar',
      keepSignedIn: false,
      verificationStatus: 'unverified',
    };
    const pendingUser: DemoUser = {
      email: 'pendiente@shitbid.es',
      displayName: 'Usuario Pendiente',
      keepSignedIn: false,
      verificationStatus: 'pending',
    };

    const resUnverified = evaluateBidAccess({
      user: unverifiedUser,
      vehicle: liveVehicleA,
      remainingSeconds: liveVehicleA.initialRemainingSeconds,
    });
    assert.equal(resUnverified.status, 'requires_verification');
    assert.equal(resUnverified.vehicleId, liveVehicleA.id);
    assert.equal(unverifiedUser.verificationStatus, 'unverified');

    const resPending = evaluateBidAccess({
      user: pendingUser,
      vehicle: liveVehicleB,
      remainingSeconds: liveVehicleB.initialRemainingSeconds,
    });
    assert.equal(resPending.status, 'requires_verification');
    assert.equal(resPending.vehicleId, liveVehicleB.id);
    assert.equal(pendingUser.verificationStatus, 'pending');
  });

  test('11. Segundo botón en ficha como usuario verificado: autoriza acceso preparado con vehicle.id exacto', () => {
    const verifiedUser: DemoUser = {
      email: 'verificado@shitbid.es',
      displayName: 'Usuario Verificado',
      keepSignedIn: true,
      verificationStatus: 'verified',
    };
    const decision = evaluateBidAccess({
      user: verifiedUser,
      vehicle: liveVehicleB,
      remainingSeconds: liveVehicleB.initialRemainingSeconds,
    });
    assert.equal(decision.status, 'ready_for_individual_bid_page');
    assert.equal(decision.vehicleId, liveVehicleB.id);
  });

  test('12. No usa página provisional (bid-pending), no redirige a Mis pujas (bids) y marca el botón real con data-bid-cta', () => {
    const detailHtml = renderToStaticMarkup(
      React.createElement(VehicleDetailScreen, {
        vehicle: liveVehicleA,
        remainingSeconds: liveVehicleA.initialRemainingSeconds,
        isFavorite: false,
        onToggleFavorite: () => {},
        onBidClick: () => {},
        onBack: () => {},
        onBackHome: () => {},
      })
    );
    assert.ok(
      detailHtml.includes('data-bid-cta="true"'),
      'VehicleDetailScreen debe marcar el botón real con data-bid-cta="true"'
    );
    assert.ok(
      detailHtml.includes(`data-bid-vehicle-id="${liveVehicleA.id}"`),
      'VehicleDetailScreen debe asociar data-bid-vehicle-id al vehicle.id exacto'
    );
    assert.ok(detailHtml.includes('Pujar por este vehículo'));

    // Extraer handleDetailBidAction de App.tsx y comprobar que no navega a 'bid-pending' ni a 'bids'
    const detailActionBlock = appSource.slice(
      appSource.indexOf('const handleDetailBidAction'),
      appSource.indexOf('const handleLoginSubmit')
    );
    assert.equal(
      detailActionBlock.includes("'bid-pending'"),
      false,
      'handleDetailBidAction no debe redirigir a bid-pending'
    );
    assert.equal(
      detailActionBlock.includes("'bids'"),
      false,
      'handleDetailBidAction no debe redirigir a Mis pujas (bids)'
    );
  });

  test('13. Subastas próximamente (upcoming) y finalizadas (<= 0 s) bloqueadas en ambos botones', () => {
    const verifiedUser: DemoUser = {
      email: 'verificado@shitbid.es',
      displayName: 'Usuario Verificado',
      keepSignedIn: true,
      verificationStatus: 'verified',
    };

    // Upcoming
    assert.equal(
      canOpenBidShortcut(upcomingVehicle, upcomingVehicle.startsInSeconds ?? 3600),
      false
    );
    assert.equal(
      evaluateBidAccess({
        user: verifiedUser,
        vehicle: upcomingVehicle,
        remainingSeconds: upcomingVehicle.startsInSeconds ?? 3600,
      }).status,
      'auction_unavailable'
    );

    // Finalizada (0s y -5s)
    assert.equal(canOpenBidShortcut(liveVehicleA, 0), false);
    assert.equal(canOpenBidShortcut(liveVehicleA, -5), false);
    assert.equal(
      evaluateBidAccess({
        user: verifiedUser,
        vehicle: liveVehicleA,
        remainingSeconds: 0,
      }).status,
      'auction_unavailable'
    );

    // En la ficha de subasta finalizada, el botón queda deshabilitado con texto «Subasta finalizada»
    const endedHtml = renderToStaticMarkup(
      React.createElement(VehicleDetailScreen, {
        vehicle: liveVehicleA,
        remainingSeconds: 0,
        isFavorite: false,
        onToggleFavorite: () => {},
        onBidClick: () => {},
        onBack: () => {},
        onBackHome: () => {},
      })
    );
    assert.ok(endedHtml.includes('Subasta finalizada'));
    assert.ok(
      /button[^>]*disabled/.test(endedHtml),
      'El botón de puja debe estar deshabilitado cuando remainingSeconds <= 0'
    );

    // En la ficha de subasta upcoming, no existe CTA activo de puja
    const upcomingHtml = renderToStaticMarkup(
      React.createElement(VehicleDetailScreen, {
        vehicle: upcomingVehicle as Vehicle,
        remainingSeconds: upcomingVehicle.startsInSeconds ?? 3600,
        isFavorite: false,
        onToggleFavorite: () => {},
        onBidClick: () => {},
        onBack: () => {},
        onBackHome: () => {},
      })
    );
    assert.equal(
      upcomingHtml.includes('data-bid-cta="true"'),
      false,
      'Las subastas próximamente no deben exponer un botón activo de puja'
    );
  });

  test('14. Scroll automático sincronizado por requestAnimationFrame sin temporizadores arbitrarios (setTimeout)', () => {
    const scrollEffectSlice = detailSource.slice(
      detailSource.indexOf('useEffect(() => {'),
      detailSource.indexOf('const isUpcoming =')
    );
    assert.ok(
      scrollEffectSlice.includes('requestAnimationFrame'),
      'El scroll automático debe sincronizarse con requestAnimationFrame'
    );
    assert.equal(
      scrollEffectSlice.includes('setTimeout'),
      false,
      'El scroll automático no debe depender de setTimeout arbitrarios'
    );
  });

  console.log(
    `\n✅ VERIFICACIÓN COMPLETADA (${passed}/${passed} pruebas superadas)\n`
  );
}

main().catch((err) => {
  console.error('❌ Error en verificación del acceso directo PUJAR:', err);
  process.exit(1);
});
