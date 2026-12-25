import { AdminSubmission, PublishCategory, PublishDraft, WheelSpec } from '../types';
import { buildPrivatePricingDossier } from '../utils/auctionPricing';
import catUsedImg from '../assets/images/cat_accord_tourer_2005_1797898880378.jpg';
import catClassicImg from '../assets/images/cat_seat124_ranchera_1797898338715.jpg';
import catProjectImg from '../assets/images/cat_kadett_gsi_rojo_1797898880012.jpg';

export const CATEGORY_CARDS: {
  id: PublishCategory;
  title: string;
  subtitle: string;
  imageUrl: string;
  stepsCount: number;
}[] = [
  {
    id: 'used',
    title: 'USADO / SEMINUEVO',
    subtitle:
      'Vehículos usados o seminuevos. Pueden tener defectos, averías, desgaste, daños o problemas mecánicos.',
    imageUrl: catUsedImg,
    stepsCount: 6,
  },
  {
    id: 'classic',
    title: 'CLÁSICO',
    subtitle:
      'Vehículos que consideras clásicos, históricos, de colección o de interés especial, sin antigüedad mínima obligatoria.',
    imageUrl: catClassicImg,
    stepsCount: 6,
  },
  {
    id: 'project',
    title: 'PROYECTO',
    subtitle:
      'Vehículos en restauración, modificación, reconstrucción o preparación, completos o incompletos, con o sin documentación.',
    imageUrl: catProjectImg,
    stepsCount: 4,
  },
];

export const VERACITY_TEXT_VERSION = 'v1.0-prototipo';

export const VERACITY_STATEMENT_PARAGRAPHS = [
  'Declaro que toda la información, los datos, las fotografías, los vídeos y la documentación que he aportado en esta ficha son veraces, corresponden al vehículo anunciado y han sido facilitados bajo mi responsabilidad.',
  'Confirmo que he proporcionado toda la información relevante que conozco sobre el vehículo, incluyendo su estado, características, situación documental, averías, daños, modificaciones y cualquier otra circunstancia que pueda resultar importante para los posibles compradores.',
  'Asimismo, declaro que tengo legitimidad para ofrecer este vehículo en subasta y que la documentación y los materiales aportados son auténticos y no han sido manipulados de forma engañosa.',
  'Me comprometo a comunicar a SHITBID cualquier error u omisión que detecte y a corregir la información cuando sea necesario.',
  'Entiendo que ocultar deliberadamente información relevante, aportar datos falsos o manipular documentación puede dar lugar a la retirada del anuncio, la apertura de un expediente y la aplicación de las medidas previstas en las normas de SHITBID.',
  'Acepto que la información facilitada pueda ser mostrada a los usuarios de SHITBID conforme a las condiciones de publicación y privacidad de la plataforma.',
];

export function createEmptyWheel(): WheelSpec {
  return {
    photo: null,
    condition: '',
    wearLevel: '',
    treadDepth: '',
    damages: '',
    notes: '',
  };
}

