import assert from 'node:assert/strict';
import {
  PAYMENT_DEADLINE_HOURS,
  REQUIRED_BUYER_COMMISSION_EUR,
  REQUIRED_SELLER_COMMISSION_EUR,
  buildDemoReceiptPdfBytes,
  buildReceiptPortalScopedContext,
  canReleaseContacts,
  confirmParticipantPayment,
  createAdjudicationCaseFromAuction,
  doesAdjudicationAddToSellerStats,
  doesAdjudicationCountAsCompletedSale,
  evaluatePostReleaseSchedule,
  getParticipantVisualSignal,
  ingestAuctionClosureEvent,
  isPaymentDeadlineExpired,
  migrateLegacyAdjudicationCase,
  openPostReleaseIncident,
  receiveParticipantPdfReceipt,
  recordPostReleaseExtensionConsent,
  recordPostReleasePartyConfirmation,
  registerRefundAndRectification,
  releaseContactsAndVehicleSheet,
  resolvePostReleaseIncident,
  retryFailedContactEmail,
  sendPaymentRequestEmails,
  validatePdfReceiptBytes,
  verifyFinalPriceIntegrity,
} from '../src/utils/adjudicationEngine';
import { PrivatePricingDossier } from '../src/types';
import { AdjudicationCase, AuctionClosureInput } from '../src/types/adjudication';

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

const BASE_AWARDED_AT = '2026-06-01T10:00:00.000Z';

function buildTestAuctionClosureInput(awardedAt = BASE_AWARDED_AT): AuctionClosureInput {
  return {
    auctionId: 'SUB-TEST-001',
    vehicleId: 'VEH-TEST-001',
    sellerId: 'USR-SELL-001',
    buyerId: 'USR-BUY-001',
    caseId: 'SB-2026-00125',
    state: 'closed_awarded',
    finalAuctionState: 'closed_awarded',
    reserveOutcome: 'no_reserve',
    finalPrice: 4150,
    awardedAt,
    vehicle: {
      title: 'SEAT 131 1430 (1976)',
      make: 'SEAT',
      model: '131 1430',
      version: 'L 1430',
      year: 1976,
      plate: 'M-4821-BK',
      vin: 'JA-091284-76',
      categoryLabel: 'Clásico',
      location: 'Zaragoza',
      mileageKm: 112400,
      fuel: 'Gasolina',
      transmission: 'Manual 4 vel.',
      powerHp: 75,
      displacementCc: 1438,
      color: 'Beige Sáhara',
      itvStatus: 'ITV en vigor',
      documentationSummary: 'Documentación al día (ficha técnica + permiso + ITV en vigor)',
      description: 'Unidad clásica de prueba para verificación automática.',
      knownDefects: 'Desgaste normal de pintura acorde a la edad.',
      mainPhotoUrl: 'https://demo.shitbid.es/photo1.jpg',
      photos: [
        {
          id: 'photo-1',
          caption: 'Frontal',
          url: 'https://demo.shitbid.es/photo1.jpg',
        },
      ],
    },
    buyer: {
      fullName: 'Carlos Martínez López',
      email: 'carlos.martinez@demo-shitbid.es',
      phone: '+34 611 223 344',
      commissionAmount: 50,
    },
    seller: {
      fullName: 'Antonio Serrano Ruiz',
      email: 'antonio.serrano@demo-shitbid.es',
      phone: '+34 622 334 455',
      commissionAmount: 50,
    },
  };
}

function createFreshCase(awardedAt = BASE_AWARDED_AT): AdjudicationCase {
  const input = buildTestAuctionClosureInput(awardedAt);
  const created = createAdjudicationCaseFromAuction(input, awardedAt);
  if (!created.created) {
    assert.fail(`Expected seed case creation to succeed: ${created.reason}`);
  }
  return created.dossier;
}

