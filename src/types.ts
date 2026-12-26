export type ScreenId =
  | 'home'
  | 'favorites'
  | 'discover-match'
  | 'publish'
  | 'publish-category'
  | 'publish-intro'
  | 'publish-wizard'
  | 'publish-submitted'
  | 'admin-review'
  | 'admin-adjudications'
  | 'receipt-upload-portal'
  | 'bids'
  | 'profile'
  | 'search'
  | 'vehicle-detail'
  | 'login'
  | 'bid-pending'
  | 'recover-password'
  | 'register';

export type VerificationStatus = 'verified' | 'pending' | 'unverified';

export type PublishCategory = 'used' | 'classic' | 'project';

export type AdminReviewStatus =
  | 'pending'
  | 'in_review'
  | 'needs_corrections'
  | 'approved'
  | 'rejected';

export interface Vehicle {
  id: string;
  name: string;
  category: PublishCategory;
  auctionStatus?: 'live' | 'upcoming';
  startsInSeconds?: number;
  currentBid: number;
  /** Estimación independiente determinada por SHITBID (no vinculante). */
  orientativePrice?: number;
  /** Precio de salida automático = 20 % del precio orientativo SHITBID. */
  startingPrice?: number;
  /** Precio final real de cierre tras pujas (null mientras siga abierta o sin adjudicar). */
  finalPrice?: number | null;
  initialRemainingSeconds: number;
  imageUrl: string;
  imageAlt: string;
  auctionCode?: string;
  location?: string;
  sellerHandle?: string;
  bidCount?: number;
  listingDraft?: PublishDraft;
}

export interface DemoUser {
  email: string;
  displayName: string;
  keepSignedIn: boolean;
  verificationStatus: VerificationStatus;
}

export interface UploadedPhoto {
  id: string;
  dataUrl: string;
  fileName: string;
  maskPlate?: boolean;
  tag?: string;
}

export interface WheelSpec {
  photo: UploadedPhoto | null;
  condition: string;
  wearLevel: string;
  treadDepth: string;
  damages: string;
  notes: string;
}

export interface InteriorStates {
  seats: string;
  upholstery: string;
  steeringWheel: string;
  dashboard: string;
  doorPanels: string;
  floorMats: string;
  headliner: string;
  controls: string;
  equipment: string;
}

export interface ProjectStateData {
  isComplete: string;
  isDisassembled: string;
  inRestoration: string;
  isModified: string;
  isBroken: string;
  starts: string;
  movesByItself: string;
  completedWorks: string;
  pendingWorks: string;
  missingParts: string;
  includedParts: string;
  notes: string;
}

export interface PublishDraft {
  id: string;
  category: PublishCategory | null;
  currentStep: number;
  updatedAt: string;
  correctionFromAdmin?: string;
  sellerIntroCompleted?: boolean;
  sellerIntroStep?: 1 | 2 | 3 | 4;

  // 4.1 & 4.2 Identificación y catálogo
  catalogYearFilter: string;
  make: string;
  makeIsManual: boolean;
  model: string;
  modelIsManual: boolean;
  generation: string;
  generationIsManual: boolean;
  version: string;
  versionIsManual: boolean;
  engineName: string;
  engineIsManual: boolean;
  engineCode: string;
  displacementCc: string;
  powerHp: string;
  powerKw: string;
  transmissionType: string; // manual | automatic | semi_auto | cvt | desconocido | ''
  gearsCount: string;
  fuelType: string; // gasolina | diesel | hibrido | phev | electrico | glp | otro | desconocido | ''
  manufactureYear: string;
  firstRegistrationYear: string;
  origin: string; // nacional | importado | desconocido | ''
  originCountry: string;

  // 4.3 Documentación
  fichaTecnica: string; // si | no | desconocido | ''
  fichaTecnicaPhotos: UploadedPhoto[];
  permisoCirculacion: string; // si | no | desconocido | ''
  permisoCirculacionPhotos: UploadedPhoto[];
  trafficStatus: string; // alta | baja_temporal | baja_definitiva | desconocida | ''
  trafficNotes: string;
  documentalStatus: string; // verde | naranja | rojo | ''
  environmentalLabel: string; // cero | eco | c | b | sin_etiqueta | desconocido | ''
  insuranceStatus: string; // si | no | desconocido | ''
  documentationNotes: string;