export function createEmptyPublishDraft(
  category: PublishCategory | null = null
): PublishDraft {
  const randomSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return {
    id: `PUB-${Date.now().toString(36).toUpperCase()}-${randomSuffix}`,
    category,
    currentStep: 1,
    updatedAt: new Date().toISOString(),
    sellerIntroCompleted: false,
    sellerIntroStep: 1,

    catalogYearFilter: '',
    make: '',
    makeIsManual: false,
    model: '',
    modelIsManual: false,
    generation: '',
    generationIsManual: false,
    version: '',
    versionIsManual: false,
    engineName: '',
    engineIsManual: false,
    engineCode: '',
    displacementCc: '',
    powerHp: '',
    powerKw: '',
    transmissionType: '',
    gearsCount: '',
    fuelType: '',
    manufactureYear: '',
    firstRegistrationYear: '',
    origin: '',
    originCountry: '',

    fichaTecnica: '',
    fichaTecnicaPhotos: [],
    permisoCirculacion: '',
    permisoCirculacionPhotos: [],
    trafficStatus: '',
    trafficNotes: '',
    documentalStatus: '',
    environmentalLabel: '',
    insuranceStatus: '',
    documentationNotes: '',

    totalKeys: '',
    remoteKeys: '',
    centralLocking: '',
    alarm: '',

    itvStatus: '',
    itvExpiryDate: '',
    itvAttachSheet: '',
    itvSheetPhotos: [],
    itvNotes: '',

    previousOwners: '',
    previousOwnersNotes: '',

    mileageKm: '',
    mileageType: '',

    serviceBook: '',
    invoices: '',
    maintenanceStickers: '',
    lastServiceYear: '',
    lastServiceKm: '',
    lastServiceType: '',
    serviceProofPhotos: [],

    timingBeltChanged: '',
    timingBeltYear: '',
    timingBeltKm: '',
    timingBeltWaterPump: '',

    clutchReplaced: '',
    flywheelType: '',
    flywheelKitDetail: '',
    clutchYear: '',
    clutchKm: '',

    autoMaintenance: '',
    autoMaintenanceType: '',
    autoLastYear: '',
    autoLastKm: '',
    autoRepaired: '',
    autoRepairYear: '',
    autoRepairKm: '',
    autoRepairNotes: '',

    aspirationSystem: '',
    turboRepaired: '',
    turboRepairYear: '',
    turboRepairKm: '',
    turboPartCondition: '',
    turboNotes: '',

    brakesDiscs: '',
    brakesPads: '',
    brakesOtherRepairs: [],
    brakesYear: '',
    brakesKm: '',
    brakesStatus: '',
    brakesNotes: '',

    coolingRadiator: '',
    coolingWaterPump: '',
    coolingThermostat: '',
    coolingOther: [],
    coolingFanSystem: '',
    coolingStatus: '',
    coolingNotes: '',

    batteryReplaced: '',
    batteryYear: '',
    electricalRepairs: [],
    electricalStatus: '',
    electricalNotes: '',

    suspensionRepairs: [],
    suspensionStatus: '',
    suspensionYear: '',
    suspensionKm: '',
    suspensionNotes: '',

    exhaustRepairs: [],
    exhaustModification: '',
    exhaustStatus: '',
    exhaustNotes: '',

    tiresReplaced: '',
    alignmentDone: '',
    irregularWearRepairs: '',
    tiresHistoryNotes: '',

    acType: '',
    acWorking: '',
    acRepairs: [],
    acYear: '',
    acKm: '',
    acNotes: '',

    bodyworkWorks: [],
    bodyworkYear: '',
    bodyworkNotes: '',

    hasModifications: '',
    modificationAreas: [],
    modificationHomologation: '',
    modificationNotes: '',

    engineInternalRepairs: [],
    engineRepairYear: '',
    engineRepairKm: '',
    engineCurrentState: '',
    engineNotes: '',

    fuelSystemRepairs: [],
    fuelSystemStatus: '',
    fuelSystemNotes: '',

    startingComponents: [],
    startingStatus: '',
    startingYear: '',
    startingKm: '',
    startingNotes: '',

    manifoldsRepairs: [],
    hasEgr: '',
    egrRepairs: [],
    manifoldsNotes: '',

    drivetrainRepairs: [],
    drivetrainStatus: '',
    drivetrainYear: '',
    drivetrainKm: '',
    drivetrainNotes: '',

    classicComponentsPresence: '',

    hasCurrentFaults: '',
    faultAreas: [],
    faultSymptoms: '',
    faultWhenAppears: '',
    faultAffectsDriving: '',
    faultPendingRepair: '',
    hasWarningLights: '',
    warningLightsDetail: '',

    hasPastAccidents: '',
    accidentTypes: [],
    accidentRepairState: '',
    accidentNotes: '',

    previousUse: '',
    previousUseNotes: '',

    seatsCount: '',
    doorsCount: '',
    bodyType: '',

    exteriorPhotos: {
      three_quarter_front: null,
      front: null,
      rear: null,
      left_side: null,
      right_side: null,
      three_quarter_rear: null,
      damage_1: null,
      damage_2: null,
      damage_3: null,
      damage_4: null,
      damage_5: null,
      damage_6: null,
      other_detail: null,
    },
    wheels: {
      front_left: createEmptyWheel(),
      front_right: createEmptyWheel(),
      rear_left: createEmptyWheel(),
      rear_right: createEmptyWheel(),
      spare: createEmptyWheel(),
    },
    hasSpareWheel: '',
    exteriorDamageTypes: [],
    exteriorDamagesNotes: '',

    interiorPhotos: {
      dashboard: null,
      instrument_cluster: null,
      front_seats: null,
      rear_seats: null,
      door_panels: null,
      center_console: null,
      trunk: null,
      headliner: null,
      interior_defects: null,
    },
    interiorStates: {
      seats: '',
      upholstery: '',
      steeringWheel: '',
      dashboard: '',
      doorPanels: '',
      floorMats: '',
      headliner: '',
      controls: '',
      equipment: '',
    },
    interiorNotes: '',

    enginePhotos: {
      engine_bay: null,
      mechanical_details: null,
      visible_leaks: null,
      modified_parts: null,
      disassembled_parts: null,
    },
    classicOriginality: '',
    classicRestorationSummary: '',
    engineStepNotes: '',

    youtubeUrl: '',
    descriptionGeneral: '',
    descriptionCurrentState: '',
    descriptionKnownDefects: '',
    descriptionRepairs: '',
    descriptionModifications: '',
    descriptionExtraEquipment: '',
    descriptionBuyerCircumstances: '',
    descriptionAdditionalNotes: '',

    orientativePrice: null,
    orientativePriceSource: 'shitbid_auto',
    calculatedStartingPrice: null,
    reserveChoice: '',
    hasReservePrice: false,
    reservePrice: '',
    reserveAboveOrientativeConfirmed: false,
    reserveAboveOrientativeConfirmedAt: null,
    noReserveAccepted: false,
    noReserveAcceptedAt: null,
    finalPrice: null,
    expectedPrice: '',

    projectPhotos: [],
    projectState: {
      isComplete: '',
      isDisassembled: '',
      inRestoration: '',
      isModified: '',
      isBroken: '',
      starts: '',
      movesByItself: '',
      completedWorks: '',
      pendingWorks: '',
      missingParts: '',
      includedParts: '',
      notes: '',
    },

    veracityAccepted: false,
    veracityAcceptedAt: null,
    veracityTextVersion: VERACITY_TEXT_VERSION,
    veracityDigest: '',
  };
}