function makeLargePdf(sizeTargetBytes: number, injectPayload?: string): Uint8Array {
  const header = '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n2 0 obj\n<< /Length 10 >>\nstream\n';
  const fillerUnit = 'A'.repeat(1024);
  const chunks: string[] = [header];
  let currentLen = header.length;
  while (currentLen < sizeTargetBytes) {
    chunks.push(fillerUnit);
    currentLen += fillerUnit.length;
  }
  if (injectPayload) {
    chunks.push(`\n${injectPayload}\n`);
  }
  chunks.push('\nendstream\nendobj\n%%EOF\n');
  const full = chunks.join('');
  const bytes = new Uint8Array(full.length);
  for (let i = 0; i < full.length; i += 1) {
    bytes[i] = full.charCodeAt(i) & 0xff;
  }
  return bytes;
}

function confirmBothParties(dossier: AdjudicationCase, nowIso: string): AdjudicationCase {
  const bRes = confirmParticipantPayment(
    dossier,
    'buyer',
    {
      amountReceived: 50,
      receivedDate: nowIso.slice(0, 10),
      bankReference: 'TRF-TEST-BUYER-001',
      receiptFileName: 'justificante_comprador.pdf',
      receiptNotes: 'Conciliado en banco',
      verifiedBy: 'Admin Test',
      bankDeclarationAccepted: true,
    },
    nowIso
  );
  if (!bRes.ok) {
    assert.fail(`Buyer confirmation failed: ${bRes.error}`);
  }

  const sRes = confirmParticipantPayment(
    bRes.dossier,
    'seller',
    {
      amountReceived: 50,
      receivedDate: nowIso.slice(0, 10),
      bankReference: 'TRF-TEST-SELLER-001',
      receiptFileName: 'justificante_vendedor.pdf',
      receiptNotes: 'Conciliado en banco',
      verifiedBy: 'Admin Test',
      bankDeclarationAccepted: true,
    },
    nowIso
  );
  if (!sRes.ok) {
    assert.fail(`Seller confirmation failed: ${sRes.error}`);
  }

  return sRes.dossier;
}

// 1. Plazo exacto de 48 horas + expiración alineada de tokens
runTest('1. Plazo exacto de 48 horas desde adjudicación y tokens alineados a 48 h', () => {
  const dossier = createFreshCase('2026-06-01T10:00:00.000Z');
  const diffHours =
    (Date.parse(dossier.paymentDeadlineAt) - Date.parse(dossier.awardedAt)) /
    (1000 * 60 * 60);
  assert.equal(diffHours, PAYMENT_DEADLINE_HOURS);
  assert.equal(dossier.paymentDeadlineAt, '2026-06-03T10:00:00.000Z');

  const buyerTokenHours =
    (Date.parse(dossier.buyer.uploadToken.expiresAt) -
      Date.parse(dossier.buyer.uploadToken.issuedAt)) /
    (1000 * 60 * 60);
  const sellerTokenHours =
    (Date.parse(dossier.seller.uploadToken.expiresAt) -
      Date.parse(dossier.seller.uploadToken.issuedAt)) /
    (1000 * 60 * 60);
  assert.equal(buyerTokenHours, 48);
  assert.equal(sellerTokenHours, 48);

  assert.equal(
    isPaymentDeadlineExpired(dossier, '2026-06-03T09:59:59.000Z'),
    false
  );
  assert.equal(
    isPaymentDeadlineExpired(dossier, '2026-06-03T10:00:01.000Z'),
    true
  );
});

// 2. Comisiones obligatorias 50 € + 50 €
runTest('2. Comisiones obligatorias 50 € comprador + 50 € vendedor (rechaza importes distintos)', () => {
  assert.equal(REQUIRED_BUYER_COMMISSION_EUR, 50);
  assert.equal(REQUIRED_SELLER_COMMISSION_EUR, 50);

  for (const invalidBuyer of [0, 40, 49.99, 60]) {
    const bad = buildTestAuctionClosureInput();
    if (!bad.buyer) assert.fail('Expected buyer fixture');
    bad.buyer.commissionAmount = invalidBuyer;
    const res = createAdjudicationCaseFromAuction(bad, BASE_AWARDED_AT);
    assert.equal(res.created, false, `Buyer commission ${invalidBuyer} must be rejected`);
  }

  for (const invalidSeller of [0, 40, 49.99, 75]) {
    const bad = buildTestAuctionClosureInput();
    bad.seller.commissionAmount = invalidSeller;
    const res = createAdjudicationCaseFromAuction(bad, BASE_AWARDED_AT);
    assert.equal(res.created, false, `Seller commission ${invalidSeller} must be rejected`);
  }
});