  // 4.4 Llaves y equipamiento
  totalKeys: string;
  remoteKeys: string;
  centralLocking: string;
  alarm: string;

  // 4.5 ITV
  itvStatus: string;
  itvExpiryDate: string;
  itvAttachSheet: string; // si | no | ''
  itvSheetPhotos: UploadedPhoto[];
  itvNotes: string;

  // 4.6 Propietarios anteriores
  previousOwners: string;
  previousOwnersNotes: string;

  // 4.7 Kilometraje
  mileageKm: string;
  mileageType: string;

  // 4.8 Historial y mantenimiento
  serviceBook: string;
  invoices: string;
  maintenanceStickers: string;
  lastServiceYear: string;
  lastServiceKm: string;
  lastServiceType: string;
  serviceProofPhotos: UploadedPhoto[];

  timingBeltChanged: string;
  timingBeltYear: string;
  timingBeltKm: string;
  timingBeltWaterPump: string;

  clutchReplaced: string;
  flywheelType: string;
  flywheelKitDetail: string;
  clutchYear: string;
  clutchKm: string;

  autoMaintenance: string;
  autoMaintenanceType: string;
  autoLastYear: string;
  autoLastKm: string;
  autoRepaired: string;
  autoRepairYear: string;
  autoRepairKm: string;
  autoRepairNotes: string;

  aspirationSystem: string;
  turboRepaired: string;
  turboRepairYear: string;
  turboRepairKm: string;
  turboPartCondition: string;
  turboNotes: string;

  brakesDiscs: string;
  brakesPads: string;
  brakesOtherRepairs: string[];
  brakesYear: string;
  brakesKm: string;
  brakesStatus: string;
  brakesNotes: string;

  coolingRadiator: string;
  coolingWaterPump: string;
  coolingThermostat: string;
  coolingOther: string[];
  coolingFanSystem: string;
  coolingStatus: string;
  coolingNotes: string;

  batteryReplaced: string;
  batteryYear: string;
  electricalRepairs: string[];
  electricalStatus: string;
  electricalNotes: string;

  suspensionRepairs: string[];
  suspensionStatus: string;
  suspensionYear: string;
  suspensionKm: string;
  suspensionNotes: string;

  exhaustRepairs: string[];
  exhaustModification: string;
  exhaustStatus: string;
  exhaustNotes: string;

  tiresReplaced: string;
  alignmentDone: string;
  irregularWearRepairs: string;
  tiresHistoryNotes: string;

  acType: string;
  acWorking: string;
  acRepairs: string[];
  acYear: string;
  acKm: string;
  acNotes: string;

  bodyworkWorks: string[];
  bodyworkYear: string;
  bodyworkNotes: string;

  hasModifications: string;
  modificationAreas: string[];
  modificationHomologation: string;
  modificationNotes: string;

  engineInternalRepairs: string[];
  engineRepairYear: string;
  engineRepairKm: string;
  engineCurrentState: string;
  engineNotes: string;

  fuelSystemRepairs: string[];
  fuelSystemStatus: string;
  fuelSystemNotes: string;

  startingComponents: string[];
  startingStatus: string;
  startingYear: string;
  startingKm: string;
  startingNotes: string;

  manifoldsRepairs: string[];
  hasEgr: string;
  egrRepairs: string[];
  manifoldsNotes: string;

  drivetrainRepairs: string[];
  drivetrainStatus: string;
  drivetrainYear: string;
  drivetrainKm: string;
  drivetrainNotes: string;

  classicComponentsPresence: string;

  // 4.9 Averías y problemas actuales
  hasCurrentFaults: string;
  faultAreas: string[];
  faultSymptoms: string;
  faultWhenAppears: string;
  faultAffectsDriving: string;
  faultPendingRepair: string;
  hasWarningLights: string;
  warningLightsDetail: string;

  // 4.10 Accidentes y daños anteriores
  hasPastAccidents: string;
  accidentTypes: string[];
  accidentRepairState: string;
  accidentNotes: string;

  // 4.11 Uso anterior
  previousUse: string;
  previousUseNotes: string;

  // 4.12 Plazas y configuración (sin color exterior ni original)
  seatsCount: string;
  doorsCount: string;
  bodyType: string;