export function createSeedAdminSubmission(): AdminSubmission {
  const sampleDraft = createEmptyPublishDraft('classic');
  sampleDraft.id = 'PUB-DEMO-131';
  sampleDraft.sellerIntroCompleted = true;
  sampleDraft.sellerIntroStep = 4;
  sampleDraft.make = 'SEAT';
  sampleDraft.model = '131';
  sampleDraft.modelIsManual = true;
  sampleDraft.generation = 'Supermirafiori';
  sampleDraft.generationIsManual = true;
  sampleDraft.version = '1600 TC';
  sampleDraft.versionIsManual = true;
  sampleDraft.engineName = '1.6 Biárbol 95 CV';
  sampleDraft.engineIsManual = true;
  sampleDraft.engineCode = 'Desconocido';
  sampleDraft.displacementCc = '1592';
  sampleDraft.powerHp = '95';
  sampleDraft.powerKw = '70';
  sampleDraft.transmissionType = 'manual';
  sampleDraft.gearsCount = '5';
  sampleDraft.fuelType = 'gasolina';
  sampleDraft.manufactureYear = '1979';
  sampleDraft.firstRegistrationYear = '1980';
  sampleDraft.origin = 'nacional';
  sampleDraft.fichaTecnica = 'si';
  sampleDraft.permisoCirculacion = 'si';
  sampleDraft.trafficStatus = 'alta';
  sampleDraft.documentalStatus = 'verde';
  sampleDraft.insuranceStatus = 'no';
  sampleDraft.totalKeys = '2';
  sampleDraft.remoteKeys = 'ninguna';
  sampleDraft.centralLocking = 'no_dispone';
  sampleDraft.alarm = 'no_dispone';
  sampleDraft.itvStatus = 'caducada';
  sampleDraft.itvAttachSheet = 'no';
  sampleDraft.previousOwners = '2';
  sampleDraft.mileageKm = '118400';
  sampleDraft.mileageType = 'indicado_sin_verificar';
  sampleDraft.serviceBook = 'no_dispone';
  sampleDraft.invoices = 'algunas';
  sampleDraft.maintenanceStickers = 'ninguna';
  sampleDraft.timingBeltChanged = 'desconocido';
  sampleDraft.aspirationSystem = 'atmosferico';
  sampleDraft.hasModifications = 'no';
  sampleDraft.engineCurrentState = 'fugas';
  sampleDraft.hasCurrentFaults = 'si';
  sampleDraft.faultAreas = ['Motor', 'Carrocería'];
  sampleDraft.faultSymptoms = 'Pequeño rezume de aceite en tapa de balancines y óxido superficial en paso de rueda trasero.';
  sampleDraft.hasWarningLights = 'no';
  sampleDraft.hasPastAccidents = 'desconocido';
  sampleDraft.previousUse = 'particular';
  sampleDraft.seatsCount = '5';
  sampleDraft.doorsCount = '4';
  sampleDraft.bodyType = 'berlina';
  sampleDraft.exteriorPhotos.three_quarter_front = {
    id: 'seed-photo-1',
    dataUrl: catClassicImg,
    fileName: 'portada_demo.jpg',
    maskPlate: true,
  };
  sampleDraft.hasSpareWheel = 'si';
  sampleDraft.wheels.front_left = {
    photo: null,
    condition: 'Desgaste medio',
    wearLevel: 'Medio',
    treadDepth: '3-5 mm: desgaste medio',
    damages: 'Sin deformaciones',
    notes: '',
  };
  sampleDraft.wheels.front_right = { ...sampleDraft.wheels.front_left };
  sampleDraft.wheels.rear_left = { ...sampleDraft.wheels.front_left };
  sampleDraft.wheels.rear_right = { ...sampleDraft.wheels.front_left };
  sampleDraft.wheels.spare = { ...sampleDraft.wheels.front_left };
  sampleDraft.interiorStates = {
    seats: 'desgaste_normal',
    upholstery: 'desgaste_normal',
    steeringWheel: 'bueno',
    dashboard: 'bueno',
    doorPanels: 'desgaste_normal',
    floorMats: 'desgaste_importante',
    headliner: 'bueno',
    controls: 'bueno',
    equipment: 'desconocido',
  };
  sampleDraft.classicOriginality = 'Mayormente original, repintado hace unos 10 años.';
  sampleDraft.descriptionGeneral =
    'SEAT 131 Supermirafiori 1600 TC guardado en garaje privado. Arranca y circula, lleva ITV caducada por falta de uso.';
  sampleDraft.orientativePrice = 5000;
  sampleDraft.orientativePriceSource = 'shitbid_admin';
  sampleDraft.calculatedStartingPrice = 1000;
  sampleDraft.reserveChoice = 'with_reserve';
  sampleDraft.hasReservePrice = true;
  sampleDraft.reservePrice = '3000';
  sampleDraft.reserveAboveOrientativeConfirmed = false;
  sampleDraft.reserveAboveOrientativeConfirmedAt = null;
  sampleDraft.noReserveAccepted = false;
  sampleDraft.noReserveAcceptedAt = null;
  sampleDraft.finalPrice = null;
  sampleDraft.expectedPrice = '';
  sampleDraft.veracityAccepted = true;
  sampleDraft.veracityAcceptedAt = '2026-12-21T10:15:00.000Z';

  const seedPricing = buildPrivatePricingDossier({
    draft: sampleDraft,
    sellerEmail: 'usuario.demo@shitbid.es',
    orientativePriceOverride: 5000,
    nowIso: '2026-12-21T10:15:00.000Z',
  });

  return {
    id: 'PUB-DEMO-131',
    draft: sampleDraft,
    pricingDossier: seedPricing.ok ? seedPricing.dossier : undefined,
    status: 'pending',
    submittedByEmail: 'usuario.demo@shitbid.es',
    submittedByName: 'Usuario Demo',
    submittedAt: '2026-12-21T10:15:00.000Z',
    veracityRecord: {
      userEmail: 'usuario.demo@shitbid.es',
      acceptedAt: '2026-12-21T10:15:00.000Z',
      textVersion: VERACITY_TEXT_VERSION,
      publicationId: 'PUB-DEMO-131',
    },
    adminNotes: 'Ejemplo precargado para probar la bandeja de revisión administrativa.',
    correctionReason: '',
    verifiedChecks: [
      {
        id: 'chk-docs',
        label: 'Coincidencia de documentación declarada',
        source: 'declarado',
        checked: false,
      },
      {
        id: 'chk-plates',
        label: 'Ocultación de matrícula y datos personales',
        source: 'observado_documento',
        checked: true,
      },
      {
        id: 'chk-catalog',
        label: 'Validación de modelo manual en catálogo (SEAT 131)',
        source: 'comprobado_shitbid',
        checked: false,
      },
    ],
  };
}