// 3. Bloqueo de pagos incompletos (< 50 €)
runTest('3. Bloqueo de confirmaciones de pagos incompletos (< 50 €) y confirmación válida de 50 €', () => {
  const dossier = createFreshCase();

  for (const partialAmount of [1, 35, 49.99]) {
    const failRes = confirmParticipantPayment(
      dossier,
      'buyer',
      {
        amountReceived: partialAmount,
        receivedDate: '2026-06-01',
        bankReference: 'TRF-PARTIAL',
        receiptFileName: 'parcial.pdf',
        receiptNotes: '',
        verifiedBy: 'Admin Test',
        bankDeclarationAccepted: true,
      },
      '2026-06-01T12:00:00.000Z'
    );
    assert.equal(failRes.ok, false, `Incomplete payment ${partialAmount} € must be blocked`);
  }

  const okRes = confirmParticipantPayment(
    dossier,
    'buyer',
    {
      amountReceived: 50,
      receivedDate: '2026-06-01',
      bankReference: 'TRF-OK-50',
      receiptFileName: 'ok50.pdf',
      receiptNotes: '',
      verifiedBy: 'Admin Test',
      bankDeclarationAccepted: true,
    },
    '2026-06-01T12:00:00.000Z'
  );
  if (!okRes.ok) assert.fail(okRes.error);
  assert.equal(okRes.dossier.buyer.paymentStatus, 'confirmed');
  assert.equal(okRes.dossier.buyer.invoice?.amountTotal, 50);
  assert.equal(getParticipantVisualSignal(okRes.dossier.buyer).color, 'green');
  assert.equal(okRes.dossier.seller.paymentStatus, 'pending');
});

// 4. Justificante PDF nunca confirma ni libera contactos
runTest('4. Recepción de PDF cambia a NARANJA pero nunca confirma pago ni habilita liberación', () => {
  let dossier = sendPaymentRequestEmails(createFreshCase(), 'Admin Test', BASE_AWARDED_AT);
  const buyerPdf = buildDemoReceiptPdfBytes({
    caseId: dossier.id,
    participantName: dossier.buyer.fullName,
    role: 'buyer',
    bankConcept: dossier.buyer.bankConcept,
    amount: 50,
    bankReference: 'TRF-PDF-BUYER',
  });
  const sellerPdf = buildDemoReceiptPdfBytes({
    caseId: dossier.id,
    participantName: dossier.seller.fullName,
    role: 'seller',
    bankConcept: dossier.seller.bankConcept,
    amount: 50,
    bankReference: 'TRF-PDF-SELLER',
  });

  const r1 = receiveParticipantPdfReceipt({
    dossier,
    token: dossier.buyer.uploadToken.token,
    fileName: 'comprador.pdf',
    mimeType: 'application/pdf',
    bytes: buyerPdf,
    nowIso: '2026-06-01T11:00:00.000Z',
  });
  if (!r1.ok) assert.fail(r1.error);

  const r2 = receiveParticipantPdfReceipt({
    dossier: r1.dossier,
    token: r1.dossier.seller.uploadToken.token,
    fileName: 'vendedor.pdf',
    mimeType: 'application/pdf',
    bytes: sellerPdf,
    nowIso: '2026-06-01T11:05:00.000Z',
  });
  if (!r2.ok) assert.fail(r2.error);
  dossier = r2.dossier;

  assert.equal(getParticipantVisualSignal(dossier.buyer).color, 'orange');
  assert.equal(getParticipantVisualSignal(dossier.seller).color, 'orange');
  assert.equal(canReleaseContacts(dossier), false);

  const relBlocked = releaseContactsAndVehicleSheet(dossier, 'Admin Test', {
    nowIso: '2026-06-01T11:10:00.000Z',
  });
  assert.equal(relBlocked.ok, false);
});

