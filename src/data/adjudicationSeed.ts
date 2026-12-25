import {
  AdjudicationCase,
  AuctionClosureInput,
  BankReconciliationEntry,
} from '../types/adjudication';
import { createAdjudicationCaseFromAuction } from '../utils/adjudicationEngine';
import seat131MainImg from '../assets/images/seat_131_1430_1976_1798160208230.jpg';
import seat131InteriorImg from '../assets/images/detail_classic_interior_1797947238693.jpg';
import seat131EngineImg from '../assets/images/fb_engine_bay_1797940127396.jpg';

export function buildSeat131AuctionClosureInput(): AuctionClosureInput {
  return {
    auctionId: 'SUB-2026-00125',
    vehicleId: 'VEH-SEAT131-1976-00125',
    sellerId: 'USR-SELL-00125',
    buyerId: 'USR-BUY-00125',
    caseId: 'SB-2026-00125',
    state: 'closed_awarded',
    finalAuctionState: 'closed_awarded',
    reserveOutcome: 'no_reserve',
    finalPrice: 3250,
    awardedAt: '2026-12-24T11:30:00.000Z',
    vehicle: {
      title: '1976 SEAT 131 1430',
      make: 'SEAT',
      model: '131',
      version: '1430 Berlina',
      year: 1976,
      plate: 'SG-1234-B',
      vin: 'VSS00000000000125',
      categoryLabel: 'Clásico',
      mileageKm: 114200,
      fuel: 'Gasolina',
      transmission: 'Manual 4 velocidades',
      powerHp: 75,
      displacementCc: 1438,
      color: 'Beige Sahara',
      location: 'Segovia',
      itvStatus: 'En vigor hasta 06/2027',
      documentationSummary:
        'Alta en Tráfico · Permiso de circulación y Ficha técnica originales · Seguro en vigor',
      description:
        'SEAT 131 1430 primera serie conservado en estado muy original, guardado en garaje privado en Segovia. Arranca a la primera, mantiene mecánica biárbol/1430 revisada y tapicería clásica completa.',
      knownDefects:
        'Pequeña pátina y ligero óxido superficial en aleta delantera izquierda; desgaste acorde a sus 50 años en moldura de parachoques.',
      mainPhotoUrl: seat131MainImg,
      photos: [
        {
          id: 'ph-1',
          url: seat131MainImg,
          caption: 'Vista tres cuartos delantera — 1976 SEAT 131 1430',
        },
        {
          id: 'ph-2',
          url: seat131InteriorImg,
          caption: 'Habitáculo clásico y salpicadero original',
        },
        {
          id: 'ph-3',
          url: seat131EngineImg,
          caption: 'Vano motor 1438 cc',
        },
      ],
    },
    buyer: {
      fullName: 'Carlos Martín López',
      email: 'carlos.martin@demo-shitbid.es',
      phone: '+34 612 340 819',
      commissionAmount: 50,
      bankConcept: 'SB00125-C-7F82A1',
    },
    seller: {
      fullName: 'Antonio García Pérez',
      email: 'antonio.garcia@demo-shitbid.es',
      phone: '+34 649 782 104',
      commissionAmount: 50,
      bankConcept: 'SB00125-V-9D31B4',
    },
  };
}

export function createInitialSeat131AdjudicationCase(): AdjudicationCase {
  const result = createAdjudicationCaseFromAuction(
    buildSeat131AuctionClosureInput(),
    '2026-12-24T11:30:05.000Z'
  );
  if (!result.created) {
    throw new Error(result.reason);
  }
  return result.dossier;
}

/**
 * Movimientos bancarios demostrativos adicionales para visualizar alertas en «CONCILIACIÓN DE PAGOS».
 */
export const DEMO_EXTRA_BANK_INCIDENTS: BankReconciliationEntry[] = [
  {
    id: 'REC-DEMO-UNID-01',
    caseId: null,
    participantRole: null,
    participantName: 'Ordenante sin expediente en concepto',
    bankConcept: 'PAGO COCHE SUBASTA',
    expectedAmount: null,
    receivedAmount: 50,
    date: '2026-12-24',
    bankReference: 'TRF-20261224-90412',
    status: 'sin_identificar',
    alertMessage:
      'Transferencia sin identificar: el ordenante no incluyó el código obligatorio SBxxxxx.',
  },
  {
    id: 'REC-DEMO-WRONG-02',
    caseId: 'SB-2026-00119',
    participantRole: 'buyer',
    participantName: 'Lucía Fernández Ruiz (demo)',
    bankConcept: 'SB00119-C-4A21E0',
    expectedAmount: 50,
    receivedAmount: 35,
    date: '2026-12-23',
    bankReference: 'TRF-20261223-77821',
    status: 'importe_incorrecto',
    alertMessage:
      'Importe incorrecto: recibidos 35 € frente a los 50 € esperados (faltan 15 €).',
  },
  {
    id: 'REC-DEMO-DUP-03',
    caseId: 'SB-2026-00118',
    participantRole: 'seller',
    participantName: 'Javier Ortega Molina (demo)',
    bankConcept: 'SB00118-V-8C19F3',
    expectedAmount: 50,
    receivedAmount: 50,
    date: '2026-12-22',
    bankReference: 'TRF-20261222-65019-DUP',
    status: 'duplicado',
    alertMessage:
      'Transferencia duplicada detectada para el mismo concepto SB00118-V-8C19F3 (requiere devolución de 50 €).',
  },
];
