import { Vehicle } from '../types';
import { PONTIAC_FIREBIRD_EXAMPLE_DRAFT } from './exampleAuctionDraft';
import {
  BMW_E30_SIN_MOTOR_PROJECT_DRAFT,
  BMW_E46_USED_DRAFT,
  ECLIPSE_PROJECT_DRAFT,
  FORD_FOCUS_USED_DRAFT,
  GOLF_MK2_CLASSIC_DRAFT,
  HONDA_ACCORD_USED_DRAFT,
  OPEL_KADETT_CHASIS_PROJECT_DRAFT,
  PEUGEOT_205_SIN_MOTOR_PROJECT_DRAFT,
  RENAULT_5_CLASSIC_DRAFT,
  RENAULT_MEGANE_USED_DRAFT,
  SEAT_124_CLASSIC_DRAFT,
  SEAT_600_CLASSIC_DRAFT,
  VW_GOLF_V_GTI_USED_DRAFT,
} from './exampleCatalogDrafts';

export const INITIAL_VEHICLES: Vehicle[] = [
  // ==========================================================================
  // USADOS (4 activas + 1 próximamente)
  // ==========================================================================
  {
    id: 'renault-megane-3',
    name: 'Renault Mégane III 1.5 dCi',
    category: 'used',
    auctionStatus: 'live',
    currentBid: 2450,
    orientativePrice: 4500,
    startingPrice: 900,
    initialRemainingSeconds: 1 * 3600 + 18 * 60 + 42,
    imageUrl: '/src/assets/images/used_renault_megane3_1797947209101.jpg',
    imageAlt: 'Renault Mégane III gris plata aparcado en una calle de Madrid',
    auctionCode: 'SB-2012-MG03',
    location: 'Madrid, España',
    sellerHandle: '@javier_madridsur',
    bidCount: 11,
    listingDraft: RENAULT_MEGANE_USED_DRAFT,
  },
  {
    id: 'ford-focus-2',
    name: 'Ford Focus II 1.6 TDCi',
    category: 'used',
    auctionStatus: 'live',
    currentBid: 1850,
    orientativePrice: 3500,
    startingPrice: 700,
    initialRemainingSeconds: 3 * 3600 + 45 * 60 + 19,
    imageUrl: '/src/assets/images/used_ford_focus2_1797947214313.jpg',
    imageAlt: 'Ford Focus II azul marino aparcado en parking exterior',
    auctionCode: 'SB-2009-FC02',
    location: 'Zaragoza, España',
    sellerHandle: '@raul_zgz',
    bidCount: 9,
    listingDraft: FORD_FOCUS_USED_DRAFT,
  },
  {
    id: 'vw-golf-5-gti',
    name: 'VW Golf V GTI 2.0 TFSI',
    category: 'used',
    auctionStatus: 'live',
    currentBid: 5420,
    orientativePrice: 8500,
    startingPrice: 1700,
    initialRemainingSeconds: 1 * 86400 + 6 * 3600 + 14 * 60 + 5,
    imageUrl: '/src/assets/images/cat_golf5_gti_1797898140204.jpg',
    imageAlt: 'Volkswagen Golf V GTI 2.0 TFSI en calle urbana',
    auctionCode: 'SB-2007-GV05',
    location: 'Barcelona, España',
    sellerHandle: '@marc_gti07',
    bidCount: 19,
    listingDraft: VW_GOLF_V_GTI_USED_DRAFT,
  },
  {
    id: 'honda-accord-tourer',
    name: 'Honda Accord Tourer 2.2',
    category: 'used',
    auctionStatus: 'live',
    currentBid: 1620,
    orientativePrice: 3200,
    startingPrice: 640,
    initialRemainingSeconds: 2 * 86400 + 11 * 3600 + 32 * 60 + 50,
    imageUrl: '/src/assets/images/cat_accord_tourer_2005_1797898880378.jpg',
    imageAlt: 'Honda Accord Tourer familiar 2.2 i-CTDi',
    auctionCode: 'SB-2005-HA07',
    location: 'Bilbao, España',
    sellerHandle: '@iker_bizkaia',
    bidCount: 6,
    listingDraft: HONDA_ACCORD_USED_DRAFT,
  },
  {
    id: 'bmw-320cd-e46',
    name: 'BMW 320cd E46 Coupé',
    category: 'used',
    auctionStatus: 'upcoming',
    startsInSeconds: 14 * 3600 + 30 * 60,
    currentBid: 1400,
    orientativePrice: 7000,
    startingPrice: 1400,
    initialRemainingSeconds: 5 * 86400,
    imageUrl: '/src/assets/images/cat_bmw_e46_320cd_1797898337766.jpg',
    imageAlt: 'BMW Serie 3 E46 Coupé 320cd',
    auctionCode: 'SB-2005-E46C',
    location: 'Sevilla, España',
    sellerHandle: '@alvaro_e46',
    bidCount: 0,
    listingDraft: BMW_E46_USED_DRAFT,
  },

  // ==========================================================================
  // CLÁSICOS (4 activas + 1 próximamente)
  // ==========================================================================
  {
    id: 'seat-124-fl',
    name: 'SEAT 124 D Especial 1430',
    category: 'classic',
    auctionStatus: 'live',
    currentBid: 4180,
    orientativePrice: 6500,
    startingPrice: 1300,
    initialRemainingSeconds: 52 * 60 + 14,
    imageUrl: '/src/assets/images/cat_seat124_fl_1797898141534.jpg',
    imageAlt: 'SEAT 124 Pamplona FL clásico popular español',
    auctionCode: 'SB-1978-124F',
    location: 'Toledo, España',
    sellerHandle: '@clasicos_mancha',
    bidCount: 17,
    listingDraft: SEAT_124_CLASSIC_DRAFT,
  },
  {
    id: 'pontiac-firebird',
    name: 'Pontiac Firebird 3.4 V6',
    category: 'classic',
    auctionStatus: 'live',
    currentBid: 3250,
    orientativePrice: 5500,
    startingPrice: 1100,
    initialRemainingSeconds: 2 * 3600 + 34 * 60 + 18,
    imageUrl: '/src/assets/images/pontiac_firebird_1797874828625.jpg',
    imageAlt: 'Pontiac Firebird rojo aparcado en una calle residencial',
    auctionCode: 'SB-1994-FB01',
    location: 'Valencia, España',
    sellerHandle: '@carlos_garaje94',
    bidCount: 14,
    listingDraft: PONTIAC_FIREBIRD_EXAMPLE_DRAFT,
  },
  {
    id: 'renault-5-gtl',
    name: 'Renault 5 GTL 1.1',
    category: 'classic',
    auctionStatus: 'live',
    currentBid: 1740,
    orientativePrice: 3500,
    startingPrice: 700,
    initialRemainingSeconds: 1 * 86400 + 4 * 3600 + 22 * 60 + 33,
    imageUrl: '/src/assets/images/classic_renault_5_gtl_1797947211871.jpg',
    imageAlt: 'Renault 5 GTL beige crema aparcado en calle empedrada española',
    auctionCode: 'SB-1982-R5GT',
    location: 'Salamanca, España',
    sellerHandle: '@fasa_vintage',
    bidCount: 8,
    listingDraft: RENAULT_5_CLASSIC_DRAFT,
  },
  {
    id: 'vw-golf-mk2-gti',
    name: 'VW Golf GTI Mk2 8v',
    category: 'classic',
    auctionStatus: 'live',
    currentBid: 4950,
    orientativePrice: 8000,
    startingPrice: 1600,
    initialRemainingSeconds: 2 * 86400 + 18 * 3600 + 10 * 60 + 44,
    imageUrl: '/src/assets/images/classic_golf_mk2_gti_1797947213479.jpg',
    imageAlt: 'Volkswagen Golf GTI Mk2 rojo tornado en calle española',
    auctionCode: 'SB-1989-G2PB',
    location: 'Málaga, España',
    sellerHandle: '@sergio_mk2',
    bidCount: 15,
    listingDraft: GOLF_MK2_CLASSIC_DRAFT,
  },
  {
    id: 'seat-600-e',
    name: 'SEAT 600 E 767 cc',
    category: 'classic',
    auctionStatus: 'upcoming',
    startsInSeconds: 1 * 86400 + 2 * 3600 + 15 * 60,
    currentBid: 1200,
    orientativePrice: 6000,
    startingPrice: 1200,
    initialRemainingSeconds: 5 * 86400,
    imageUrl: '/src/assets/images/classic_seat_600_e_1797947210353.jpg',
    imageAlt: 'SEAT 600 E blanco marfil en plaza de pueblo español',
    auctionCode: 'SB-1971-600E',
    location: 'Palma de Mallorca, España',
    sellerHandle: '@tomeu_600',
    bidCount: 0,
    listingDraft: SEAT_600_CLASSIC_DRAFT,
  },

  // ==========================================================================
  // PROYECTOS (3 activas + 1 próximamente: chasis desnudo, sin motor, restauración)
  // ==========================================================================
  {
    id: 'opel-kadett-gsi-chasis',
    name: 'Opel Kadett GSi 16v · Chasis',
    category: 'project',
    auctionStatus: 'live',
    currentBid: 890,
    orientativePrice: 2000,
    startingPrice: 400,
    initialRemainingSeconds: 1 * 3600 + 42 * 60 + 9,
    imageUrl: '/src/assets/images/cat_kadett_gsi_chasis_1797898339267.jpg',
    imageAlt: 'Chasis y carrocería desnuda de Opel Kadett GSi 16v en nave',
    auctionCode: 'SB-1990-KDCH',
    location: 'Oviedo, Asturias',
    sellerHandle: '@astur_motorsport',
    bidCount: 7,
    listingDraft: OPEL_KADETT_CHASIS_PROJECT_DRAFT,
  },
  {
    id: 'bmw-e30-325i-sin-motor',
    name: 'BMW 325i E30 · Sin motor',
    category: 'project',
    auctionStatus: 'live',
    currentBid: 2380,
    orientativePrice: 4500,
    startingPrice: 900,
    initialRemainingSeconds: 4 * 3600 + 15 * 60 + 27,
    imageUrl: '/src/assets/images/project_bmw_e30_nomotor_1797947212142.jpg',
    imageAlt: 'BMW E30 325i Coupé blanco en garaje con vano motor vacío sin motor',
    auctionCode: 'SB-1988-E30P',
    location: 'Guadalajara, España',
    sellerHandle: '@garaje_baviera',
    bidCount: 12,
    listingDraft: BMW_E30_SIN_MOTOR_PROJECT_DRAFT,
  },
  {
    id: 'mitsubishi-eclipse-proyecto',
    name: 'Mitsubishi Eclipse 2G · Proyecto',
    category: 'project',
    auctionStatus: 'live',
    currentBid: 2150,
    orientativePrice: 4000,
    startingPrice: 800,
    initialRemainingSeconds: 1 * 86400 + 22 * 3600 + 8 * 60 + 51,
    imageUrl: '/src/assets/images/cat_eclipse_proyecto_1797898141800.jpg',
    imageAlt: 'Mitsubishi Eclipse 2G proyecto de restauración',
    auctionCode: 'SB-1997-EC2G',
    location: 'Alicante, España',
    sellerHandle: '@jdm_levante',
    bidCount: 10,
    listingDraft: ECLIPSE_PROJECT_DRAFT,
  },
  {
    id: 'peugeot-205-gti-sin-motor',
    name: 'Peugeot 205 GTI 1.9 · Sin motor',
    category: 'project',
    auctionStatus: 'upcoming',
    startsInSeconds: 9 * 3600 + 15 * 60,
    currentBid: 900,
    orientativePrice: 4500,
    startingPrice: 900,
    initialRemainingSeconds: 5 * 86400,
    imageUrl: '/src/assets/images/project_peugeot_205_gti_1797947216836.jpg',
    imageAlt: 'Peugeot 205 GTI gris grafito en taller con capó abierto sin motor',
    auctionCode: 'SB-1991-205P',
    location: 'León, España',
    sellerHandle: '@taller_paco_leon',
    bidCount: 0,
    listingDraft: PEUGEOT_205_SIN_MOTOR_PROJECT_DRAFT,
  },
];

export const URGENT_AUCTION_THRESHOLD_SECONDS = 24 * 3600;

export function isCountdownUrgent(totalSeconds: number): boolean {
  return Math.max(0, Math.floor(totalSeconds)) < URGENT_AUCTION_THRESHOLD_SECONDS;
}

export function formatEuro(amount: number): string {
  return `${amount.toLocaleString('es-ES')} €`;
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));

  if (safe >= URGENT_AUCTION_THRESHOLD_SECONDS) {
    const days = Math.floor(safe / 86400);
    const hours = Math.floor((safe % 86400) / 3600);
    const minutes = Math.floor((safe % 3600) / 60);
    return `${days}d ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  return [hours, minutes, seconds]
    .map((unit) => String(unit).padStart(2, '0'))
    .join(':');
}