// 5. Bloqueo de liberaciones repetidas y reintento individual sin duplicar
runTest('5. Bloqueo de liberaciones repetidas y reintento individual en fallo parcial', () => {
  const paid = confirmBothParties(createFreshCase(), '2026-06-01T14:00:00.000Z');
  assert.equal(canReleaseContacts(paid), true);

  const partial = releaseContactsAndVehicleSheet(paid, 'Admin Test', {
    simulateFailureFor: 'seller',
    nowIso: '2026-06-01T14:10:00.000Z',
  });
  if (!partial.ok) assert.fail(partial.error);
  assert.equal(partial.dossier.contactRelease?.overallResult, 'partial_failure');

  const repeatOnPartial = releaseContactsAndVehicleSheet(partial.dossier, 'Admin Test', {
    nowIso: '2026-06-01T14:15:00.000Z',
  });
  assert.equal(repeatOnPartial.ok, false);

  const retryBuyerRejected = retryFailedContactEmail(
    partial.dossier,
    'buyer',
    'Admin Test',
    '2026-06-01T14:16:00.000Z'
  );
  assert.equal(retryBuyerRejected.ok, false);

  const buyerEmailIdBefore = partial.dossier.contactRelease?.buyerEmail.id;
  const retrySellerOk = retryFailedContactEmail(
    partial.dossier,
    'seller',
    'Admin Test',
    '2026-06-01T14:17:00.000Z'
  );
  if (!retrySellerOk.ok) assert.fail(retrySellerOk.error);
  assert.equal(retrySellerOk.dossier.contactRelease?.overallResult, 'completed');
  assert.equal(retrySellerOk.dossier.contactRelease?.buyerEmail.id, buyerEmailIdBefore);
  assert.equal(retrySellerOk.dossier.contactRelease?.sellerEmail.retryCount, 1);

  const repeatOnCompleted = releaseContactsAndVehicleSheet(
    retrySellerOk.dossier,
    'Admin Test',
    { nowIso: '2026-06-01T14:20:00.000Z' }
  );
  assert.equal(repeatOnCompleted.ok, false);
});

// 6. Control acumulado de devoluciones
runTest('6. Control acumulado de devoluciones (no permite superar los 50 € facturados)', () => {
  const paid = confirmBothParties(createFreshCase(), '2026-06-01T14:00:00.000Z');

  const ref1 = registerRefundAndRectification(
    paid,
    {
      role: 'buyer',
      reason: 'Devolución parcial 1',
      amount: 30,
      date: '2026-06-02',
      refundBankReference: 'DEV-REF-1',
      status: 'completado',
      issueRectifyingInvoice: true,
      recordedBy: 'Admin Test',
    },
    '2026-06-02T10:00:00.000Z'
  );
  if (!ref1.ok) assert.fail(ref1.error);

  const refTooMuch = registerRefundAndRectification(
    ref1.dossier,
    {
      role: 'buyer',
      reason: 'Exceso acumulado',
      amount: 25,
      date: '2026-06-02',
      refundBankReference: 'DEV-REF-EXCESO',
      status: 'completado',
      issueRectifyingInvoice: true,
      recordedBy: 'Admin Test',
    },
    '2026-06-02T11:00:00.000Z'
  );
  assert.equal(refTooMuch.ok, false);

  const ref2 = registerRefundAndRectification(
    ref1.dossier,
    {
      role: 'buyer',
      reason: 'Devolución resto exacto',
      amount: 20,
      date: '2026-06-02',
      refundBankReference: 'DEV-REF-2',
      status: 'completado',
      issueRectifyingInvoice: true,
      recordedBy: 'Admin Test',
    },
    '2026-06-02T12:00:00.000Z'
  );
  if (!ref2.ok) assert.fail(ref2.error);

  const refOverCap = registerRefundAndRectification(
    ref2.dossier,
    {
      role: 'buyer',
      reason: 'Intento adicional sobre factura agotada',
      amount: 1,
      date: '2026-06-02',
      refundBankReference: 'DEV-REF-3',
      status: 'completado',
      issueRectifyingInvoice: false,
      recordedBy: 'Admin Test',
    },
    '2026-06-02T12:30:00.000Z'
  );
  assert.equal(refOverCap.ok, false);
});