  // Paso 2: Exterior y ruedas
  exteriorPhotos: Record<string, UploadedPhoto | null>;
  wheels: {
    front_left: WheelSpec;
    front_right: WheelSpec;
    rear_left: WheelSpec;
    rear_right: WheelSpec;
    spare: WheelSpec;
  };
  hasSpareWheel: string; // si | no | desconocido | ''
  exteriorDamageTypes: string[];
  exteriorDamagesNotes: string;

  // Paso 3: Interior y habitáculo
  interiorPhotos: Record<string, UploadedPhoto | null>;
  interiorStates: InteriorStates;
  interiorNotes: string;

  // Paso 4: Motor y mecánica
  enginePhotos: Record<string, UploadedPhoto | null>;
  classicOriginality: string;
  classicRestorationSummary: string;
  engineStepNotes: string;

  // Paso 5: Vídeo y descripción (o Paso 2/4 en Proyecto)
  youtubeUrl: string;
  descriptionGeneral: string;
  descriptionCurrentState: string;
  descriptionKnownDefects: string;
  descriptionRepairs: string;
  descriptionModifications: string;
  descriptionExtraEquipment: string;
  descriptionBuyerCircumstances: string;
  descriptionAdditionalNotes: string;

  // 4 conceptos económicos independientes:
  // 1) orientativePrice (SHITBID), 2) calculatedStartingPrice (20 %), 3) reservePrice (privado opcional), 4) finalPrice (resultado de pujas)
  orientativePrice?: number | null;
  orientativePriceSource?: 'shitbid_auto' | 'shitbid_admin';
  calculatedStartingPrice?: number | null;
  reserveChoice?: '' | 'with_reserve' | 'without_reserve';
  hasReservePrice: boolean;
  reservePrice: string;
  reserveAboveOrientativeConfirmed?: boolean;
  reserveAboveOrientativeConfirmedAt?: string | null;
  noReserveAccepted?: boolean;
  noReserveAcceptedAt?: string | null;
  finalPrice?: number | null;
  /** Campo heredado solo para compatibilidad histórica con borradores antiguos. No se usa para calcular el precio de salida. */
  expectedPrice: string;

  // Específico de Proyecto
  projectPhotos: UploadedPhoto[];
  projectState: ProjectStateData;

  // Declaración de veracidad (Paso final)
  veracityAccepted: boolean;
  veracityAcceptedAt: string | null;
  veracityTextVersion: string;
  veracityDigest: string;
}

export interface PrivatePricingDossier {
  /** 1. Estimación independiente de SHITBID (no editable por el vendedor ni afectada por la reserva). */
  orientativePrice: number;
  orientativePriceSource?: 'shitbid_auto' | 'shitbid_admin';
  /** 2. Precio de salida automático = orientativePrice × 0,20. */
  startingPrice: number;
  /** 3. Modalidad y precio de reserva privado opcional del vendedor (>= startingPrice). */
  reserveChoice: 'with_reserve' | 'without_reserve';
  hasReservePrice: boolean;
  reservePrice: number | null;
  reserveAboveOrientativeConfirmed: boolean;
  reserveAboveOrientativeConfirmedAt: string | null;
  noReserveAccepted: boolean;
  noReserveAcceptedAt: string | null;
  /** 4. Precio final real de adjudicación tras cierre de subasta (null hasta adjudicación válida). */
  finalPrice: number | null;
  /** Campo heredado opcional solo para compatibilidad con expedientes antiguos ya almacenados. */
  expectedPrice?: number;
  sellerEmail: string;
  category: PublishCategory;
  isAuctionActive: boolean;
  lockedAt: string | null;
}

export interface AdminSubmission {
  id: string;
  draft: PublishDraft;
  pricingDossier?: PrivatePricingDossier;
  status: AdminReviewStatus;
  submittedByEmail: string;
  submittedByName: string;
  submittedAt: string;
  veracityRecord: {
    userEmail: string;
    acceptedAt: string;
    textVersion: string;
    publicationId: string;
  };
  adminNotes: string;
  correctionReason: string;
  verifiedChecks: {
    id: string;
    label: string;
    source: 'declarado' | 'observado_documento' | 'comprobado_shitbid';
    checked: boolean;
  }[];
}
