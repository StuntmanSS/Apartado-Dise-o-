import { AdminSubmission, PublishDraft } from '../types';

export interface FieldEvaluation {
  step: number;
  section: string;
  label: string;
  required: boolean;
  value: string;
  isUnknown: boolean;
  isAnswered: boolean;
}

export interface ScoringResult {
  totalApplicable: number;
  answeredCount: number;
  unknownCount: number;
  progressPercent: number;
  completenessPercent: number;
  verificationPercent: number;
  verificationBreakdown: {
    declaredCount: number;
    observedInDocsCount: number;
    verifiedByShitbidCount: number;
  };
  missingFields: FieldEvaluation[];
  unknownFields: FieldEvaluation[];
  stepMissingCounts: Record<number, number>;
  canSubmit: boolean;
}

const UNKNOWN_VALUES = new Set(['desconocido', 'desconocida', 'Desconocido', 'Desconocida']);

function isUnknownValue(val: string): boolean {
  return UNKNOWN_VALUES.has(val.trim());
}

function evalField(
  step: number,
  section: string,
  label: string,
  value: string,
  required = true
): FieldEvaluation {
  const trimmed = (value ?? '').trim();
  return {
    step,
    section,
    label,
    required,
    value: trimmed,
    isUnknown: isUnknownValue(trimmed),
    isAnswered: trimmed.length > 0,
  };
}

export interface DocumentalIndicator {
  color: 'verde' | 'naranja' | 'rojo';
  label: string;
  description: string;
  badgeClass: string;
}

/**
 * Calcula automáticamente el indicador documental para la vista del comprador
 * en función de ficha técnica, permiso de circulación, situación en Tráfico e ITV.
 * El vendedor nunca elige este color manualmente.
 */
export function computeDocumentalStatus(
  draft: PublishDraft
): DocumentalIndicator {
  const isProject = draft.category === 'project';
  const hasFicha = draft.fichaTecnica === 'si';
  const noFicha = draft.fichaTecnica === 'no';
  const hasPermiso = draft.permisoCirculacion === 'si';
  const noPermiso = draft.permisoCirculacion === 'no';
  const isAlta = draft.trafficStatus === 'alta';
  const isBajaDef = draft.trafficStatus === 'baja_definitiva';
  const isItvOk =
    draft.itvStatus === 'en_vigor' || draft.itvStatus === 'exento_historico';

  // Escenarios menos favorables -> Rojo
  if (
    isBajaDef ||
    (noFicha && noPermiso) ||
    (noFicha && !isAlta)
  ) {
    return {
      color: 'rojo',
      label: 'Rojo · Documentación incompleta o baja definitiva',
      description:
        'Baja definitiva o ausencia de documentación esencial (ficha técnica / permiso).',
      badgeClass: 'bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5]',
    };
  }

  // Escenario más favorable -> Verde
  if (isAlta && hasFicha && hasPermiso && (isItvOk || (isProject && !draft.itvStatus))) {
    return {
      color: 'verde',
      label: 'Verde · Documentación favorable y al día',
      description:
        'Alta en Tráfico con ficha técnica, permiso de circulación e ITV en vigor/exenta.',
      badgeClass: 'bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]',
    };
  }

  // Escenarios intermedios (ITV caducada/sin ITV, baja temporal, en trámite, falta 1 doc o desconocido) -> Naranja
  return {
    color: 'naranja',
    label: 'Naranja · Requiere trámite, ITV o revisión documental',
    description:
      'Baja temporal, documentación en trámite, ITV caducada/ausente o algún dato pendiente.',
    badgeClass: 'bg-[#FFEDD5] text-[#9A3412] border border-[#FDBA74]',
  };
}