// 7. Bloqueo de nuevos PDFs tras confirmar pago o cerrar expediente
runTest('7. Bloqueo de nuevos justificantes PDF tras confirmar pago o cerrar expediente', () => {
  const paid = confirmBothParties(createFreshCase(), '2026-06-01T14:00:00.000Z');
  const pdf = buildDemoReceiptPdfBytes({
    caseId: paid.id,
    participantName: paid.buyer.fullName,
    role: 'buyer',
    bankConcept: paid.buyer.bankConcept,
    amount: 50,
    bankReference: 'TRF-LATE',
  });

  const afterConfirmed = receiveParticipantPdfReceipt({
    dossier: paid,
    token: paid.buyer.uploadToken.token,
    fileName: 'tardio.pdf',
    mimeType: 'application/pdf',
    bytes: pdf,
    nowIso: '2026-06-01T15:00:00.000Z',
  });
  assert.equal(afterConfirmed.ok, false);
  if (!afterConfirmed.ok) {
    assert.equal(afterConfirmed.code, 'PAYMENT_ALREADY_CONFIRMED');
  }

  const closedCase: AdjudicationCase = {
    ...createFreshCase(),
    status: 'expediente_cerrado',
  };
  const afterClosed = receiveParticipantPdfReceipt({
    dossier: closedCase,
    token: closedCase.buyer.uploadToken.token,
    fileName: 'en_cerrado.pdf',
    mimeType: 'application/pdf',
    bytes: pdf,
    nowIso: '2026-06-01T15:00:00.000Z',
  });
  assert.equal(afterClosed.ok, false);
  if (!afterClosed.ok) {
    assert.equal(afterClosed.code, 'CASE_CLOSED');
  }
});

// 8. Escaneo completo del PDF > 256 KB (sin punto ciego)
runTest('8. Escaneo íntegro de PDFs > 256 KB detecta /JavaScript más allá del bloque inicial', () => {
  const maliciousLargePdf = makeLargePdf(320 * 1024, '/JavaScript (alert(1))');
  const badCheck = validatePdfReceiptBytes({
    fileName: 'grande_malicioso.pdf',
    mimeType: 'application/pdf',
    bytes: maliciousLargePdf,
    existingHashes: [],
  });
  assert.equal(badCheck.valid, false);
  assert.equal(badCheck.code, 'UNSAFE_PDF_CONTENT');

  const cleanLargePdf = makeLargePdf(320 * 1024);
  const okCheck = validatePdfReceiptBytes({
    fileName: 'grande_limpio.pdf',
    mimeType: 'application/pdf',
    bytes: cleanLargePdf,
    existingHashes: [],
  });
  assert.equal(okCheck.valid, true);
  assert.equal(okCheck.checks.securityScanClean, true);
});

// 9. Contexto acotado del portal de justificantes (sin PII ni token de la contraparte)
runTest('9. Contexto acotado del portal de carga no expone datos ni token de la contraparte', () => {
  const dossier = createFreshCase();
  const scoped = buildReceiptPortalScopedContext(
    dossier,
    dossier.buyer.uploadToken.token,
    '2026-06-01T12:00:00.000Z'
  );
  if (!scoped.valid) assert.fail(scoped.reason);

  const serialized = JSON.stringify(scoped.context);
  assert.equal(serialized.includes(dossier.seller.email), false);
  assert.equal(serialized.includes(dossier.seller.phone), false);
  assert.equal(serialized.includes(dossier.seller.uploadToken.token), false);
  assert.equal(scoped.context.participant.role, 'buyer');
});

// 10. Procedimiento completo de 30 días
runTest('10a. Procedimiento 30 días: confirmación independiente de comprador y vendedor', () => {
  const paid = confirmBothParties(createFreshCase(), '2026-06-01T14:00:00.000Z');
  const rel = releaseContactsAndVehicleSheet(paid, 'Admin Test', {
    nowIso: '2026-06-01T15:00:00.000Z',
  });
  if (!rel.ok) assert.fail(rel.error);

  const bConf = recordPostReleasePartyConfirmation(rel.dossier, 'buyer', {
    nowIso: '2026-06-10T10:00:00.000Z',
  });
  if (!bConf.ok) assert.fail(bConf.error);
  assert.equal(bConf.dossier.postReleaseProcedure?.status, 'en_plazo_30_dias');
  assert.equal(doesAdjudicationCountAsCompletedSale(bConf.dossier), false);
  assert.equal(doesAdjudicationAddToSellerStats(bConf.dossier), false);

  const sConf = recordPostReleasePartyConfirmation(bConf.dossier, 'seller', {
    nowIso: '2026-06-11T10:00:00.000Z',
  });
  if (!sConf.ok) assert.fail(sConf.error);
  assert.equal(sConf.dossier.postReleaseProcedure?.status, 'compraventa_confirmada');
  assert.equal(sConf.dossier.status, 'expediente_cerrado');
  assert.equal(doesAdjudicationCountAsCompletedSale(sConf.dossier), true);
  assert.equal(doesAdjudicationAddToSellerStats(sConf.dossier), true);
});

