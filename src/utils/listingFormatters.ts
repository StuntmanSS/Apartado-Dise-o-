import { PublishCategory } from '../types';

export function formatCategoryLabel(category: PublishCategory | null): string {
  if (category === 'used') return 'Usado / Seminuevo';
  if (category === 'classic') return 'Clásico';
  if (category === 'project') return 'Proyecto';
  return 'Vehículo en subasta';
}

export function formatFuelLabel(value: string): string {
  const map: Record<string, string> = {
    gasolina: 'Gasolina',
    diesel: 'Diésel',
    hibrido: 'Híbrido',
    phev: 'Híbrido enchufable (PHEV)',
    electrico: 'Eléctrico',
    glp: 'GLP / GNC',
    otro: 'Otro',
    desconocido: 'Desconocido',
  };
  return map[value] ?? (value || 'No indicado');
}

export function formatTransmissionLabel(value: string): string {
  const map: Record<string, string> = {
    manual: 'Manual',
    automatic: 'Automático',
    semi_auto: 'Semiautomático',
    cvt: 'CVT',
    desconocido: 'Desconocido',
  };
  return map[value] ?? (value || 'No indicado');
}

export function formatYesNoUnknown(value: string): string {
  const map: Record<string, string> = {
    si: 'Sí',
    no: 'No',
    desconocido: 'Desconocido',
    parcial: 'Parcial',
  };
  return map[value] ?? (value || 'No indicado');
}

export function formatOriginLabel(origin: string, country?: string): string {
  if (origin === 'nacional') return 'Nacional (España)';
  if (origin === 'importado') {
    return country ? `Importado (${country})` : 'Importado';
  }
  if (origin === 'desconocido') return 'Desconocido';
  return origin || 'No indicado';
}

export function formatTrafficStatus(value: string): string {
  const map: Record<string, string> = {
    alta: 'De alta / en circulación',
    baja_temporal: 'Baja temporal',
    baja_definitiva: 'Baja definitiva',
    desconocida: 'Desconocida',
  };
  return map[value] ?? (value || 'No indicado');
}

export function formatDocumentalStatus(value: string): {
  label: string;
  tone: 'ok' | 'warn' | 'bad' | 'neutral';
} {
  if (value === 'verde') {
    return { label: 'Verde · Documentación en regla', tone: 'ok' };
  }
  if (value === 'naranja') {
    return { label: 'Naranja · Trámite o detalle pendiente', tone: 'warn' };
  }
  if (value === 'rojo') {
    return { label: 'Rojo · Incompleta o incidencia documental', tone: 'bad' };
  }
  return { label: 'No especificado', tone: 'neutral' };
}

export function formatEnvironmentalLabel(value: string): string {
  const map: Record<string, string> = {
    cero: 'Etiqueta 0 Emisiones (Azul)',
    eco: 'Etiqueta ECO (Azul / Verde)',
    c: 'Etiqueta C (Verde)',
    b: 'Etiqueta B (Amarilla)',
    sin_etiqueta: 'Sin etiqueta ambiental',
    desconocido: 'Desconocido',
  };
  return map[value] ?? (value || 'No aplica');
}

export function formatItvStatus(value: string, expiryDate?: string): {
  label: string;
  tone: 'ok' | 'warn' | 'bad' | 'neutral';
} {
  if (value === 'en_vigor') {
    const dateLabel = expiryDate ? ` (hasta ${formatYearMonth(expiryDate)})` : '';
    return { label: `En vigor${dateLabel}`, tone: 'ok' };
  }
  if (value === 'caducada') {
    return { label: 'Caducada', tone: 'warn' };
  }
  if (value === 'desfavorable') {
    return { label: 'Desfavorable', tone: 'bad' };
  }
  if (value === 'sin_itv') {
    return { label: 'Sin ITV', tone: 'warn' };
  }
  if (value === 'exento') {
    return { label: 'Exento / histórico', tone: 'neutral' };
  }
  if (value === 'desconocido') {
    return { label: 'Desconocido', tone: 'neutral' };
  }
  return { label: value || 'No indicado', tone: 'neutral' };
}

export function formatYearMonth(raw: string): string {
  if (!raw) return '';
  const parts = raw.split('-');
  if (parts.length >= 2) {
    const [year, month] = parts;
    const months = [
      'enero',
      'febrero',
      'marzo',
      'abril',
      'mayo',
      'junio',
      'julio',
      'agosto',
      'septiembre',
      'octubre',
      'noviembre',
      'diciembre',
    ];
    const mIdx = Number(month) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      return `${months[mIdx]} ${year}`;
    }
  }
  return raw;
}

export function formatInteriorState(value: string): {
  label: string;
  tone: 'ok' | 'warn' | 'bad' | 'neutral';
} {
  const map: Record<string, { label: string; tone: 'ok' | 'warn' | 'bad' | 'neutral' }> = {
    muy_bueno: { label: 'Muy buen estado', tone: 'ok' },
    bueno: { label: 'Buen estado', tone: 'ok' },
    desgaste_normal: { label: 'Desgaste normal', tone: 'neutral' },
    desgaste_importante: { label: 'Desgaste importante', tone: 'warn' },
    danado: { label: 'Dañado', tone: 'bad' },
    no_funciona: { label: 'No funciona', tone: 'bad' },
    desconocido: { label: 'Desconocido', tone: 'neutral' },
  };
  return map[value] ?? { label: value || 'No indicado', tone: 'neutral' };
}

export function formatMileageNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return raw || 'No indicado';
  return `${Number(digits).toLocaleString('es-ES')} km`;
}

export function formatMileageType(value: string): string {
  const map: Record<string, string> = {
    reales_verificables: 'Reales y acreditables',
    marcados_cuadro: 'Marcados en cuadro (orientativos)',
    motor_sustituido: 'Motor sustituido / reconstruido',
    desconocido: 'Desconocido',
  };
  return map[value] ?? value;
}

export function formatPreviousUse(value: string): string {
  const map: Record<string, string> = {
    particular: 'Uso particular',
    empresa_flota: 'Empresa / flota',
    alquiler: 'Alquiler',
    taxi_vtc: 'Taxi / VTC',
    autoescuela: 'Autoescuela',
    circuito_competicion: 'Circuito / competición',
    desconocido: 'Desconocido',
  };
  return map[value] ?? (value || 'No indicado');
}

export function formatIsoDateEs(iso: string | null): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}