export function computeVeracityDigest(draft: PublishDraft): string {
  const payload = {
    category: draft.category,
    make: draft.make,
    model: draft.model,
    generation: draft.generation,
    version: draft.version,
    engineName: draft.engineName,
    engineCode: draft.engineCode,
    manufactureYear: draft.manufactureYear,
    firstRegistrationYear: draft.firstRegistrationYear,
    origin: draft.origin,
    fichaTecnica: draft.fichaTecnica,
    permisoCirculacion: draft.permisoCirculacion,
    trafficStatus: draft.trafficStatus,
    environmentalLabel: draft.environmentalLabel,
    itvStatus: draft.itvStatus,
    mileageKm: draft.mileageKm,
    mileageType: draft.mileageType,
    hasCurrentFaults: draft.hasCurrentFaults,
    faultSymptoms: draft.faultSymptoms,
    hasPastAccidents: draft.hasPastAccidents,
    hasModifications: draft.hasModifications,
    descriptionGeneral: draft.descriptionGeneral,
    projectState: draft.projectState,
  };
  return JSON.stringify(payload);
}

export function evaluatePublishDraft(
  draft: PublishDraft,
  submission?: AdminSubmission
): ScoringResult {
  const fields: FieldEvaluation[] = [];
  const cat = draft.category ?? 'used';

  // --- PASO 1: DATOS COMUNES A TODAS LAS CATEGORÍAS ---
  fields.push(evalField(1, 'Identificación', 'Marca', draft.make, true));
  fields.push(evalField(1, 'Identificación', 'Modelo', draft.model, true));
  fields.push(evalField(1, 'Identificación', 'Generación', draft.generation, false));
  fields.push(evalField(1, 'Identificación', 'Versión', draft.version, false));
  fields.push(evalField(1, 'Identificación', 'Motorización', draft.engineName, true));
  fields.push(evalField(1, 'Identificación', 'Código de motor', draft.engineCode, false));
  fields.push(evalField(1, 'Identificación', 'Año de fabricación', draft.manufactureYear, true));
  fields.push(
    evalField(1, 'Identificación', 'Año de primera matriculación', draft.firstRegistrationYear, true)
  );
  fields.push(evalField(1, 'Identificación', 'Procedencia', draft.origin, true));
  if (draft.origin === 'importado') {
    fields.push(evalField(1, 'Identificación', 'País de origen', draft.originCountry, true));
  }

  // Documentación (todas las categorías)
  fields.push(evalField(1, 'Documentación', 'Ficha técnica', draft.fichaTecnica, true));
  fields.push(evalField(1, 'Documentación', 'Permiso de circulación', draft.permisoCirculacion, true));
  fields.push(evalField(1, 'Documentación', 'Situación administrativa en Tráfico', draft.trafficStatus, true));
  if (cat === 'used') {
    fields.push(evalField(1, 'Documentación', 'Etiqueta ambiental DGT', draft.environmentalLabel, true));
  }
  fields.push(evalField(1, 'Documentación', 'Seguro del vehículo', draft.insuranceStatus, true));

  if (cat === 'used' || cat === 'classic') {
    // 4.4 Llaves y equipamiento
    fields.push(evalField(1, 'Llaves y equipamiento', 'Número total de llaves', draft.totalKeys, true));
    fields.push(evalField(1, 'Llaves y equipamiento', 'Llaves con mando', draft.remoteKeys, true));
    fields.push(evalField(1, 'Llaves y equipamiento', 'Cierre centralizado', draft.centralLocking, true));
    fields.push(evalField(1, 'Llaves y equipamiento', 'Alarma antirrobo', draft.alarm, true));

    // 4.5 ITV
    fields.push(evalField(1, 'ITV', 'Estado ITV', draft.itvStatus, true));
    if (draft.itvStatus === 'en_vigor') {
      fields.push(evalField(1, 'ITV', 'Fecha de vencimiento ITV', draft.itvExpiryDate, false));
    }
    fields.push(evalField(1, 'ITV', 'Adjuntar hoja de inspección ITV', draft.itvAttachSheet, true));

    // 4.6 Propietarios anteriores
    fields.push(evalField(1, 'Propietarios anteriores', 'Propietarios anteriores', draft.previousOwners, true));

    // 4.7 Kilometraje
    fields.push(evalField(1, 'Kilometraje', 'Tipo de kilometraje', draft.mileageType, true));
    if (draft.mileageType !== 'desconocido') {
      fields.push(evalField(1, 'Kilometraje', 'Kilómetros', draft.mileageKm, true));
    }

    // 4.8 Historial y mantenimiento
    fields.push(evalField(1, 'Historial y mantenimiento', 'Libro de mantenimiento', draft.serviceBook, true));
    fields.push(evalField(1, 'Historial y mantenimiento', 'Facturas', draft.invoices, true));
    fields.push(
      evalField(1, 'Historial y mantenimiento', 'Etiquetas o adhesivos', draft.maintenanceStickers, true)
    );
    fields.push(
      evalField(1, 'Historial y mantenimiento', 'Correa de distribución', draft.timingBeltChanged, true)
    );
    if (draft.timingBeltChanged === 'si') {
      fields.push(
        evalField(1, 'Historial y mantenimiento', 'Bomba de agua con distribución', draft.timingBeltWaterPump, true)
      );
    }

    // Condicional transmisión
    if (draft.transmissionType === 'manual' || draft.transmissionType === 'semi_auto') {
      fields.push(evalField(1, 'Embrague', 'Sustitución de embrague', draft.clutchReplaced, true));
      if (draft.clutchReplaced === 'si') {
        fields.push(evalField(1, 'Embrague', 'Tipo de volante motor', draft.flywheelType, true));
      }
    }
    if (draft.transmissionType === 'automatic' || draft.transmissionType === 'semi_auto' || draft.transmissionType === 'cvt') {
      fields.push(
        evalField(1, 'Caja automática', 'Mantenimiento caja automática', draft.autoMaintenance, true)
      );
      fields.push(
        evalField(1, 'Caja automática', 'Reparación o sustitución de caja', draft.autoRepaired, true)
      );
    }

    // Sobrealimentación
    fields.push(evalField(1, 'Sobrealimentación', 'Sistema de sobrealimentación', draft.aspirationSystem, true));
    if (
      draft.aspirationSystem &&
      draft.aspirationSystem !== 'atmosferico' &&
      draft.aspirationSystem !== 'desconocido'
    ) {
      fields.push(evalField(1, 'Sobrealimentación', 'Estado del turbo/compresor', draft.turboRepaired, true));
    }

    // Bloques mecánicos adicionales (completos en usado, simplificados en clásico)
    if (cat === 'used') {
      fields.push(evalField(1, 'Frenos', 'Estado actual de frenos', draft.brakesStatus, true));
      fields.push(evalField(1, 'Refrigeración', 'Estado actual refrigeración', draft.coolingStatus, true));
      fields.push(evalField(1, 'Electricidad', 'Batería sustituida', draft.batteryReplaced, true));
      fields.push(evalField(1, 'Electricidad', 'Estado eléctrico', draft.electricalStatus, true));
      fields.push(evalField(1, 'Dirección y suspensión', 'Estado dirección/suspensión', draft.suspensionStatus, true));
      fields.push(evalField(1, 'Escape y emisiones', 'Modificaciones de escape', draft.exhaustModification, true));
      fields.push(evalField(1, 'Escape y emisiones', 'Estado de escape', draft.exhaustStatus, true));
      fields.push(evalField(1, 'Neumáticos y alineación', 'Sustitución de neumáticos', draft.tiresReplaced, true));
      fields.push(evalField(1, 'Climatización', 'Tipo de climatización', draft.acType, true));
      if (draft.acType && draft.acType !== 'no_dispone' && draft.acType !== 'desconocido') {
        fields.push(evalField(1, 'Climatización', 'Funcionamiento climatización', draft.acWorking, true));
      }
      fields.push(evalField(1, 'Alimentación', 'Estado alimentación', draft.fuelSystemStatus, true));
      fields.push(evalField(1, 'Sistema de arranque', 'Estado sistema de arranque', draft.startingStatus, true));
      fields.push(evalField(1, 'Transmisión y diferencial', 'Estado transmisión/diferencial', draft.drivetrainStatus, true));
    }

    fields.push(evalField(1, 'Modificaciones', '¿Tiene modificaciones?', draft.hasModifications, true));
    if (draft.hasModifications === 'si') {
      fields.push(evalField(1, 'Modificaciones', 'Homologación', draft.modificationHomologation, true));
    }
    fields.push(evalField(1, 'Motor', 'Estado actual del motor', draft.engineCurrentState, true));

    // 4.9 Averías y problemas actuales
    fields.push(evalField(1, 'Averías actuales', '¿Tiene averías conocidas?', draft.hasCurrentFaults, true));
    fields.push(evalField(1, 'Averías actuales', '¿Testigos de avería encendidos?', draft.hasWarningLights, true));

    // 4.10 Accidentes
    fields.push(evalField(1, 'Accidentes', '¿Accidentes o daños anteriores?', draft.hasPastAccidents, true));
    if (draft.hasPastAccidents === 'si') {
      fields.push(evalField(1, 'Accidentes', 'Estado de reparación de daños', draft.accidentRepairState, true));
    }

    // 4.11 Uso anterior
    fields.push(evalField(1, 'Uso anterior', 'Uso anterior del vehículo', draft.previousUse, true));

    // 4.12 Plazas y configuración
    fields.push(evalField(1, 'Plazas y configuración', 'Plazas homologadas', draft.seatsCount, true));
    fields.push(evalField(1, 'Plazas y configuración', 'Número de puertas', draft.doorsCount, true));
    fields.push(evalField(1, 'Plazas y configuración', 'Tipo de carrocería', draft.bodyType, true));

    // --- PASO 2: EXTERIOR Y RUEDAS ---
    fields.push(
      evalField(
        2,
        'Exterior',
        'Fotografía de portada (tres cuartos delantero)',
        draft.exteriorPhotos.three_quarter_front ? 'ok' : '',
        true
      )
    );
    fields.push(evalField(2, 'Ruedas', 'Rueda de repuesto', draft.hasSpareWheel, true));
    const wheelKeys: { key: 'front_left' | 'front_right' | 'rear_left' | 'rear_right'; label: string }[] = [
      { key: 'front_left', label: 'Neumático delantero izq.' },
      { key: 'front_right', label: 'Neumático delantero der.' },
      { key: 'rear_left', label: 'Neumático trasero izq.' },
      { key: 'rear_right', label: 'Neumático trasero der.' },
    ];
    for (const w of wheelKeys) {
      fields.push(
        evalField(2, 'Ruedas', `${w.label} (profundidad/estado)`, draft.wheels[w.key].treadDepth || draft.wheels[w.key].condition, true)
      );
    }

    // --- PASO 3: INTERIOR ---
    const interiorMap: { key: keyof PublishDraft['interiorStates']; label: string }[] = [
      { key: 'seats', label: 'Estado de asientos' },
      { key: 'upholstery', label: 'Estado de tapicería' },
      { key: 'steeringWheel', label: 'Estado de volante' },
      { key: 'dashboard', label: 'Estado de salpicadero' },
      { key: 'doorPanels', label: 'Estado de paneles de puerta' },
      { key: 'floorMats', label: 'Estado de alfombrillas' },
      { key: 'headliner', label: 'Estado de techo interior' },
      { key: 'controls', label: 'Estado de mandos y botones' },
      { key: 'equipment', label: 'Estado de equipamiento' },
    ];
    for (const item of interiorMap) {
      fields.push(evalField(3, 'Interior y habitáculo', item.label, draft.interiorStates[item.key], true));
    }

    // --- PASO 4: MOTOR Y MECÁNICA ---
    fields.push(
      evalField(4, 'Motor y mecánica', 'Fotografía del vano motor', draft.enginePhotos.engine_bay ? 'ok' : '', false)
    );
    if (cat === 'classic') {
      fields.push(evalField(4, 'Clásico', 'Originalidad / restauraciones', draft.classicOriginality, false));
    }

    // --- PASO 5: VÍDEO Y DESCRIPCIÓN ---
    fields.push(evalField(5, 'Descripción', 'Descripción general del vehículo', draft.descriptionGeneral, true));
    fields.push(evalField(5, 'Vídeo', 'Enlace de vídeo YouTube', draft.youtubeUrl, false));
  } else {
    // --- CATEGORÍA PROYECTO (4 PASOS) ---
    // Paso 2: Fotos y vídeo (al menos 1 foto libre)
    fields.push(
      evalField(
        2,
        'Fotografías del proyecto',
        'Al menos 1 fotografía del proyecto',
        draft.projectPhotos.length > 0 ? 'ok' : '',
        true
      )
    );
    fields.push(evalField(2, 'Vídeo del proyecto', 'Enlace de vídeo YouTube', draft.youtubeUrl, false));

    // Paso 3: Estado del proyecto
    const ps = draft.projectState;
    fields.push(evalField(3, 'Estado del proyecto', '¿Está completo?', ps.isComplete, true));
    fields.push(evalField(3, 'Estado del proyecto', '¿Está desmontado?', ps.isDisassembled, true));
    fields.push(evalField(3, 'Estado del proyecto', '¿Está en restauración?', ps.inRestoration, true));
    fields.push(evalField(3, 'Estado del proyecto', '¿Está modificado?', ps.isModified, true));
    fields.push(evalField(3, 'Estado del proyecto', '¿Está averiado?', ps.isBroken, true));
    fields.push(evalField(3, 'Estado del proyecto', '¿Arranca?', ps.starts, true));
    fields.push(evalField(3, 'Estado del proyecto', '¿Se puede mover por sus propios medios?', ps.movesByItself, true));
    fields.push(evalField(3, 'Estado del proyecto', 'Trabajos realizados', ps.completedWorks, false));
    fields.push(evalField(3, 'Estado del proyecto', 'Trabajos pendientes', ps.pendingWorks, false));
    fields.push(evalField(3, 'Estado del proyecto', 'Piezas que faltan', ps.missingParts, false));
    fields.push(evalField(3, 'Estado del proyecto', 'Piezas que se entregan', ps.includedParts, false));

    // Paso 4: Descripción y revisión
    fields.push(evalField(4, 'Descripción del proyecto', 'Descripción general del proyecto', draft.descriptionGeneral, true));
  }

  // Cálculo de indicadores independientes (Reglas Sección 11 y 12)
  const totalApplicable = fields.length;
  const answeredFields = fields.filter((f) => f.isAnswered);
  const unknownFields = fields.filter((f) => f.isUnknown);
  const missingFields = fields.filter((f) => f.required && !f.isAnswered);

  // Avance: mide preguntas aplicables respondidas (incluyendo Desconocido)
  const progressPercent =
    totalApplicable === 0 ? 0 : Math.round((answeredFields.length / totalApplicable) * 100);

  // Completitud: obligatorio respondido=100%, opcional concreto=100%, opcional desconocido=50%, opcional sin responder=0%
  let scoreSum = 0;
  for (const f of fields) {
    if (f.required) {
      if (f.isAnswered) {
        scoreSum += f.isUnknown ? 75 : 100; // Datos concretos aportan más detalle que Desconocido
      }
    } else {
      if (f.isAnswered) {
        scoreSum += f.isUnknown ? 50 : 100;
      }
    }
  }
  const completenessPercent =
    totalApplicable === 0 ? 0 : Math.round(scoreSum / totalApplicable);

  // Nivel de verificación (independiente de la completitud)
  const observedInDocsCount =
    (draft.fichaTecnicaPhotos.length > 0 ? 1 : 0) +
    (draft.permisoCirculacionPhotos.length > 0 ? 1 : 0) +
    (draft.itvSheetPhotos.length > 0 ? 1 : 0) +
    (draft.serviceProofPhotos.length > 0 ? 1 : 0);

  const verifiedByShitbidCount = submission
    ? submission.verifiedChecks.filter((c) => c.checked && c.source === 'comprobado_shitbid').length
    : 0;

  // Base simulada: solo evidencias documentales observadas + comprobaciones de SHITBID suben verificación
  const rawVerification = Math.min(
    100,
    observedInDocsCount * 15 + verifiedByShitbidCount * 20
  );

  const stepMissingCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  for (const mf of missingFields) {
    stepMissingCounts[mf.step] = (stepMissingCounts[mf.step] ?? 0) + 1;
  }

  return {
    totalApplicable,
    answeredCount: answeredFields.length,
    unknownCount: unknownFields.length,
    progressPercent,
    completenessPercent,
    verificationPercent: rawVerification,
    verificationBreakdown: {
      declaredCount: answeredFields.length,
      observedInDocsCount,
      verifiedByShitbidCount,
    },
    missingFields,
    unknownFields,
    stepMissingCounts,
    canSubmit: missingFields.length === 0 && draft.veracityAccepted,
  };
}