runTest('10b. Procedimiento 30 días: incidencia pausa reloj, prórroga +15 d solo con incidencia + ambas partes, resolución compensa pausa', () => {
  const paid = confirmBothParties(createFreshCase(), '2026-06-01T14:00:00.000Z');
  const rel = releaseContactsAndVehicleSheet(paid, 'Admin Test', {
    nowIso: '2026-06-01T15:00:00.000Z',
  });
  if (!rel.ok) assert.fail(rel.error);

  const extBlocked = recordPostReleaseExtensionConsent(rel.dossier, 'buyer', {
    nowIso: '2026-06-15T10:00:00.000Z',
  });
  assert.equal(extBlocked.ok, false);

  const incRes = openPostReleaseIncident(rel.dossier, {
    role: 'buyer',
    reason: 'Retraso documental en gestoría para el cambio de titularidad',
    nowIso: '2026-06-16T15:00:00.000Z',
  });
  if (!incRes.ok) assert.fail(incRes.error);
  assert.equal(incRes.dossier.postReleaseProcedure?.status, 'pausado_por_incidencia');

  const evalWhilePaused = evaluatePostReleaseSchedule(
    incRes.dossier,
    '2026-07-06T16:00:00.000Z'
  );
  assert.equal(evalWhilePaused.closedByInactivity, false);
  assert.equal(
    evalWhilePaused.dossier.postReleaseProcedure?.status,
    'pausado_por_incidencia'
  );

  const extBuyer = recordPostReleaseExtensionConsent(incRes.dossier, 'buyer', {
    nowIso: '2026-06-18T15:00:00.000Z',
  });
  if (!extBuyer.ok) assert.fail(extBuyer.error);
  assert.equal(extBuyer.activated, false);
  assert.equal(extBuyer.dossier.postReleaseProcedure?.naturalDays, 30);

  const extSeller = recordPostReleaseExtensionConsent(extBuyer.dossier, 'seller', {
    nowIso: '2026-06-19T15:00:00.000Z',
  });
  if (!extSeller.ok) assert.fail(extSeller.error);
  assert.equal(extSeller.activated, true);
  assert.equal(extSeller.dossier.postReleaseProcedure?.naturalDays, 45);
  assert.equal(extSeller.dossier.postReleaseProcedure?.status, 'prorroga_15_dias');

  const deadlineBeforeResolve = Date.parse(
    extSeller.dossier.postReleaseProcedure!.deadlineAt
  );

  const resolved = resolvePostReleaseIncident(extSeller.dossier, {
    incidentId: incRes.incident.id,
    resolvedBy: 'Admin Test',
    resolutionNotes: 'Documentación desbloqueada en gestoría',
    nowIso: '2026-06-20T15:00:00.000Z',
  });
  if (!resolved.ok) assert.fail(resolved.error);
  const deadlineAfterResolve = Date.parse(
    resolved.dossier.postReleaseProcedure!.deadlineAt
  );
  const addedDays =
    (deadlineAfterResolve - deadlineBeforeResolve) / (1000 * 60 * 60 * 24);
  assert.equal(addedDays, 4);
  assert.equal(resolved.dossier.postReleaseProcedure?.pausedAt, null);
});

