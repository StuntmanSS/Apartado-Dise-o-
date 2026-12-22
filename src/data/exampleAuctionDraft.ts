import { PublishDraft } from '../types';
import { createEmptyPublishDraft, VERACITY_TEXT_VERSION } from './catalogData';

/**
 * Ficha completa ficticia de ejemplo para un único vehículo real en subasta
 * (Pontiac Firebird 3.4 V6 Coupé 1994) para previsualizar el diseño definitivo
 * de la ficha pública de solo lectura orientada al comprador.
 */
export const PONTIAC_FIREBIRD_EXAMPLE_DRAFT: PublishDraft = {
  ...createEmptyPublishDraft('classic'),
  id: 'draft-demo-firebird-1994',
  category: 'classic',
  currentStep: 6,
  updatedAt: '2026-12-20T17:40:00.000Z',

  // Identificación y catálogo
  catalogYearFilter: '1994',
  make: 'Pontiac',
  makeIsManual: false,
  model: 'Firebird',
  modelIsManual: false,
  generation: '4ª generación (1993–2002)',
  generationIsManual: false,
  version: '3.4 V6 Coupé 5 vel.',
  versionIsManual: false,
  engineName: '3.4 V6 L32 atmosférico',
  engineIsManual: false,
  engineCode: 'GM L32',
  displacementCc: '3350',
  powerHp: '160',
  powerKw: '118',
  transmissionType: 'manual',
  gearsCount: '5',
  fuelType: 'gasolina',
  manufactureYear: '1994',
  firstRegistrationYear: '1995',
  origin: 'importado',
  originCountry: 'Estados Unidos (matriculado en España)',

  // Documentación
  fichaTecnica: 'si',
  fichaTecnicaPhotos: [],
  permisoCirculacion: 'si',
  permisoCirculacionPhotos: [],
  trafficStatus: 'alta',
  trafficNotes: 'Sin cargas, embargos ni reservas de dominio. Listo para transferencia.',
  documentalStatus: 'verde',
  environmentalLabel: '',
  insuranceStatus: 'si',
  documentationNotes:
    'Documentación española completa en regla a nombre del vendedor. Impuesto de circulación municipal al día.',

  // Llaves y equipamiento
  totalKeys: '2',
  remoteKeys: '1',
  centralLocking: 'si',
  alarm: 'no',

  // ITV
  itvStatus: 'en_vigor',
  itvExpiryDate: '2027-04',
  itvAttachSheet: 'si',
  itvSheetPhotos: [],
  itvNotes: 'Última ITV pasada favorablemente sin defectos graves; únicamente anotación leve de sudoración en tapa de balancines.',

  // Propietarios anteriores
  previousOwners: '3',
  previousOwnersNotes: 'Últimos 6 años en propiedad del vendedor actual, guardado habitualmente bajo techo.',

  // Kilometraje
  mileageKm: '184620',
  mileageType: 'marcados_cuadro',

  // Historial y mantenimiento
  serviceBook: 'no',
  invoices: 'parcial',
  maintenanceStickers: 'si',
  lastServiceYear: '2025',
  lastServiceKm: '182100',
  lastServiceType: 'Aceite 10W-40, filtro de aceite, filtro de aire, bujías y revisión general',
  serviceProofPhotos: [],

  timingBeltChanged: 'Cadena de distribución (sin correa)',
  timingBeltYear: '',
  timingBeltKm: '',
  timingBeltWaterPump: 'no',

  clutchReplaced: 'si',
  flywheelType: 'Monomasa',
  flywheelKitDetail: 'Kit completo disco, prensa y collarín',
  clutchYear: '2022',
  clutchKm: '169400',

  aspirationSystem: 'Atmosférico',

  brakesDiscs: 'Sustituidos delanteros',
  brakesPads: 'Sustituidas delanteras y traseras',
  brakesOtherRepairs: ['Líquido de frenos', 'Latiguillos delanteros'],
  brakesYear: '2024',
  brakesKm: '177800',
  brakesStatus: 'Frenada firme y recta sin vibraciones',
  brakesNotes: 'Discos ventilados delanteros nuevos en 2024 con menos de 7.000 km de uso.',

  coolingRadiator: 'si',
  coolingWaterPump: 'si',
  coolingThermostat: 'si',
  coolingOther: ['Manguito superior', 'Anticongelante renovado'],
  coolingFanSystem: 'Electroventilador funciona correctamente',
  coolingStatus: 'Temperatura estable en ciudad y carretera',
  coolingNotes: 'Se sustituyó radiador y bomba de agua de forma preventiva en 2023.',

  batteryReplaced: 'si',
  batteryYear: '2024',
  electricalRepairs: ['Motor de faro escamoteable derecho'],
  electricalStatus: 'Arranque en frío y caliente correcto',
  electricalNotes: 'Faros escamoteables suben y bajan ambos sin atascos. Elevalunas derecho sube algo lento.',

  suspensionRepairs: ['Amortiguadores traseros', 'Rótulas dirección'],
  suspensionStatus: 'Correcta para su edad, sin holguras notables',
  suspensionYear: '2023',
  suspensionKm: '174000',
  suspensionNotes: '',

  exhaustRepairs: ['Silencioso trasero doble salida'],
  exhaustModification: 'Silencioso deportivo con doble cola cromada (pasa ITV)',
  exhaustStatus: 'Sin fugas ni óxido perforante',
  exhaustNotes: '',

  tiresReplaced: 'si',
  alignmentDone: 'si',
  irregularWearRepairs: 'no',
  tiresHistoryNotes: 'Cuatro neumáticos 225/55 R16 con fabricación 2023 y alineado tras cambio de rótulas.',

  acType: 'Aire acondicionado manual',
  acWorking: 'Enfría poco / requiere recarga',
  acRepairs: [],
  acYear: '',
  acKm: '',
  acNotes: 'El compresor acopla, pero apenas enfría; probable recarga de gas pendiente.',

  bodyworkWorks: ['Pintura original'],
  bodyworkYear: '',
  bodyworkNotes:
    'Conserva pintura roja de origen con barniz saltado y decolorado por el sol en el paragolpes delantero, capó y zona superior del techo. Sin óxido estructural en bajos ni pasos de rueda.',

  hasModifications: 'si',
  modificationAreas: ['Llantas', 'Escape'],
  modificationHomologation: 'Equivalente / pasa ITV sin observaciones',
  modificationNotes: 'Llantas aftermarket 16" de 5 radios negras con aro pulido y silencioso trasero doble salida.',

  engineInternalRepairs: ['Junta tapa de balancines'],
  engineRepairYear: '2024',
  engineRepairKm: '179000',
  engineCurrentState: 'Arranca a la primera, ralentí estable y buen empuje',
  engineNotes: 'Motor V6 atmosférico muy fiable y sencillo de mantener.',

  fuelSystemRepairs: ['Filtro de gasolina', 'Limpieza cuerpo mariposa'],
  fuelSystemStatus: 'Correcto',
  fuelSystemNotes: '',

  startingComponents: ['Bujías y cables de encendido'],
  startingStatus: 'Correcto',
  startingYear: '2025',
  startingKm: '182100',
  startingNotes: '',

  classicComponentsPresence: 'Vehículo completo con todos sus paneles, molduras y emblemas de origen',

  // Averías y problemas actuales
  hasCurrentFaults: 'si',
  faultAreas: ['Climatización', 'Elevalunas / interior'],
  faultSymptoms:
    'El aire acondicionado enfría muy poco (pendiente de carga), el elevalunas del copiloto sube algo despacio y la orejera izquierda del asiento del conductor tiene la tela descosida.',
  faultWhenAppears: 'Continuo',
  faultAffectsDriving: 'no',
  faultPendingRepair: 'si',
  hasWarningLights: 'no',
  warningLightsDetail: '',

  // Accidentes anteriores
  hasPastAccidents: 'no',
  accidentTypes: [],
  accidentRepairState: 'No aplica',
  accidentNotes: 'Sin golpes estructurales conocidos; únicamente marcas de aparcamiento y chinazos de carretera en el morro.',

  // Uso anterior
  previousUse: 'particular',
  previousUseNotes: 'Uso recreativo de fines de semana y concentraciones locales de americanos.',

  // Configuración
  seatsCount: '4',
  doorsCount: '3',
  bodyType: 'Coupé',

  // Paso 2: Exterior, ruedas y daños (mismo vehículo real)
  exteriorPhotos: {
    three_quarter_front: {
      id: 'fb-ext-34f',
      dataUrl: '/src/assets/images/pontiac_firebird_1797874828625.jpg',
      fileName: 'firebird-34-delantero.jpg',
      maskPlate: true,
    },
    front: {
      id: 'fb-ext-front',
      dataUrl: '/src/assets/images/fb_front_straight_1797941685432.jpg',
      fileName: 'firebird-frontal.jpg',
      maskPlate: true,
    },
    left_side: {
      id: 'fb-ext-left',
      dataUrl: '/src/assets/images/fb_side_left_1797940125937.jpg',
      fileName: 'firebird-lateral-izquierdo.jpg',
      maskPlate: false,
    },
    three_quarter_rear: {
      id: 'fb-ext-34r',
      dataUrl: '/src/assets/images/fb_rear_34_1797940123669.jpg',
      fileName: 'firebird-34-trasero.jpg',
      maskPlate: true,
    },
    rear: {
      id: 'fb-ext-rear',
      dataUrl: '/src/assets/images/fb_rear_straight_1797941687625.jpg',
      fileName: 'firebird-trasero.jpg',
      maskPlate: true,
    },
    damage_1: {
      id: 'fb-dmg-1',
      dataUrl: '/src/assets/images/fb_damage_paint_1797940125802.jpg',
      fileName: 'firebird-dano-barniz-morro.jpg',
      maskPlate: false,
    },
    damage_2: {
      id: 'fb-dmg-2',
      dataUrl: '/src/assets/images/fb_damage_scratch_1797941689642.jpg',
      fileName: 'firebird-dano-aranazo-puerta.jpg',
      maskPlate: false,
    },
  },
  wheels: {
    front_left: {
      photo: {
        id: 'fb-wheel-fl',
        dataUrl: '/src/assets/images/fb_wheel_fl_1797940125252.jpg',
        fileName: 'firebird-rueda-delantera-izq.jpg',
        maskPlate: false,
      },
      condition: 'Muy buen estado',
      wearLevel: 'Uniforme',
      treadDepth: '5–7 mm: buen nivel de dibujo',
      damages: 'Ligero roce superficial en aro pulido',
      notes: '225/55 R16 · DOT 2023',
    },
    front_right: {
      photo: null,
      condition: 'Muy buen estado',
      wearLevel: 'Uniforme',
      treadDepth: '5–7 mm: buen nivel de dibujo',
      damages: 'Sin deformaciones ni bordillazos graves',
      notes: '225/55 R16 · DOT 2023',
    },
    rear_left: {
      photo: null,
      condition: 'Desgaste normal',
      wearLevel: 'Uniforme',
      treadDepth: '3–5 mm: desgaste medio',
      damages: 'Sin daños',
      notes: '225/55 R16 · DOT 2023',
    },
    rear_right: {
      photo: null,
      condition: 'Desgaste normal',
      wearLevel: 'Uniforme',
      treadDepth: '3–5 mm: desgaste medio',
      damages: 'Sin daños',
      notes: '225/55 R16 · DOT 2023',
    },
    spare: {
      photo: null,
      condition: 'Tipo galleta',
      wearLevel: '',
      treadDepth: '',
      damages: '',
      notes: 'Rueda de emergencia original alojada en el hueco lateral del maletero con gato.',
    },
  },
  hasSpareWheel: 'si',
  exteriorDamageTypes: ['Pintura deteriorada', 'Arañazos'],
  exteriorDamagesNotes:
    'Barniz saltado por el sol en el paragolpes delantero y borde del capó, más pequeños chinazos de autovía y algún arañazo fino acorde a 30 años de pintura de fábrica. Chapa recta y sin golpes fuertes.',

  // Paso 3: Interior
  interiorPhotos: {
    dashboard: {
      id: 'fb-int-dash',
      dataUrl: '/src/assets/images/fb_interior_dash_1797940128010.jpg',
      fileName: 'firebird-interior-salpicadero.jpg',
      maskPlate: false,
    },
    front_seats: {
      id: 'fb-int-seats',
      dataUrl: '/src/assets/images/fb_seat_damage_1797941686488.jpg',
      fileName: 'firebird-asiento-orejera.jpg',
      maskPlate: false,
    },
  },
  interiorStates: {
    seats: 'desgaste_importante',
    upholstery: 'desgaste_importante',
    steeringWheel: 'desgaste_normal',
    dashboard: 'bueno',
    doorPanels: 'bueno',
    floorMats: 'desgaste_normal',
    headliner: 'bueno',
    controls: 'bueno',
    equipment: 'bueno',
  },
  interiorNotes:
    'Salpicadero completo sin grietas visibles y relojes operativos. La orejera exterior del asiento del conductor y parte del acompañante presentan descosido/roce de entrada y salida (mostrado en fotografía). Radio original conservada.',

  // Paso 4: Motor y mecánica
  enginePhotos: {
    engine_bay: {
      id: 'fb-eng-bay',
      dataUrl: '/src/assets/images/fb_engine_bay_1797940127396.jpg',
      fileName: 'firebird-vano-motor.jpg',
      maskPlate: false,
    },
  },
  classicOriginality: 'Conservado de origen con mejoras reversibles (llantas y silencioso)',
  classicRestorationSummary:
    'Mantenimiento mecánico al día para circular con fiabilidad; pendiente de repintado estético y retapizado de orejeras si el comprador busca estado de concurso.',
  engineStepNotes:
    'Arranca al toque en frío, mantiene presión de aceite estable y los faros escamoteables abren y cierran perfectamente. Vano motor sin maquillar para mostrar su estado real.',

  // Paso 5: Vídeo y descripción completa
  youtubeUrl: '',
  descriptionGeneral:
    'Pontiac Firebird 4ª generación de 1994 con motor 3.4 V6 atmosférico y caja manual de 5 velocidades (configuración cada vez más difícil de encontrar en España). Coche honesto, completo y plenamente utilizable a diario o en salidas de fin de semana, con documentación nacional e ITV en vigor hasta abril de 2027.',
  descriptionCurrentState:
    'Mecánicamente al día: radiador, bomba de agua, embrague, discos/pastillas delanteros, batería y mantenimiento de aceite y bujías hechos en los últimos años. Estéticamente conserva su pintura roja original con el desgaste propio del sol en el morro.',
  descriptionKnownDefects:
    '1) Barniz saltado y chinazos en paragolpes delantero y borde del capó. 2) Orejera de tela del asiento del conductor descosida. 3) Aire acondicionado con poca carga. 4) Elevalunas derecho algo lento.',
  descriptionRepairs:
    'Embrague completo (2022), radiador y bomba de agua (2023), amortiguadores traseros y alineado (2023), discos y pastillas delanteros + batería (2024), aceite, filtros y bujías (2025).',
  descriptionModifications:
    'Llantas de 16" de 5 radios negras con aro pulido y silencioso trasero de doble salida; todo pasa ITV sin problema.',
  descriptionExtraEquipment:
    'Dos llaves (una con mando), rueda de repuesto tipo galleta con gato original y radio cassette Pontiac original montada.',
  descriptionBuyerCircumstances:
    'El vehículo se encuentra en Valencia capital y puede retirarse rodando sin problema (seguro e ITV en vigor) o en plataforma. Se entrega con contrato de compraventa y transferencia gestionada tras cierre de subasta.',
  descriptionAdditionalNotes:
    'Se vende por falta de espacio en garaje para otro proyecto. Cualquier duda técnica queda reflejada tal cual está el coche, sin maquillar.',

  // Declaración de veracidad
  veracityAccepted: true,
  veracityAcceptedAt: '2026-12-20T17:40:00.000Z',
  veracityTextVersion: VERACITY_TEXT_VERSION,
  veracityDigest: 'SB-VRF-94FB-8841',
};
