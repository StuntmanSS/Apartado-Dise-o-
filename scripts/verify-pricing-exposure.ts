import assert from 'node:assert/strict';
import module from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  calculateStartingPrice,
  evaluateAuctionOutcome,
  sanitizeDraftForPublicView,
  sanitizeVehicleForPublicView,
  validateAuctionPricing,
} from '../src/utils/auctionPricing';

// Permite importar componentes y catálogo con assets .jpg gestionados por Vite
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
  const { INITIAL_VEHICLES, formatEuro } = await import('../src/data/vehicles');
  const { VehicleDetailScreen } = await import(
    '../src/screens/VehicleDetailScreen'
  );

  let passed = 0;
  function test(name: string, fn: () => void) {
    fn();
    passed += 1;
    console.log(`  ✔ ${name}`);
  }

  console.log('\n=== AUDITORÍA DE EXPOSICIÓN: ORIENTATIVO Y PRECIO DE SALIDA ===');

  test('1. sanitizeVehicleForPublicView elimina orientativePrice, startingPrice y campos derivados en todo el catálogo', () => {
    for (const rawVehicle of INITIAL_VEHICLES) {
      // Comprobar que el modelo interno sigue conservando sus valores originales
      assert.equal(typeof rawVehicle.orientativePrice, 'number');
      assert.equal(typeof rawVehicle.startingPrice, 'number');

      const pub = sanitizeVehicleForPublicView(rawVehicle);
      assert.equal('orientativePrice' in pub, false, `orientativePrice no debe existir en ${rawVehicle.id}`);
      assert.equal('startingPrice' in pub, false, `startingPrice no debe existir en ${rawVehicle.id}`);
      assert.equal(pub.orientativePrice, undefined);
      assert.equal(pub.startingPrice, undefined);
      assert.equal(pub.currentBid, rawVehicle.currentBid);
      assert.equal(pub.bidCount, rawVehicle.bidCount);

      if (pub.listingDraft) {
        assert.equal(pub.listingDraft.orientativePrice, null);
        assert.equal(pub.listingDraft.orientativePriceSource, undefined);
        assert.equal(pub.listingDraft.calculatedStartingPrice, null);
        assert.equal(pub.listingDraft.reservePrice, '');
        assert.equal(pub.listingDraft.hasReservePrice, false);
      }
    }
  });

  test('2. sanitizeDraftForPublicView purga orientativePrice, calculatedStartingPrice y reserva', () => {
    const sampleDraft = INITIAL_VEHICLES[0].listingDraft!;
    const clean = sanitizeDraftForPublicView({
      ...sampleDraft,
      orientativePrice: 9000,
      orientativePriceSource: 'shitbid_admin',
      calculatedStartingPrice: 1800,
      hasReservePrice: true,
      reservePrice: '7500',
    });
    assert.equal(clean.orientativePrice, null);
    assert.equal(clean.orientativePriceSource, undefined);
    assert.equal(clean.calculatedStartingPrice, null);
    assert.equal(clean.hasReservePrice, false);
    assert.equal(clean.reservePrice, '');
  });

  test('3. Ficha individual completa (live) no renderiza orientativo ni salida para ningún rol (visitante, registrado, verificado, admin)', () => {
    const rawFirebird = INITIAL_VEHICLES.find((v) => v.id === 'pontiac-firebird')!;
    const roles = ['visitante', 'registrado', 'verificado', 'administrador'] as const;

    for (const role of roles) {
      // Probamos tanto con el objeto público sanitizado como en defensa en profundidad con el objeto sin sanitizar
      for (const candidate of [sanitizeVehicleForPublicView(rawFirebird), rawFirebird]) {
        const html = renderToStaticMarkup(
          React.createElement(VehicleDetailScreen, {
            vehicle: candidate,
            remainingSeconds: rawFirebird.initialRemainingSeconds,
            isFavorite: role !== 'visitante',
            onToggleFavorite: () => {},
            onBidClick: () => {},
            onBack: () => {},
            onBackHome: () => {},
          })
        );

        assert.equal(/Precio de salida/i.test(html), false, `[${role}] No debe aparecer «Precio de salida»`);
        assert.equal(/Orientativo SHITBID/i.test(html), false, `[${role}] No debe aparecer «Orientativo SHITBID»`);
        assert.equal(/Salida:/i.test(html), false, `[${role}] No debe aparecer «Salida:»`);
        assert.equal(html.includes(formatEuro(rawFirebird.orientativePrice!)), false, `[${role}] No debe aparecer el importe orientativo`);
        assert.equal(html.includes(formatEuro(rawFirebird.startingPrice!)), false, `[${role}] No debe aparecer el importe de salida`);

        // Debe seguir mostrando puja actual y número de pujas reales
        assert.ok(html.includes('Puja actual'), `[${role}] Debe mostrar «Puja actual»`);
        assert.ok(html.includes(formatEuro(rawFirebird.currentBid)), `[${role}] Debe mostrar la puja actual real`);
        assert.ok(
          html.includes(`${rawFirebird.bidCount} pujas registradas`),
          `[${role}] Debe mostrar el número real de pujas`
        );
      }
    }
  });

  test('4. Ficha individual de subasta próximamente (upcoming) y vista provisional sin draft tampoco exponen salida ni orientativo', () => {
    const rawUpcoming = INITIAL_VEHICLES.find((v) => v.auctionStatus === 'upcoming')!;
    const htmlUpcoming = renderToStaticMarkup(
      React.createElement(VehicleDetailScreen, {
        vehicle: rawUpcoming,
        remainingSeconds: rawUpcoming.startsInSeconds ?? 3600,
        isFavorite: false,
        onToggleFavorite: () => {},
        onBidClick: () => {},
        onBack: () => {},
        onBackHome: () => {},
      })
    );

    assert.equal(/Precio de salida/i.test(htmlUpcoming), false);
    assert.equal(/Orientativo SHITBID/i.test(htmlUpcoming), false);
    assert.equal(htmlUpcoming.includes(formatEuro(rawUpcoming.orientativePrice!)), false);
    assert.equal(htmlUpcoming.includes(formatEuro(rawUpcoming.startingPrice!)), false);
    assert.ok(htmlUpcoming.includes('Apertura programada'));

    // Variante provisional (!draft)
    const rawLive = INITIAL_VEHICLES.find((v) => v.id === 'ford-focus-2')!;
    const provisionalHtml = renderToStaticMarkup(
      React.createElement(VehicleDetailScreen, {
        vehicle: { ...rawLive, listingDraft: undefined },
        remainingSeconds: rawLive.initialRemainingSeconds,
        isFavorite: false,
        onToggleFavorite: () => {},
        onBidClick: () => {},
        onBack: () => {},
        onBackHome: () => {},
      })
    );
    assert.equal(/Precio de salida/i.test(provisionalHtml), false);
    assert.equal(/Orientativo SHITBID/i.test(provisionalHtml), false);
    assert.equal(/Salida:/i.test(provisionalHtml), false);
    assert.equal(provisionalHtml.includes(formatEuro(rawLive.orientativePrice!)), false);
    assert.equal(provisionalHtml.includes(formatEuro(rawLive.startingPrice!)), false);
    assert.ok(provisionalHtml.includes(formatEuro(rawLive.currentBid)));
  });

  test('5. Cálculos internos intactos (20 % salida, validación reserva y evaluación de adjudicación)', () => {
    assert.equal(calculateStartingPrice(5500), 1100);
    assert.equal(calculateStartingPrice(3500), 700);

    // Reserva por debajo del 20 % rechazada
    const belowStart = validateAuctionPricing({
      orientativePrice: 5000,
      reserveChoice: 'with_reserve',
      reservePrice: 900,
    });
    assert.equal(belowStart.valid, false);
    assert.ok(belowStart.errors.some((e) => e.code === 'RESERVE_BELOW_STARTING_PRICE'));

    // Manipulación manual del precio de salida rechazada
    const tampered = validateAuctionPricing({
      orientativePrice: 5000,
      reserveChoice: 'without_reserve',
      noReserveAccepted: true,
      clientStartingPrice: 1200,
    });
    assert.equal(tampered.valid, false);
    assert.ok(tampered.errors.some((e) => e.code === 'STARTING_PRICE_TAMPERED'));

    // Adjudicación con reserva alcanzada
    const outcome = evaluateAuctionOutcome({
      orientativePrice: 5000,
      startingPrice: 1000,
      hasReservePrice: true,
      reservePrice: 3500,
      highestBid: 3800,
    });
    assert.equal(outcome.awarded, true);
    assert.equal(outcome.finalPrice, 3800);
  });

  console.log(`\n✅ AUDITORÍA COMPLETADA (${passed}/${passed} pruebas superadas)\n`);
}

main().catch((err) => {
  console.error('❌ Error en auditoría de exposición:', err);
  process.exit(1);
});
