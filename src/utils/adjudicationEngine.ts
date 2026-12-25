import {
  AccountingFolderItem,
  AccountingFolderSummary,
  AdjudicationCase,
  AdjudicationCaseStatus,
  AdminReceiptNotification,
  AuctionClosureInput,
  AuditLogEntry,
  BankReceiptUpload,
  BankReconciliationEntry,
  InvoiceRecord,
  ParticipantPaymentRecord,
  ParticipantRole,
  ReceiptUploadToken,
  RefundRecord,
  RefundStatus,
  SimulatedEmail,
} from '../types/adjudication';

export const SHITBID_DEMO_BANK = {
  beneficiary: 'SHITBID AUTOSUBASTAS S.L. (Cuenta Demo)',
  bankName: 'Banco Demo Ibérico S.A.',
  iban: 'ES91 0049 1500 0512 3456 7892',
  bic: 'BSCHESMMXXX (DEMO)',
  adminEmail: 'adjudicaciones@shitbid-demo.es',
};

export const VAT_RATE = 0.21;

/** Tamaño máximo configurable del PDF de justificante (por defecto 5 MB) */
export const DEFAULT_MAX_RECEIPT_PDF_BYTES = 5 * 1024 * 1024;
export const MIN_RECEIPT_PDF_BYTES = 64;