runTest('10c. Procedimiento 30 días: cierre por inactividad NUNCA cuenta como venta ni suma al vendedor', () => {
  const paid = confirmBothParties(createFreshCase(), '2026-06-01T14:00:00.000Z');
  const rel = releaseContactsAndVehicleSheet(paid, 'Admin Test', {
    nowIso: '2026-06-01T15:00:00.000Z',
  });
  if (!rel.ok) assert.fail(rel.error);

  const evalDay27 = evaluatePostReleaseSchedule(
    rel.dossier,
    '2026-06-28T16:00:00.000Z'
  );
  assert.equal(evalDay27.closedByInactivity, false);
  assert.equal(evalDay27.newlyTriggeredWarnings.length >= 1, true);

  const evalExpired = evaluatePostReleaseSchedule(
    evalDay27.dossier,
    '2026-07-02T16:00:00.000Z'
  );
  assert.equal(evalExpired.closedByInactivity, true);
  assert.equal(
    evalExpired.dossier.postReleaseProcedure?.status,
    'cerrado_por_inactividad'
  );
  assert.equal(evalExpired.dossier.status, 'expediente_cerrado');
  assert.equal(doesAdjudicationCountAsCompletedSale(evalExpired.dossier), false);
  assert.equal(doesAdjudicationAddToSellerStats(evalExpired.dossier), false);
});

// 11. Integración con PRECIOS, idempotencia e inmutabilidad de finalPrice
runTest('11. Integración con PRECIOS (evaluateAuctionClosureForAdjudication), idempotencia y protección de finalPrice', () => {
  const seed = buildTestAuctionClosureInput();
  const basePricingDossier: PrivatePricingDossier = {
    orientativePrice: 5000,
    orientativePriceSource: 'shitbid_auto',
    startingPrice: 1000, // 20 % exacto de 5.000 €
    reserveChoice: 'with_reserve',
    hasReservePrice: true,
    reservePrice: 4000,
    reserveAboveOrientativeConfirmed: false,
    reserveAboveOrientativeConfirmedAt: null,
    noReserveAccepted: false,
    noReserveAcceptedAt: null,
    finalPrice: null,
    sellerEmail: seed.seller.email,
    category: 'classic',
    isAuctionActive: false,
    lockedAt: BASE_AWARDED_AT,
  };

  const openRes = ingestAuctionClosureEvent([], {
    auctionId: 'SUB-OPEN-1',
    vehicleId: 'VEH-1',
    sellerId: 'SELL-1',
    auctionState: 'open',
    closedAt: BASE_AWARDED_AT,
    dossier: { ...basePricingDossier, isAuctionActive: true },
    highestBid: 4500,
    winningBidder: { buyerId: 'BUY-1', fullName: 'Comprador', email: 'c@demo.es', phone: '600000001' },
    seller: { sellerId: 'SELL-1', fullName: 'Vendedor', email: 'v@demo.es', phone: '600000002' },
    vehicle: seed.vehicle,
  });
  assert.equal(openRes.created, false);

  const cancelledRes = ingestAuctionClosureEvent([], {
    auctionId: 'SUB-CANCEL-1',
    vehicleId: 'VEH-1',
    sellerId: 'SELL-1',
    auctionState: 'cancelled',
    closedAt: BASE_AWARDED_AT,
    dossier: basePricingDossier,
    highestBid: 4500,
    winningBidder: { buyerId: 'BUY-1', fullName: 'Comprador', email: 'c@demo.es', phone: '600000001' },
    seller: { sellerId: 'SELL-1', fullName: 'Vendedor', email: 'v@demo.es', phone: '600000002' },
    vehicle: seed.vehicle,
  });
  assert.equal(cancelledRes.created, false);

  const reserveNotMetRes = ingestAuctionClosureEvent([], {
    auctionId: 'SUB-RES-FAIL-1',
    vehicleId: 'VEH-1',
    sellerId: 'SELL-1',
    auctionState: 'closed',
    closedAt: BASE_AWARDED_AT,
    dossier: basePricingDossier,
    highestBid: 3500,
    winningBidder: { buyerId: 'BUY-1', fullName: 'Comprador', email: 'c@demo.es', phone: '600000001' },
    seller: { sellerId: 'SELL-1', fullName: 'Vendedor', email: 'v@demo.es', phone: '600000002' },
    vehicle: seed.vehicle,
  });
  assert.equal(reserveNotMetRes.created, false);
  if (!reserveNotMetRes.created) {
    assert.equal(reserveNotMetRes.reason.includes('4000'), false);
    assert.equal(reserveNotMetRes.reason.includes('4.000'), false);
  }

  const reserveMetRes = ingestAuctionClosureEvent(
    [],
    {
      auctionId: 'SUB-RES-OK-1',
      vehicleId: 'VEH-901',
      sellerId: 'SELL-901',
      auctionState: 'closed',
      closedAt: BASE_AWARDED_AT,
      dossier: basePricingDossier,
      highestBid: 4300,
      winningBidder: { buyerId: 'BUY-901', fullName: 'Comprador 901', email: 'c901@demo.es', phone: '600000001' },
      seller: { sellerId: 'SELL-901', fullName: 'Vendedor 901', email: 'v901@demo.es', phone: '600000002' },
      vehicle: seed.vehicle,
    },
    BASE_AWARDED_AT
  );
  if (!reserveMetRes.created) assert.fail(reserveMetRes.reason);
  const createdCase = reserveMetRes.dossier;
  assert.equal(createdCase.vehicleId, 'VEH-901');
  assert.equal(createdCase.sellerId, 'SELL-901');
  assert.equal(createdCase.buyerId, 'BUY-901');
  assert.equal(createdCase.reserveOutcome, 'reserve_met');
  assert.equal(createdCase.finalAuctionState, 'closed_awarded');
  assert.equal(createdCase.finalPrice, 4300);
  assert.equal(verifyFinalPriceIntegrity(createdCase), true);

  const dupRes = ingestAuctionClosureEvent(
    [createdCase],
    {
      auctionId: 'SUB-RES-OK-1',
      vehicleId: 'VEH-901',
      sellerId: 'SELL-901',
      auctionState: 'closed',
      closedAt: BASE_AWARDED_AT,
      dossier: basePricingDossier,
      highestBid: 4300,
      winningBidder: { buyerId: 'BUY-901', fullName: 'Comprador 901', email: 'c901@demo.es', phone: '600000001' },
      seller: { sellerId: 'SELL-901', fullName: 'Vendedor 901', email: 'v901@demo.es', phone: '600000002' },
      vehicle: seed.vehicle,
    },
    BASE_AWARDED_AT
  );
  assert.equal(dupRes.created, false);
  assert.equal(dupRes.idempotentDuplicate, true);

  const tampered: AdjudicationCase = { ...createdCase, finalPrice: 9999 };
  assert.equal(verifyFinalPriceIntegrity(tampered), false);
  const blockedOnTamper = confirmParticipantPayment(tampered, 'buyer', {
    amountReceived: 50,
    receivedDate: '2026-06-01',
    bankReference: 'TRF-TAMPER',
    receiptFileName: 'ok.pdf',
    receiptNotes: '',
    verifiedBy: 'Admin Test',
    bankDeclarationAccepted: true,
  });
  assert.equal(blockedOnTamper.ok, false);
});