function roundEuro(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function formatEur(amount: number): string {
  const rounded = roundEuro(amount);
  const hasCents = Math.round(rounded * 100) % 100 !== 0;
  return `${rounded.toLocaleString('es-ES', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  })} €`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDateTimeEs(iso: string): string {
  try {
    return new Date(iso).toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function formatDateOnlyEs(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

function addDaysIso(baseIso: string, days: number): string {
  const d = new Date(baseIso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

function fnv1aHex(seed: string, salt = 0): string {
  let h1 = (2166136261 ^ salt) >>> 0;
  let h2 = (0x811c9dc5 ^ (salt * 31)) >>> 0;
  for (let i = 0; i < seed.length; i += 1) {
    const c = seed.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 16777619) >>> 0;
    h2 ^= c + i;
    h2 = Math.imul(h2, 16777619) >>> 0;
  }
  return (
    h1.toString(16).toUpperCase().padStart(8, '0') +
    h2.toString(16).toUpperCase().padStart(8, '0')
  );
}

function bytesFingerprintHex(bytes: Uint8Array): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < bytes.length; i += 1) {
    h1 ^= bytes[i];
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= bytes[i] + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return (
    h1.toString(16).padStart(8, '0') +
    h2.toString(16).padStart(8, '0') +
    bytes.length.toString(16).padStart(6, '0')
  ).toUpperCase();
}

function randomOpaqueHex(byteLen = 12): string {
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    const buf = new Uint8Array(byteLen);
    globalThis.crypto.getRandomValues(buf);
    return Array.from(buf)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `${fnv1aHex(`${Date.now()}-${Math.random()}`, 7)}${fnv1aHex(
    `${Math.random()}`,
    13
  )}`.toLowerCase();
}

function computeTokenSignature(params: {
  token: string;
  paymentId: string;
  caseId: string;
  auctionId: string;
  role: ParticipantRole;
  participantEmail: string;
  expiresAt: string;
}): string {
  return fnv1aHex(
    [
      params.token,
      params.paymentId,
      params.caseId,
      params.auctionId,
      params.role,
      params.participantEmail.toLowerCase(),
      params.expiresAt,
      'SHITBID_RECEIPT_BINDING_V1',
    ].join('|'),
    42
  );
}

/**
 * 2. IDENTIFICACIÓN AUTOMÁTICA — Genera un token seguro, temporal y no predecible
 * vinculado inequívocamente a expediente, subasta, participante, rol y pago.
 */
export function createSecureReceiptUploadToken(params: {
  paymentId: string;
  caseId: string;
  auctionId: string;
  role: ParticipantRole;
  participantName: string;
  participantEmail: string;
  bankConcept: string;
  expectedAmount: number;
  nowIso?: string;
  validDays?: number;
}): ReceiptUploadToken {
  const issuedAt = params.nowIso ?? new Date().toISOString();
  const expiresAt = addDaysIso(issuedAt, params.validDays ?? 5);
  const token = `sbdoc_${randomOpaqueHex(12)}`;
  const signature = computeTokenSignature({
    token,
    paymentId: params.paymentId,
    caseId: params.caseId,
    auctionId: params.auctionId,
    role: params.role,
    participantEmail: params.participantEmail,
    expiresAt,
  });

  return {
    token,
    paymentId: params.paymentId,
    caseId: params.caseId,
    auctionId: params.auctionId,
    role: params.role,
    participantName: params.participantName,
    participantEmail: params.participantEmail,
    bankConcept: params.bankConcept,
    expectedAmount: roundEuro(params.expectedAmount),
    issuedAt,
    expiresAt,
    signature,
    secureUrlPath: `https://shitbid.es/justificantes/${token}`,
  };
}

export type TokenValidationResult =
  | {
      valid: true;
      role: ParticipantRole;
      participant: ParticipantPaymentRecord;
      tokenData: ReceiptUploadToken;
    }
  | {
      valid: false;
      code: 'TOKEN_INVALID' | 'TOKEN_EXPIRED' | 'TOKEN_TAMPERED';
      reason: string;
    };

/**
 * Valida un enlace/token seguro de subida de justificante e impide cualquier manipulación
 * de expediente, rol o identificador de pago por parte del usuario.
 */
export function validateReceiptUploadToken(
  dossier: AdjudicationCase,
  tokenString: string,
  options?: {
    nowIso?: string;
    attemptedCaseId?: string;
    attemptedRole?: ParticipantRole;
    attemptedPaymentId?: string;
  }
): TokenValidationResult {
  const clean = tokenString.trim();
  if (!clean) {
    return {
      valid: false,
      code: 'TOKEN_INVALID',
      reason: 'Enlace de carga inválido o incompleto.',
    };
  }

  const matchedParticipant =
    dossier.buyer.uploadToken.token === clean
      ? dossier.buyer
      : dossier.seller.uploadToken.token === clean
        ? dossier.seller
        : null;

  if (!matchedParticipant) {
    return {
      valid: false,
      code: 'TOKEN_INVALID',
      reason:
        'Enlace no reconocido o manipulado: no coincide con ningún pago autorizado de este expediente.',
    };
  }

  const td = matchedParticipant.uploadToken;
  const expectedSig = computeTokenSignature({
    token: td.token,
    paymentId: td.paymentId,
    caseId: td.caseId,
    auctionId: td.auctionId,
    role: td.role,
    participantEmail: td.participantEmail,
    expiresAt: td.expiresAt,
  });

  if (td.signature !== expectedSig) {
    return {
      valid: false,
      code: 'TOKEN_TAMPERED',
      reason:
        'Firma de integridad del enlace inválida: se ha bloqueado la recepción por seguridad.',
    };
  }

  if (
    (options?.attemptedCaseId && options.attemptedCaseId !== td.caseId) ||
    (options?.attemptedRole && options.attemptedRole !== td.role) ||
    (options?.attemptedPaymentId && options.attemptedPaymentId !== td.paymentId)
  ) {
    return {
      valid: false,
      code: 'TOKEN_TAMPERED',
      reason:
        'Intento bloqueado: el enlace está vinculado de forma inmutable a su expediente, rol y pago original y no puede redirigirse a otro.',
    };
  }

  const nowMs = Date.parse(options?.nowIso ?? new Date().toISOString());
  const expMs = Date.parse(td.expiresAt);
  if (Number.isFinite(nowMs) && Number.isFinite(expMs) && nowMs > expMs) {
    return {
      valid: false,
      code: 'TOKEN_EXPIRED',
      reason:
        'Este enlace temporal ha caducado. Solicita a administración un nuevo correo de requerimiento.',
    };
  }

  return {
    valid: true,
    role: matchedParticipant.role,
    participant: matchedParticipant,
    tokenData: td,
  };
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

/**
 * Genera un archivo PDF binario válido (%PDF-1.4 ... %%EOF) de demostración para la simulación
 * (permite pasar las validaciones reales de cabecera, integridad, seguridad y descarga real).
 */
export function buildDemoReceiptPdfBytes(params: {
  caseId: string;
  participantName: string;
  role: ParticipantRole;
  bankConcept: string;
  amount: number;
  bankReference: string;
  variantLabel?: string;
}): Uint8Array {
  const safeAscii = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[()\\]/g, ' ');

  const lines = [
    'JUSTIFICANTE BANCARIO DE TRANSFERENCIA (DEMO SHITBID)',
    `Expediente: ${params.caseId}`,
    `Ordenante (${params.role === 'buyer' ? 'COMPRADOR' : 'VENDEDOR'}): ${params.participantName}`,
    `Beneficiario: ${SHITBID_DEMO_BANK.beneficiary}`,
    `IBAN destino: ${SHITBID_DEMO_BANK.iban}`,
    `Importe transferido: ${formatEur(params.amount)}`,
    `Concepto bancario: ${params.bankConcept}`,
    `Referencia bancaria: ${params.bankReference}`,
    params.variantLabel ? `Version: ${params.variantLabel}` : 'Documento de prueba generado localmente',
  ].map(safeAscii);

  const streamContent = [
    'BT',
    '/F1 12 Tf',
    '50 760 Td',
    '18 TL',
    ...lines.map((line, i) => (i === 0 ? `(${line}) Tj` : `T* (${line}) Tj`)),
    'ET',
  ].join('\n');

  const obj1 = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
  const obj2 = '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n';
  const obj3 =
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n';
  const obj4 =
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n';
  const obj5 = `5 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`;

  const header = '%PDF-1.4\n';
  const offsets: number[] = [];
  let body = header;
  for (const obj of [obj1, obj2, obj3, obj4, obj5]) {
    offsets.push(body.length);
    body += obj;
  }
  const xrefPos = body.length;
  const xref =
    `xref\n0 6\n0000000000 65535 f \n` +
    offsets.map((off) => `${String(off).padStart(10, '0')} 00000 n \n`).join('');
  const trailer = `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  const fullPdf = body + xref + trailer;

  const bytes = new Uint8Array(fullPdf.length);
  for (let i = 0; i < fullPdf.length; i += 1) {
    bytes[i] = fullPdf.charCodeAt(i) & 0xff;
  }
  return bytes;
}

export interface PdfReceiptValidationResult {
  valid: boolean;
  code?:
    | 'INVALID_FORMAT'
    | 'FILE_TOO_LARGE'
    | 'CORRUPT_PDF'
    | 'UNSAFE_PDF_CONTENT'
    | 'DUPLICATE_RECEIPT';
  error?: string;
  contentHash?: string;
  checks: {
    realPdfHeader: boolean;
    withinSizeLimit: boolean;
    integrityOk: boolean;
    securityScanClean: boolean;
    duplicateCheckPassed: boolean;
  };
}

/**
 * 3. RECEPCIÓN DEL DOCUMENTO — Valida formato real (%PDF-), tamaño máximo configurable,
 * integridad estructural (%%EOF / obj), seguridad (sin JS/Launch/OpenAction/EmbeddedFile) y duplicados.
 */
export function validatePdfReceiptBytes(params: {
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
  existingHashes: string[];
  maxBytes?: number;
}): PdfReceiptValidationResult {
  const maxBytes = params.maxBytes ?? DEFAULT_MAX_RECEIPT_PDF_BYTES;
  const lowerName = params.fileName.trim().toLowerCase();
  const hasPdfExt = lowerName.endsWith('.pdf');
  const mimeOk =
    !params.mimeType ||
    params.mimeType === 'application/pdf' ||
    params.mimeType === 'application/x-pdf';

  const headerAscii =
    params.bytes.length >= 8
      ? String.fromCharCode(...params.bytes.subarray(0, 8))
      : '';
  const realPdfHeader = hasPdfExt && mimeOk && headerAscii.startsWith('%PDF-');

  const withinSizeLimit =
    params.bytes.length >= MIN_RECEIPT_PDF_BYTES &&
    params.bytes.length <= maxBytes;

  // Inspección segura de contenido textual ASCII del PDF (hasta 512 KB de muestra para trailer/riesgos)
  const decodeSlice = (slice: Uint8Array) => {
    let out = '';
    for (let i = 0; i < slice.length; i += 1) {
      out += String.fromCharCode(slice[i]);
    }
    return out;
  };
  const headText = decodeSlice(
    params.bytes.subarray(0, Math.min(params.bytes.length, 262144))
  );
  const tailText = decodeSlice(
    params.bytes.subarray(Math.max(0, params.bytes.length - 4096))
  );
  const integrityOk =
    realPdfHeader &&
    tailText.includes('%%EOF') &&
    headText.includes('obj') &&
    headText.includes('endobj');

  const dangerousPattern =
    /\/(JavaScript|JS|Launch|OpenAction|AA|RichMedia|EmbeddedFile)\b/i;
  const securityScanClean = !dangerousPattern.test(headText);

  const contentHash = bytesFingerprintHex(params.bytes);
  const duplicateCheckPassed = !params.existingHashes.includes(contentHash);

  const checks = {
    realPdfHeader,
    withinSizeLimit,
    integrityOk,
    securityScanClean,
    duplicateCheckPassed,
  };

  if (!realPdfHeader) {
    return {
      valid: false,
      code: 'INVALID_FORMAT',
      error:
        'Formato no válido: solo se admiten archivos PDF auténticos (cabecera %PDF verificada).',
      checks,
    };
  }
  if (!withinSizeLimit) {
    return {
      valid: false,
      code: 'FILE_TOO_LARGE',
      error:
        params.bytes.length > maxBytes
          ? `El archivo supera el tamaño máximo permitido (${formatFileSize(maxBytes)}).`
          : 'El archivo PDF está vacío o incompleto.',
      checks,
    };
  }
  if (!integrityOk) {
    return {
      valid: false,
      code: 'CORRUPT_PDF',
      error:
        'Error de integridad: el documento PDF parece dañado o truncado (falta estructura interna o marca %%EOF).',
      checks,
    };
  }
  if (!securityScanClean) {
    return {
      valid: false,
      code: 'UNSAFE_PDF_CONTENT',
      error:
        'Archivo rechazado por seguridad: el PDF contiene acciones activas, scripts o adjuntos incrustados no permitidos.',
      checks,
    };
  }
  if (!duplicateCheckPassed) {
    return {
      valid: false,
      code: 'DUPLICATE_RECEIPT',
      error:
        'Documento duplicado: este mismo PDF ya fue recibido anteriormente en el expediente.',
      contentHash,
      checks,
    };
  }

  return {
    valid: true,
    contentHash,
    checks,
  };
}

/**
 * 4. ACTUALIZACIÓN DEL EXPEDIENTE AL RECIBIR PDF
 * - Registra versión inmutable (nunca sobrescribe PDFs anteriores).
 * - Cambia receiptStatus a 'received' (NARANJA).
 * - Mantiene paymentStatus en 'pending' (NUNCA pasa a VERDE automáticamente).
 * - Crea notificación para administración y deja traza en auditoría.
 */
export function receiveParticipantPdfReceipt(params: {
  dossier: AdjudicationCase;
  token: string;
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
  maxBytes?: number;
  nowIso?: string;
  attemptedCaseId?: string;
  attemptedRole?: ParticipantRole;
  attemptedPaymentId?: string;
}):
  | { ok: true; dossier: AdjudicationCase; upload: BankReceiptUpload }
  | { ok: false; code: string; error: string } {
  const nowIso = params.nowIso ?? new Date().toISOString();

  const tokenCheck = validateReceiptUploadToken(params.dossier, params.token, {
    nowIso,
    attemptedCaseId: params.attemptedCaseId,
    attemptedRole: params.attemptedRole,
    attemptedPaymentId: params.attemptedPaymentId,
  });

  if (!tokenCheck.valid) {
    return {
      ok: false,
      code: tokenCheck.code,
      error: tokenCheck.reason,
    };
  }

  const target = tokenCheck.participant;
  const allExistingHashes = [
    ...params.dossier.buyer.receiptUploads.map((r) => r.contentHash),
    ...params.dossier.seller.receiptUploads.map((r) => r.contentHash),
  ];

  const pdfCheck = validatePdfReceiptBytes({
    fileName: params.fileName,
    mimeType: params.mimeType,
    bytes: params.bytes,
    existingHashes: allExistingHashes,
    maxBytes: params.maxBytes,
  });

  if (!pdfCheck.valid || !pdfCheck.contentHash) {
    return {
      ok: false,
      code: pdfCheck.code ?? 'INVALID_PDF',
      error: pdfCheck.error ?? 'No se pudo validar el archivo PDF.',
    };
  }

  const nextVersion = target.receiptUploads.length + 1;
  const cleanFileName = params.fileName.replace(/[^\w.\-() ]+/g, '_');
  const receiptId = `REC-PDF-${params.dossier.id}-${target.role === 'buyer' ? 'C' : 'V'}-V${nextVersion}`;
  const privateStoragePath = `private/adjudications/${params.dossier.id}/${target.role}/${target.paymentId}/v${nextVersion}_${cleanFileName}`;
  const pdfDataUrl = `data:application/pdf;base64,${bytesToBase64(params.bytes)}`;

  const upload: BankReceiptUpload = {
    id: receiptId,
    version: nextVersion,
    isLatest: true,
    paymentId: target.paymentId,
    caseId: params.dossier.id,
    role: target.role,
    uploadedByName: target.fullName,
    uploadedByEmail: target.email,
    fileName: cleanFileName,
    mimeType: 'application/pdf',
    sizeBytes: params.bytes.length,
    contentHash: pdfCheck.contentHash,
    receivedAt: nowIso,
    privateStoragePath,
    pdfDataUrl,
    validationSummary: pdfCheck.checks,
  };

  // Preservar versiones anteriores intactas sin sobrescribirlas
  const preservedUploads: BankReceiptUpload[] = [
    upload,
    ...target.receiptUploads.map((prev) => ({ ...prev, isLatest: false })),
  ];

  const updatedParticipant: ParticipantPaymentRecord = {
    ...target,
    receiptStatus: 'received',
    // IMPORTANTE: el estado bancario NUNCA cambia automáticamente al recibir un justificante
    paymentStatus: target.paymentStatus,
    receiptUploads: preservedUploads,
  };

  const roleLabel = target.role === 'buyer' ? 'comprador' : 'vendedor';
  const isReplacement = nextVersion > 1;

  const notification: AdminReceiptNotification = {
    id: `NOTIF-${receiptId}-${Date.now().toString(36).toUpperCase()}`,
    caseId: params.dossier.id,
    role: target.role,
    senderName: target.fullName,
    fileName: cleanFileName,
    receiptId,
    version: nextVersion,
    receivedAt: nowIso,
    read: false,
  };

  const updated: AdjudicationCase = {
    ...params.dossier,
    buyer: target.role === 'buyer' ? updatedParticipant : params.dossier.buyer,
    seller:
      target.role === 'seller' ? updatedParticipant : params.dossier.seller,
    adminNotifications: [notification, ...params.dossier.adminNotifications],
    auditLog: appendAudit(params.dossier.auditLog, {
      timestamp: nowIso,
      actor: `${target.fullName} (${roleLabel} · enlace seguro)`,
      category: 'recepcion_justificante',
      title: isReplacement
        ? `Nuevo justificante PDF v${nextVersion} recibido (${roleLabel}) — anteriores preservados`
        : `Justificante PDF recibido automáticamente (${roleLabel})`,
      detail: `Archivo: ${cleanFileName} (${formatFileSize(params.bytes.length)}) · Hash ${pdfCheck.contentHash} · Ruta privada: ${privateStoragePath}. Estado documental: JUSTIFICANTE RECIBIDO · Estado bancario: ${
        updatedParticipant.paymentStatus === 'confirmed'
          ? 'CONFIRMADO'
          : 'PENDIENTE DE CONFIRMACIÓN (NARANJA)'
      }.`,
    }),
  };

  return { ok: true, dossier: updated, upload };
}

export function markNotificationRead(
  dossier: AdjudicationCase,
  notificationId: string
): AdjudicationCase {
  return {
    ...dossier,
    adminNotifications: dossier.adminNotifications.map((n) =>
      n.id === notificationId ? { ...n, read: true } : n
    ),
  };
}

/**
 * Devuelve el estado visual del semáforo de 3 estados (ROJO / NARANJA / VERDE).
 * El VERDE nunca puede activarse únicamente por recibir un justificante.
 */
export function getParticipantVisualSignal(
  participant: ParticipantPaymentRecord
): {
  color: 'red' | 'orange' | 'green';
  shortLabel: string;
  paymentLabel: string;
  receiptLabel: string;
} {
  if (participant.paymentStatus === 'confirmed') {
    return {
      color: 'green',
      shortLabel: 'CONFIRMADO',
      paymentLabel: 'Ingreso bancario comprobado y confirmado',
      receiptLabel:
        participant.receiptUploads.length > 0
          ? 'Justificante PDF recibido y archivado'
          : 'Justificante registrado por administración',
    };
  }
  if (participant.receiptStatus === 'received') {
    return {
      color: 'orange',
      shortLabel: 'JUSTIFICANTE RECIBIDO',
      paymentLabel: 'Pendiente de confirmación bancaria',
      receiptLabel: 'Justificante recibido · Pendiente de comprobación',
    };
  }
  return {
    color: 'red',
    shortLabel: 'PENDIENTE',
    paymentLabel: 'Pago no confirmado',
    receiptLabel: 'Sin justificante recibido',
  };
}

/**
 * Genera conceptos bancarios únicos sin incluir DNI completo ni datos sensibles.
 * Ejemplo: SB00125-C-7F82A1 / SB00125-V-9D31B4
 */
export function generateBankConcept(
  caseId: string,
  role: ParticipantRole
): string {
  const numericTail = caseId.replace(/\D/g, '').slice(-5).padStart(5, '0');
  const roleLetter = role === 'buyer' ? 'C' : 'V';
  const token = fnv1aHex(`${caseId}:${role}:shitbid-concept`, 1).slice(0, 6);
  return `SB${numericTail}-${roleLetter}-${token}`;
}

function computeCaseStatus(dossier: AdjudicationCase): AdjudicationCaseStatus {
  if (dossier.economicClosedAt) {
    return 'expediente_cerrado';
  }
  if (
    dossier.contactRelease &&
    dossier.contactRelease.overallResult === 'completed'
  ) {
    return 'contactos_liberados_plazo_30d';
  }
  const buyerPaid = dossier.buyer.paymentStatus === 'confirmed';
  const sellerPaid = dossier.seller.paymentStatus === 'confirmed';
  if (buyerPaid && sellerPaid) return 'listo_liberacion';
  if (buyerPaid || sellerPaid) return 'pago_parcial';
  return 'pendiente_pagos';
}

function appendAudit(
  existing: AuditLogEntry[],
  entry: Omit<AuditLogEntry, 'id'>
): AuditLogEntry[] {
  const next: AuditLogEntry = {
    ...entry,
    id: `AUD-${existing.length + 1}-${Date.now().toString(36).toUpperCase()}`,
  };
  return [next, ...existing];
}

/**
 * 2. CREACIÓN AUTOMÁTICA DEL EXPEDIENTE
 * Solo se crea cuando la subasta ha finalizado con una adjudicación válida.
 */
export function createAdjudicationCaseFromAuction(
  input: AuctionClosureInput,
  nowIso: string = new Date().toISOString()
):
  | { created: true; dossier: AdjudicationCase }
  | { created: false; reason: string } {
  if (input.state === 'still_open') {
    return {
      created: false,
      reason:
        'No se puede crear expediente: la subasta sigue abierta y todavía no ha finalizado.',
    };
  }
  if (input.state === 'cancelled') {
    return {
      created: false,
      reason:
        'No se puede crear expediente: la subasta fue cancelada antes de adjudicarse.',
    };
  }
  if (input.state === 'reserve_not_met') {
    return {
      created: false,
      reason:
        'No se puede crear expediente: la subasta terminó sin adjudicación (reserva privada no alcanzada).',
    };
  }
  if (input.state === 'no_winner' || !input.buyer) {
    return {
      created: false,
      reason:
        'No se puede crear expediente: la subasta finalizó sin adjudicatario válido.',
    };
  }
  if (!Number.isFinite(input.finalPrice) || input.finalPrice <= 0) {
    return {
      created: false,
      reason:
        'No se puede crear expediente: el precio final de adjudicación no es válido.',
    };
  }

  const caseId =
    input.caseId?.trim() ||
    `SB-${new Date(nowIso).getUTCFullYear()}-${String(
      Math.floor(10000 + Math.random() * 89999)
    )}`;

  const buyerConcept =
    input.buyer.bankConcept?.trim() || generateBankConcept(caseId, 'buyer');
  const sellerConcept =
    input.seller.bankConcept?.trim() || generateBankConcept(caseId, 'seller');

  const buyerPaymentId = `PAY-${caseId}-C`;
  const sellerPaymentId = `PAY-${caseId}-V`;

  const buyerUploadToken = createSecureReceiptUploadToken({
    paymentId: buyerPaymentId,
    caseId,
    auctionId: input.auctionId,
    role: 'buyer',
    participantName: input.buyer.fullName,
    participantEmail: input.buyer.email,
    bankConcept: buyerConcept,
    expectedAmount: input.buyer.commissionAmount,
    nowIso,
  });

  const sellerUploadToken = createSecureReceiptUploadToken({
    paymentId: sellerPaymentId,
    caseId,
    auctionId: input.auctionId,
    role: 'seller',
    participantName: input.seller.fullName,
    participantEmail: input.seller.email,
    bankConcept: sellerConcept,
    expectedAmount: input.seller.commissionAmount,
    nowIso,
  });

  const paymentDeadlineAt = addDaysIso(input.awardedAt, 3);

  const dossier: AdjudicationCase = {
    id: caseId,
    auctionId: input.auctionId,
    createdAt: nowIso,
    awardedAt: input.awardedAt,
    finalPrice: roundEuro(input.finalPrice),
    vehicle: input.vehicle,
    status: 'pendiente_pagos',
    buyer: {
      paymentId: buyerPaymentId,
      role: 'buyer',
      fullName: input.buyer.fullName,
      email: input.buyer.email,
      phone: input.buyer.phone,
      commissionAmount: roundEuro(input.buyer.commissionAmount),
      bankConcept: buyerConcept,
      paymentStatus: 'pending',
      receiptStatus: 'not_received',
      uploadToken: buyerUploadToken,
      receiptUploads: [],
      paymentConfirmation: null,
      invoice: null,
    },
    seller: {
      paymentId: sellerPaymentId,
      role: 'seller',
      fullName: input.seller.fullName,
      email: input.seller.email,
      phone: input.seller.phone,
      commissionAmount: roundEuro(input.seller.commissionAmount),
      bankConcept: sellerConcept,
      paymentStatus: 'pending',
      receiptStatus: 'not_received',
      uploadToken: sellerUploadToken,
      receiptUploads: [],
      paymentConfirmation: null,
      invoice: null,
    },
    paymentDeadlineAt,
    paymentRequestsSentAt: null,
    paymentRequestEmails: [],
    invoiceEmails: [],
    contactRelease: null,
    refunds: [],
    postReleaseProcedure: null,
    economicClosedAt: null,
    adminNotifications: [],
    auditLog: [
      {
        id: `AUD-1-${caseId}`,
        timestamp: nowIso,
        actor: 'Sistema SHITBID (automático)',
        category: 'creacion',
        title: `Expediente ${caseId} creado automáticamente`,
        detail: `Adjudicación válida de ${input.vehicle.title} (${input.vehicle.plate}) por ${formatEur(input.finalPrice)}. Comprador: ${input.buyer.fullName} · Vendedor: ${input.seller.fullName}. Generados enlaces seguros individuales de carga de justificantes PDF y ambos pagos iniciados en ROJO.`,
      },
    ],
  };

  return { created: true, dossier };
}

/**
 * 1 & 4. FASE 1 — SOLICITUD DE PAGO CON APARTADO «¿YA HAS REALIZADO LA TRANSFERENCIA?»
 * Y ENLACE SEGURO «ADJUNTAR JUSTIFICANTE BANCARIO»
 */
export function sendPaymentRequestEmails(
  dossier: AdjudicationCase,
  adminName: string,
  nowIso: string = new Date().toISOString()
): AdjudicationCase {
  const buildRequestEmail = (role: ParticipantRole): SimulatedEmail => {
    const participant = role === 'buyer' ? dossier.buyer : dossier.seller;
    const roleLabel = role === 'buyer' ? 'Comprador adjudicatario' : 'Vendedor';

    return {
      id: `MAIL-REQ-${dossier.id}-${role.toUpperCase()}-${Date.now().toString(36)}`,
      type: 'payment_request',
      recipientRole: role,
      recipientName: participant.fullName,
      recipientEmail: participant.email,
      fromAddress: SHITBID_DEMO_BANK.adminEmail,
      subject: `[${dossier.id}] Requerimiento de pago de comisión — ${dossier.vehicle.title}`,
      sentAt: nowIso,
      status: 'sent',
      retryCount: 0,
      highlights: [
        { label: 'Destinatario', value: `${participant.fullName} (${roleLabel})` },
        { label: 'Expediente', value: dossier.id },
        {
          label: 'Vehículo adjudicado',
          value: `${dossier.vehicle.title} · Matrícula ${dossier.vehicle.plate}`,
        },
        {
          label: 'Comisión a ingresar',
          value: formatEur(participant.commissionAmount),
        },
        { label: 'IBAN SHITBID (demo)', value: SHITBID_DEMO_BANK.iban },
        { label: 'Titular cuenta', value: SHITBID_DEMO_BANK.beneficiary },
        {
          label: 'Fecha límite de pago',
          value: formatDateTimeEs(dossier.paymentDeadlineAt),
        },
        {
          label: 'Concepto obligatorio',
          value: participant.bankConcept,
        },
      ],
      paragraphs: [
        `Hola ${participant.fullName},`,
        `La subasta ${dossier.auctionId} correspondiente al vehículo ${dossier.vehicle.title} (matrícula ${dossier.vehicle.plate}) ha finalizado con adjudicación válida por importe de ${formatEur(dossier.finalPrice)}.`,
        `Para desbloquear el intercambio seguro de datos de contacto y la ficha completa del vehículo adjudicado, realiza una transferencia bancaria de ${formatEur(participant.commissionAmount)} antes del ${formatDateTimeEs(dossier.paymentDeadlineAt)}.`,
        `IMPORTANTE: indica exactamente el concepto «${participant.bankConcept}» para que administración pueda conciliar tu ingreso sin retrasos. No incluyas tu DNI completo en el concepto.`,
        `Una vez confirmados ambos ingresos bancarios (comprador y vendedor), emitiremos tu factura individual y enviaremos los datos de contacto junto con la ficha PDF del vehículo.`,
      ],
      attachments: [],
      receiptUploadCta: {
        sectionTitle: '¿YA HAS REALIZADO LA TRANSFERENCIA?',
        helperText:
          'Envía tu justificante bancario en PDF a través de nuestra página privada segura de SHITBID. El enlace es personal, temporal y está vinculado automáticamente a tu pago.',
        buttonLabel: 'ADJUNTAR JUSTIFICANTE BANCARIO',
        token: participant.uploadToken.token,
        secureUrlDisplay: participant.uploadToken.secureUrlPath,
        expiresAt: participant.uploadToken.expiresAt,
      },
    };
  };

  const buyerEmail = buildRequestEmail('buyer');
  const sellerEmail = buildRequestEmail('seller');

  return {
    ...dossier,
    paymentRequestsSentAt: nowIso,
    paymentRequestEmails: [buyerEmail, sellerEmail],
    auditLog: appendAudit(dossier.auditLog, {
      timestamp: nowIso,
      actor: adminName,
      category: 'requerimiento_pago',
      title: 'Correos de requerimiento de pago enviados con enlace seguro PDF (2/2)',
      detail: `Enviados correos independientes al comprador (${dossier.buyer.email}, concepto ${dossier.buyer.bankConcept}, enlace ${dossier.buyer.uploadToken.token}) y al vendedor (${dossier.seller.email}, concepto ${dossier.seller.bankConcept}, enlace ${dossier.seller.uploadToken.token}).`,
    }),
  };
}

export interface ConfirmPaymentInput {
  amountReceived: number;
  receivedDate: string;
  bankReference: string;
  receiptFileName: string;
  receiptNotes: string;
  verifiedBy: string;
  bankDeclarationAccepted: boolean;
}

/**
 * 5. FASE 2 — CONFIRMACIÓN INDIVIDUAL DE PAGOS + 7. FASE 4 — EMISIÓN DE FACTURA INDIVIDUAL
 * Nunca confirma automáticamente a la otra parte y exige declaración explícita de comprobación bancaria.
 */
export function confirmParticipantPayment(
  dossier: AdjudicationCase,
  role: ParticipantRole,
  input: ConfirmPaymentInput,
  nowIso: string = new Date().toISOString()
):
  | { ok: true; dossier: AdjudicationCase }
  | { ok: false; error: string } {
  if (!input.bankDeclarationAccepted) {
    return {
      ok: false,
      error:
        'Debes marcar la declaración de comprobación bancaria: una simple pulsación o recibir un PDF no constituye prueba de ingreso.',
    };
  }
  if (!Number.isFinite(input.amountReceived) || input.amountReceived <= 0) {
    return {
      ok: false,
      error: 'Introduce un importe recibido válido mayor que 0 €.',
    };
  }
  if (!input.receivedDate.trim()) {
    return {
      ok: false,
      error: 'Indica la fecha de recepción de la transferencia bancaria.',
    };
  }
  if (!input.bankReference.trim()) {
    return {
      ok: false,
      error: 'Introduce la referencia bancaria de la transferencia recibida.',
    };
  }
  if (!input.receiptFileName.trim()) {
    return {
      ok: false,
      error: 'Adjunta o registra el nombre del justificante bancario de transferencia.',
    };
  }
  if (!input.verifiedBy.trim()) {
    return {
      ok: false,
      error: 'Indica el nombre del administrador que ha verificado el ingreso.',
    };
  }

  const target = role === 'buyer' ? dossier.buyer : dossier.seller;
  if (target.paymentStatus === 'confirmed') {
    return {
      ok: false,
      error: `El pago del ${role === 'buyer' ? 'comprador' : 'vendedor'} ya estaba confirmado.`,
    };
  }

  const amountTotal = roundEuro(input.amountReceived);
  const taxBase = roundEuro(amountTotal / (1 + VAT_RATE));
  const vatAmount = roundEuro(amountTotal - taxBase);
  const roleSuffix = role === 'buyer' ? 'C' : 'V';
  const invoiceNumber = `FAC-${dossier.id}-${roleSuffix}`;

  const invoice: InvoiceRecord = {
    invoiceNumber,
    issuedAt: nowIso,
    recipientRole: role,
    recipientName: target.fullName,
    recipientEmail: target.email,
    conceptDescription: `Comisión de intermediación en subasta adjudicada ${dossier.auctionId} (${dossier.vehicle.title} · ${dossier.vehicle.plate})`,
    amountTotal,
    taxBase,
    vatRate: VAT_RATE,
    vatAmount,
    bankConcept: target.bankConcept,
    paymentDate: input.receivedDate,
    bankReference: input.bankReference.trim(),
    sentToEmail: target.email,
    status: 'emitida_enviada',
    isOriginal: true,
  };

  const invoiceEmail: SimulatedEmail = {
    id: `MAIL-INV-${invoiceNumber}-${Date.now().toString(36)}`,
    type: 'invoice',
    recipientRole: role,
    recipientName: target.fullName,
    recipientEmail: target.email,
    fromAddress: SHITBID_DEMO_BANK.adminEmail,
    subject: `Factura ${invoiceNumber} — Comisión SHITBID (${dossier.id})`,
    sentAt: nowIso,
    status: 'sent',
    retryCount: 0,
    highlights: [
      { label: 'Número de factura', value: invoiceNumber },
      { label: 'Cliente', value: target.fullName },
      { label: 'Importe total (IVA incl.)', value: formatEur(amountTotal) },
      {
        label: 'Base imponible / IVA 21 %',
        value: `${formatEur(taxBase)} + ${formatEur(vatAmount)}`,
      },
      { label: 'Concepto bancario conciliado', value: target.bankConcept },
      { label: 'Referencia bancaria', value: input.bankReference.trim() },
    ],
    paragraphs: [
      `Hola ${target.fullName},`,
      `Hemos confirmado la recepción de tu transferencia bancaria (${formatEur(amountTotal)}) correspondiente al expediente ${dossier.id}.`,
      `Adjuntamos tu factura oficial simulada ${invoiceNumber} por el servicio de intermediación prestado por SHITBID AUTOSUBASTAS. Este documento acredita el servicio facturado y es independiente del justificante bancario de tu transferencia.`,
    ],
    attachments: [
      {
        id: `ATT-${invoiceNumber}`,
        fileName: `${invoiceNumber}.pdf`,
        docType: role === 'buyer' ? 'invoice_buyer_pdf' : 'invoice_seller_pdf',
        label: `Factura ${invoiceNumber} (PDF)`,
      },
    ],
  };

  const updatedParticipant: ParticipantPaymentRecord = {
    ...target,
    paymentStatus: 'confirmed',
    paymentConfirmation: {
      amountReceived: amountTotal,
      receivedDate: input.receivedDate,
      bankReference: input.bankReference.trim(),
      receiptFileName: input.receiptFileName.trim(),
      receiptNotes: input.receiptNotes.trim(),
      verifiedBy: input.verifiedBy.trim(),
      confirmedAt: nowIso,
      bankDeclarationAccepted: true,
    },
    invoice,
  };

  const roleLabel = role === 'buyer' ? 'comprador' : 'vendedor';
  const prevSignal =
    target.receiptStatus === 'received' ? 'NARANJA' : 'ROJO';
  let nextLog = appendAudit(dossier.auditLog, {
    timestamp: nowIso,
    actor: input.verifiedBy.trim(),
    category: 'confirmacion_pago',
    title: `Ingreso bancario del ${roleLabel} confirmado (${formatEur(amountTotal)})`,
    detail: `${target.fullName} · Concepto ${target.bankConcept} · Ref. bancaria ${input.bankReference.trim()} · Justificante: ${input.receiptFileName.trim()}. Indicador cambiado de ${prevSignal} a VERDE.`,
  });

  nextLog = appendAudit(nextLog, {
    timestamp: nowIso,
    actor: 'Facturación SHITBID (simulada)',
    category: 'facturacion',
    title: `Factura ${invoiceNumber} generada y enviada al ${roleLabel}`,
    detail: `Emitida a ${target.fullName} (${target.email}) por ${formatEur(amountTotal)} (base ${formatEur(taxBase)} + IVA ${formatEur(vatAmount)}).`,
  });

  const updated: AdjudicationCase = {
    ...dossier,
    buyer: role === 'buyer' ? updatedParticipant : dossier.buyer,
    seller: role === 'seller' ? updatedParticipant : dossier.seller,
    invoiceEmails: [invoiceEmail, ...dossier.invoiceEmails],
    adminNotifications: dossier.adminNotifications.map((n) =>
      n.role === role ? { ...n, read: true } : n
    ),
    auditLog: nextLog,
  };
  updated.status = computeCaseStatus(updated);

  return { ok: true, dossier: updated };
}

/**
 * Condición estricta de Fase 3: SOLO se permite liberar contactos cuando AMBOS pagos están en VERDE.
 * Recibir un justificante (NARANJA) NUNCA habilita la liberación.
 */
export function canReleaseContacts(dossier: AdjudicationCase): boolean {
  return (
    dossier.buyer.paymentStatus === 'confirmed' &&
    dossier.seller.paymentStatus === 'confirmed'
  );
}

function buildContactReleaseEmail(
  dossier: AdjudicationCase,
  recipientRole: ParticipantRole,
  nowIso: string,
  failed: boolean,
  retryCount = 0
): SimulatedEmail {
  const vehiclePdfFileName = `Ficha_Vehiculo_${dossier.id}_${dossier.vehicle.plate}.pdf`;
  const isToBuyer = recipientRole === 'buyer';
  const recipient = isToBuyer ? dossier.buyer : dossier.seller;
  const counterparty = isToBuyer ? dossier.seller : dossier.buyer;
  const counterpartyRoleLabel = isToBuyer ? 'Vendedor' : 'Comprador';

  return {
    id: `MAIL-REL-${dossier.id}-${recipientRole.toUpperCase()}-${Date.now().toString(36)}`,
    type: 'contact_release',
    recipientRole,
    recipientName: recipient.fullName,
    recipientEmail: recipient.email,
    fromAddress: SHITBID_DEMO_BANK.adminEmail,
    subject: `[${dossier.id}] Contactos liberados y ficha del vehículo — ${dossier.vehicle.title}`,
    sentAt: nowIso,
    status: failed ? 'failed' : 'sent',
    errorReason: failed
      ? 'Error temporal simulado del servidor SMTP de destino (puedes reintentar solo este correo sin duplicar el otro).'
      : undefined,
    retryCount,
    highlights: [
      {
        label: `Nombre del ${counterpartyRoleLabel.toLowerCase()}`,
        value: counterparty.fullName,
      },
      {
        label: `Teléfono del ${counterpartyRoleLabel.toLowerCase()}`,
        value: counterparty.phone,
      },
      { label: 'Vehículo adjudicado', value: dossier.vehicle.title },
      { label: 'Matrícula', value: dossier.vehicle.plate },
      { label: 'Número de bastidor (VIN)', value: dossier.vehicle.vin },
      { label: 'Precio final adjudicado', value: formatEur(dossier.finalPrice) },
      { label: 'PDF adjunto', value: vehiclePdfFileName },
    ],
    paragraphs: isToBuyer
      ? [
          `Hola ${recipient.fullName},`,
          `Confirmados los pagos de ambas partes en el expediente ${dossier.id}, liberamos los datos de contacto necesarios del vendedor para formalizar la compraventa privada de forma directa:`,
          `Vendedor: ${counterparty.fullName} · Teléfono de contacto: ${counterparty.phone}. (Por protección de datos no se incluyen DNI completo ni domicilio particular).`,
          `Vehículo adjudicado: ${dossier.vehicle.title} · Matrícula ${dossier.vehicle.plate} · Bastidor ${dossier.vehicle.vin} · Ubicación: ${dossier.vehicle.location}.`,
          `Resumen técnico y fotografías: ${dossier.vehicle.year} · ${dossier.vehicle.mileageKm.toLocaleString('es-ES')} km · ${dossier.vehicle.fuel} · ${dossier.vehicle.transmission} · ${dossier.vehicle.powerHp} CV. ${dossier.vehicle.description}`,
          `Instrucciones para formalizar la compraventa: contacta directamente con el vendedor, acuerda la inspección/recogida y firma el contrato de compraventa y transferencia en Tráfico dentro del plazo de 30 días naturales.`,
        ]
      : [
          `Hola ${recipient.fullName},`,
          `Confirmados los pagos de ambas partes en el expediente ${dossier.id}, liberamos los datos de contacto necesarios del comprador adjudicatario para formalizar la compraventa directa:`,
          `Comprador: ${counterparty.fullName} · Teléfono de contacto: ${counterparty.phone}. (Por protección de datos no se incluyen DNI completo ni domicilio particular).`,
          `Vehículo adjudicado: ${dossier.vehicle.title} · Matrícula ${dossier.vehicle.plate} · Bastidor ${dossier.vehicle.vin} · Precio adjudicado: ${formatEur(dossier.finalPrice)}.`,
          `Adjuntamos la misma copia documental en PDF de la ficha completa del vehículo correspondiente a la subasta adjudicada para que ambas partes dispongan del mismo respaldo.`,
          `Instrucciones para formalizar la compraventa: coordina directamente con el comprador el pago del vehículo, la firma del contrato de compraventa y el cambio de titularidad en el plazo de 30 días naturales.`,
        ],
    attachments: [
      {
        id: `ATT-VEH-${dossier.id}-${recipientRole}`,
        fileName: vehiclePdfFileName,
        docType: 'vehicle_sheet_pdf',
        label: 'Ficha completa del vehículo adjudicado (PDF)',
      },
    ],
  };
}

/**
 * 6. FASE 3 — LIBERACIÓN DE CONTACTOS Y FICHA DEL VEHÍCULO
 */
export function releaseContactsAndVehicleSheet(
  dossier: AdjudicationCase,
  adminName: string,
  options?: {
    simulateFailureFor?: ParticipantRole | null;
    nowIso?: string;
  }
):
  | { ok: true; dossier: AdjudicationCase }
  | { ok: false; error: string } {
  if (!canReleaseContacts(dossier)) {
    return {
      ok: false,
      error:
        'Bloqueado por seguridad: no se pueden liberar contactos mientras falte por confirmar el ingreso bancario del comprador o del vendedor.',
    };
  }

  const nowIso = options?.nowIso ?? new Date().toISOString();
  const failFor = options?.simulateFailureFor ?? null;
  const buyerEmail = buildContactReleaseEmail(
    dossier,
    'buyer',
    nowIso,
    failFor === 'buyer'
  );
  const sellerEmail = buildContactReleaseEmail(
    dossier,
    'seller',
    nowIso,
    failFor === 'seller'
  );

  const bothSent =
    buyerEmail.status === 'sent' && sellerEmail.status === 'sent';
  const vehiclePdfFileName = `Ficha_Vehiculo_${dossier.id}_${dossier.vehicle.plate}.pdf`;

  const updated: AdjudicationCase = {
    ...dossier,
    contactRelease: {
      releasedAt: nowIso,
      releasedBy: adminName,
      buyerEmail,
      sellerEmail,
      vehiclePdfFileName,
      overallResult: bothSent ? 'completed' : 'partial_failure',
    },
    postReleaseProcedure: bothSent
      ? {
          startedAt: nowIso,
          deadlineAt: addDaysIso(nowIso, 30),
          naturalDays: 30,
          status: 'en_plazo_30_dias',
          notes:
            'Contactos y ficha PDF entregados a comprador y vendedor. Abierto plazo de 30 días naturales para completar la compraventa y confirmar la operación.',
        }
      : dossier.postReleaseProcedure,
    auditLog: appendAudit(dossier.auditLog, {
      timestamp: nowIso,
      actor: adminName,
      category: 'liberacion_contactos',
      title: bothSent
        ? 'Contactos y ficha del vehículo enviados a ambas partes (2/2)'
        : `Liberación ejecutada con incidencia parcial (fallo en ${failFor === 'buyer' ? 'comprador' : 'vendedor'})`,
      detail: `Destinatarios: ${dossier.buyer.email} (${buyerEmail.status === 'sent' ? 'Enviado' : 'Fallido'}) y ${dossier.seller.email} (${sellerEmail.status === 'sent' ? 'Enviado' : 'Fallido'}). Adjunto: ${vehiclePdfFileName}.`,
    }),
  };

  updated.status = computeCaseStatus(updated);
  return { ok: true, dossier: updated };
}

/**
 * Reintenta ÚNICAMENTE el correo fallido sin duplicar el correo que ya fue enviado correctamente.
 */
export function retryFailedContactEmail(
  dossier: AdjudicationCase,
  role: ParticipantRole,
  adminName: string,
  nowIso: string = new Date().toISOString()
):
  | { ok: true; dossier: AdjudicationCase }
  | { ok: false; error: string } {
  if (!dossier.contactRelease) {
    return {
      ok: false,
      error: 'Todavía no existe ningún intento de liberación de contactos.',
    };
  }

  const targetEmail =
    role === 'buyer'
      ? dossier.contactRelease.buyerEmail
      : dossier.contactRelease.sellerEmail;

  if (targetEmail.status === 'sent') {
    return {
      ok: false,
      error:
        'Este correo ya se envió correctamente; no se reenvía para evitar duplicados.',
    };
  }

  const resent = buildContactReleaseEmail(
    dossier,
    role,
    nowIso,
    false,
    targetEmail.retryCount + 1
  );

  const nextBuyerEmail =
    role === 'buyer' ? resent : dossier.contactRelease.buyerEmail;
  const nextSellerEmail =
    role === 'seller' ? resent : dossier.contactRelease.sellerEmail;
  const bothSent =
    nextBuyerEmail.status === 'sent' && nextSellerEmail.status === 'sent';

  const updated: AdjudicationCase = {
    ...dossier,
    contactRelease: {
      ...dossier.contactRelease,
      buyerEmail: nextBuyerEmail,
      sellerEmail: nextSellerEmail,
      overallResult: bothSent ? 'completed' : 'partial_failure',
    },
    postReleaseProcedure: bothSent
      ? {
          startedAt: nowIso,
          deadlineAt: addDaysIso(nowIso, 30),
          naturalDays: 30,
          status: 'en_plazo_30_dias',
          notes:
            'Reintento completado sin duplicar el envío previo. Abierto plazo de 30 días naturales para completar la compraventa.',
        }
      : dossier.postReleaseProcedure,
    auditLog: appendAudit(dossier.auditLog, {
      timestamp: nowIso,
      actor: adminName,
      category: 'liberacion_contactos',
      title: `Reintento individual completado (${role === 'buyer' ? 'comprador' : 'vendedor'})`,
      detail: `Reenviado únicamente el correo a ${resent.recipientEmail} (intento #${resent.retryCount}). El correo previamente entregado a la otra parte no ha sido duplicado.`,
    }),
  };

  updated.status = computeCaseStatus(updated);
  return { ok: true, dossier: updated };
}

export interface RegisterRefundInput {
  role: ParticipantRole;
  reason: string;
  amount: number;
  date: string;
  refundBankReference: string;
  status: RefundStatus;
  issueRectifyingInvoice: boolean;
  recordedBy: string;
}

/**
 * 8. FASE 5 — REEMBOLSOS Y RECTIFICACIONES
 */
export function registerRefundAndRectification(
  dossier: AdjudicationCase,
  input: RegisterRefundInput,
  nowIso: string = new Date().toISOString()
):
  | { ok: true; dossier: AdjudicationCase; refund: RefundRecord }
  | { ok: false; error: string } {
  const participant = input.role === 'buyer' ? dossier.buyer : dossier.seller;
  if (!participant.invoice) {
    return {
      ok: false,
      error: `El ${input.role === 'buyer' ? 'comprador' : 'vendedor'} no tiene todavía una factura original emitida sobre la que registrar una devolución.`,
    };
  }
  if (!input.reason.trim()) {
    return { ok: false, error: 'Indica el motivo de la devolución.' };
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return { ok: false, error: 'Introduce un importe de devolución válido.' };
  }
  if (roundEuro(input.amount) > participant.invoice.amountTotal) {
    return {
      ok: false,
      error: `El importe a devolver no puede superar la factura original (${formatEur(participant.invoice.amountTotal)}).`,
    };
  }
  if (!input.refundBankReference.trim()) {
    return {
      ok: false,
      error: 'Introduce la referencia de la transferencia de devolución.',
    };
  }

  const seq = dossier.refunds.length + 1;
  const refundId = `DEV-${dossier.id}-${String(seq).padStart(2, '0')}`;
  const rectifyingInvoiceNumber = input.issueRectifyingInvoice
    ? `RECT-${participant.invoice.invoiceNumber}-${String(seq).padStart(2, '0')}`
    : null;

  const refund: RefundRecord = {
    id: refundId,
    caseId: dossier.id,
    beneficiaryName: participant.fullName,
    role: input.role,
    originalInvoiceNumber: participant.invoice.invoiceNumber,
    reason: input.reason.trim(),
    amount: roundEuro(input.amount),
    date: input.date || nowIso.slice(0, 10),
    refundBankReference: input.refundBankReference.trim(),
    status: input.status,
    rectifyingInvoiceNumber,
    rectifyingIssuedAt: rectifyingInvoiceNumber ? nowIso : null,
    recordedBy: input.recordedBy.trim() || 'Administración SHITBID',
    recordedAt: nowIso,
  };

  const updated: AdjudicationCase = {
    ...dossier,
    refunds: [refund, ...dossier.refunds],
    auditLog: appendAudit(dossier.auditLog, {
      timestamp: nowIso,
      actor: refund.recordedBy,
      category: 'reembolso',
      title: `Reembolso registrado (${formatEur(refund.amount)}) — ${participant.fullName}`,
      detail: `Factura original intacta: ${refund.originalInvoiceNumber}${
        rectifyingInvoiceNumber
          ? ` · Factura rectificativa vinculada: ${rectifyingInvoiceNumber}`
          : ''
      } · Ref. devolución: ${refund.refundBankReference} · Estado: ${refund.status}.`,
    }),
  };

  return { ok: true, dossier: updated, refund };
}

/**
 * 6 & 9. ESTRUCTURA DOCUMENTAL DEL ARCHIVO CONTABLE (8 BLOQUES)
 * Incorpora automáticamente los justificantes PDF recibidos al expediente privado.
 */
export function computeAccountingFolderChecklist(
  dossier: AdjudicationCase
): AccountingFolderSummary {
  const buyerPaid =
    dossier.buyer.paymentStatus === 'confirmed' &&
    Boolean(dossier.buyer.paymentConfirmation);
  const sellerPaid =
    dossier.seller.paymentStatus === 'confirmed' &&
    Boolean(dossier.seller.paymentConfirmation);
  const buyerReceiptLatest = dossier.buyer.receiptUploads[0] ?? null;
  const sellerReceiptLatest = dossier.seller.receiptUploads[0] ?? null;
  const buyerInvoiced = Boolean(dossier.buyer.invoice);
  const sellerInvoiced = Boolean(dossier.seller.invoice);
  const contactsReleased =
    dossier.contactRelease?.overallResult === 'completed';

  const refundsStatus: AccountingFolderItem['status'] =
    dossier.refunds.length === 0
      ? 'no_aplica'
      : dossier.refunds.every(
            (r) => r.status === 'completado' && Boolean(r.refundBankReference)
          )
        ? 'completo'
        : 'pendiente';

  const economicClosureReady =
    buyerPaid &&
    buyerInvoiced &&
    sellerPaid &&
    sellerInvoiced &&
    contactsReleased &&
    refundsStatus !== 'pendiente';

  const items: AccountingFolderItem[] = [
    {
      order: 1,
      id: 'doc-cover',
      title: 'Portada del expediente y datos de adjudicación',
      description: `Expediente ${dossier.id} · ${dossier.vehicle.title} (${dossier.vehicle.plate}) · ${formatEur(dossier.finalPrice)}.`,
      status: 'completo',
      documentRef: `PORTADA-${dossier.id}.pdf`,
      previewType: 'cover_index',
    },
    {
      order: 2,
      id: 'doc-buyer-invoice',
      title: 'Factura de comisión del comprador',
      description: buyerInvoiced
        ? `Emitida y enviada a ${dossier.buyer.email} (${formatEur(dossier.buyer.invoice!.amountTotal)}).`
        : 'Pendiente de confirmar el ingreso bancario del comprador para emitir su factura individual.',
      status: buyerInvoiced ? 'completo' : 'pendiente',
      documentRef: dossier.buyer.invoice?.invoiceNumber,
      previewType: buyerInvoiced ? 'invoice_buyer' : undefined,
    },
    {
      order: 3,
      id: 'doc-buyer-receipt',
      title: 'Justificante de transferencia del comprador',
      description: buyerPaid
        ? `Ingreso verificado por ${dossier.buyer.paymentConfirmation!.verifiedBy} · Ref. ${dossier.buyer.paymentConfirmation!.bankReference}${
            buyerReceiptLatest ? ` · PDF privado: ${buyerReceiptLatest.fileName}` : ''
          }.`
        : buyerReceiptLatest
          ? `PDF recibido automáticamente el ${formatDateTimeEs(buyerReceiptLatest.receivedAt)} (${buyerReceiptLatest.fileName}) · Almacenado en privado · Pendiente de comprobación bancaria.`
          : 'Pendiente de recepción del justificante PDF y verificación bancaria.',
      status: buyerPaid ? 'completo' : 'pendiente',
      documentRef:
        buyerReceiptLatest?.fileName ??
        dossier.buyer.paymentConfirmation?.receiptFileName,
      previewType:
        buyerPaid || buyerReceiptLatest ? 'receipt_buyer' : undefined,
    },
    {
      order: 4,
      id: 'doc-seller-invoice',
      title: 'Factura de comisión del vendedor',
      description: sellerInvoiced
        ? `Emitida y enviada a ${dossier.seller.email} (${formatEur(dossier.seller.invoice!.amountTotal)}).`
        : 'Pendiente de confirmar el ingreso bancario del vendedor para emitir su factura individual.',
      status: sellerInvoiced ? 'completo' : 'pendiente',
      documentRef: dossier.seller.invoice?.invoiceNumber,
      previewType: sellerInvoiced ? 'invoice_seller' : undefined,
    },
    {
      order: 5,
      id: 'doc-seller-receipt',
      title: 'Justificante de transferencia del vendedor',
      description: sellerPaid
        ? `Ingreso verificado por ${dossier.seller.paymentConfirmation!.verifiedBy} · Ref. ${dossier.seller.paymentConfirmation!.bankReference}${
            sellerReceiptLatest ? ` · PDF privado: ${sellerReceiptLatest.fileName}` : ''
          }.`
        : sellerReceiptLatest
          ? `PDF recibido automáticamente el ${formatDateTimeEs(sellerReceiptLatest.receivedAt)} (${sellerReceiptLatest.fileName}) · Almacenado en privado · Pendiente de comprobación bancaria.`
          : 'Pendiente de recepción del justificante PDF y verificación bancaria.',
      status: sellerPaid ? 'completo' : 'pendiente',
      documentRef:
        sellerReceiptLatest?.fileName ??
        dossier.seller.paymentConfirmation?.receiptFileName,
      previewType:
        sellerPaid || sellerReceiptLatest ? 'receipt_seller' : undefined,
    },
    {
      order: 6,
      id: 'doc-refunds',
      title: 'Documentación de devoluciones y rectificaciones',
      description:
        dossier.refunds.length === 0
          ? 'Sin devoluciones ni facturas rectificativas registradas en este expediente.'
          : `${dossier.refunds.length} registro(s) vinculados manteniendo intactas las facturas originales.`,
      status: refundsStatus,
      documentRef:
        dossier.refunds[0]?.rectifyingInvoiceNumber ?? dossier.refunds[0]?.id,
      previewType: dossier.refunds.length > 0 ? 'refunds' : undefined,
    },
    {
      order: 7,
      id: 'doc-contact-release',
      title: 'Registro de liberación de contactos y ficha PDF',
      description: contactsReleased
        ? `Liberados el ${formatDateTimeEs(dossier.contactRelease!.releasedAt)} por ${dossier.contactRelease!.releasedBy} · Adjunto ${dossier.contactRelease!.vehiclePdfFileName}.`
        : 'Bloqueado hasta confirmar ambos ingresos bancarios y ejecutar la liberación administrativa.',
      status: contactsReleased ? 'completo' : 'pendiente',
      documentRef: dossier.contactRelease?.vehiclePdfFileName,
      previewType: contactsReleased ? 'contact_release' : undefined,
    },
    {
      order: 8,
      id: 'doc-economic-closure',
      title: 'Cierre económico del expediente',
      description: economicClosureReady
        ? 'Comisiones conciliadas, facturas y justificantes completos. Expediente listo para archivo y seguimiento del plazo de 30 días naturales.'
        : 'Incompleto: faltan confirmaciones bancarias, facturas o registro de liberación de contactos.',
      status: economicClosureReady ? 'completo' : 'pendiente',
      documentRef: economicClosureReady ? `CIERRE-${dossier.id}.pdf` : undefined,
      previewType: economicClosureReady ? 'economic_closure' : undefined,
    },
  ];

  const requiredItems = items.filter((item) => item.status !== 'no_aplica');
  const completedRequiredCount = requiredItems.filter(
    (item) => item.status === 'completo'
  ).length;
  const pendingTitles = requiredItems
    .filter((item) => item.status === 'pendiente')
    .map((item) => item.title);

  return {
    items,
    completedRequiredCount,
    totalRequiredCount: requiredItems.length,
    pendingTitles,
    isDocumentallyComplete:
      pendingTitles.length === 0 &&
      buyerPaid &&
      buyerInvoiced &&
      sellerPaid &&
      sellerInvoiced &&
      contactsReleased,
  };
}

/**
 * 10. CONCILIACIÓN BANCARIA
 */
export function buildReconciliationRows(
  dossier: AdjudicationCase,
  extraBankIncidents: BankReconciliationEntry[]
): BankReconciliationEntry[] {
  const buildParticipantRow = (
    role: ParticipantRole
  ): BankReconciliationEntry => {
    const p = role === 'buyer' ? dossier.buyer : dossier.seller;
    const confirmed = p.paymentStatus === 'confirmed' && p.paymentConfirmation;
    const latestReceipt = p.receiptUploads[0] ?? null;
    const isAmountMismatch =
      confirmed &&
      roundEuro(p.paymentConfirmation!.amountReceived) !==
        roundEuro(p.commissionAmount);

    return {
      id: `REC-${dossier.id}-${role.toUpperCase()}`,
      caseId: dossier.id,
      participantRole: role,
      participantName: p.fullName,
      bankConcept: p.bankConcept,
      expectedAmount: p.commissionAmount,
      receivedAmount: confirmed ? p.paymentConfirmation!.amountReceived : null,
      date: confirmed
        ? p.paymentConfirmation!.receivedDate
        : latestReceipt
          ? latestReceipt.receivedAt.slice(0, 10)
          : dossier.awardedAt.slice(0, 10),
      bankReference: confirmed
        ? p.paymentConfirmation!.bankReference
        : latestReceipt
          ? `PDF recibido (${latestReceipt.fileName}) · Pendiente banco`
          : 'Pendiente de ingreso',
      status: !confirmed
        ? 'pendiente'
        : isAmountMismatch
          ? 'importe_incorrecto'
          : 'conciliado',
      alertMessage: !confirmed
        ? latestReceipt
          ? `Justificante PDF recibido (${latestReceipt.fileName}); pendiente de confirmar el abono real en banco.`
          : `Pago pendiente de ${role === 'buyer' ? 'comprador' : 'vendedor'} (${formatEur(p.commissionAmount)})`
        : isAmountMismatch
          ? `Importe recibido (${formatEur(p.paymentConfirmation!.amountReceived)}) distinto al esperado (${formatEur(p.commissionAmount)}).`
          : undefined,
    };
  };

  return [
    buildParticipantRow('buyer'),
    buildParticipantRow('seller'),
    ...extraBankIncidents,
  ];
}