// 12. Migración controlada v2 -> v3 sin pérdida de historial
runTest('12. Migración controlada de expedientes heredados (v2 -> v3) conserva historial y completa campos', () => {
  const fresh = confirmBothParties(createFreshCase(), '2026-06-01T14:00:00.000Z');
  const legacyLike = { ...fresh } as Partial<AdjudicationCase>;
  delete legacyLike.vehicleId;
  delete legacyLike.sellerId;
  delete legacyLike.buyerId;
  delete legacyLike.reserveOutcome;
  delete legacyLike.finalPriceIntegrityHash;
  delete legacyLike.finalPriceLocked;

  const migrated = migrateLegacyAdjudicationCase(legacyLike);
  assert.notEqual(migrated, null);
  if (!migrated) return;
  assert.equal(migrated.id, fresh.id);
  assert.equal(migrated.auditLog.length, fresh.auditLog.length);
  assert.equal(migrated.buyer.invoice?.invoiceNumber, fresh.buyer.invoice?.invoiceNumber);
  assert.equal(Boolean(migrated.vehicleId), true);
  assert.equal(Boolean(migrated.sellerId), true);
  assert.equal(Boolean(migrated.buyerId), true);
  assert.equal(verifyFinalPriceIntegrity(migrated), true);
});

const failedCount = results.filter((r) => !r.passed).length;
console.log(`\nResumen: ${results.length - failedCount}/${results.length} pruebas superadas.`);
if (failedCount > 0) {
  process.exit(1);
}
