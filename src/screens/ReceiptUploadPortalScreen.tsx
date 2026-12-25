import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  FileText,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  BankReceiptUpload,
  ParticipantRole,
  ReceiptPortalScopedContext,
} from '../types/adjudication';
import {
  buildDemoReceiptPdfBytes,
  DEFAULT_MAX_RECEIPT_PDF_BYTES,
  formatDateTimeEs,
  formatEur,
  formatFileSize,
  getParticipantVisualSignal,
  SHITBID_DEMO_BANK,
} from '../utils/adjudicationEngine';

export type ReceiptPortalValidationState =
  | { valid: true; context: ReceiptPortalScopedContext }
  | {
      valid: false;
      code: 'TOKEN_INVALID' | 'TOKEN_EXPIRED' | 'TOKEN_TAMPERED';
      reason: string;
    };

export interface ReceiptPortalUploadPayload {
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
  attemptedCaseId?: string;
  attemptedRole?: ParticipantRole;
}

interface ReceiptUploadPortalScreenProps {
  portalState: ReceiptPortalValidationState;
  onSubmitReceipt: (
    payload: ReceiptPortalUploadPayload
  ) =>
    | { ok: true; upload: BankReceiptUpload }
    | { ok: false; code: string; error: string };
  onBackToAdmin: () => void;
}

export const ReceiptUploadPortalScreen: React.FC<
  ReceiptUploadPortalScreenProps
> = ({ portalState, onSubmitReceipt, onBackToAdmin }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<{
    code: string;
    message: string;
  } | null>(null);
  const [lastUpload, setLastUpload] = useState<BankReceiptUpload | null>(null);
  const [showSecurityTests, setShowSecurityTests] = useState(false);

  const triggerPdfDownload = (upload: BankReceiptUpload) => {
    if (!upload.pdfDataUrl) return;
    const a = document.createElement('a');
    a.href = upload.pdfDataUrl;
    a.download = upload.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const processUpload = (params: ReceiptPortalUploadPayload) => {
    setUploadError(null);
    const result = onSubmitReceipt(params);

    if (!result.ok) {
      setUploadError({ code: result.code, message: result.error });
      return;
    }

    setLastUpload(result.upload);
  };

  const handleRealFile = async (file: File | undefined) => {
    if (!file) return;
    const buffer = await file.arrayBuffer();
    processUpload({
      fileName: file.name,
      mimeType: file.type,
      bytes: new Uint8Array(buffer),
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDemoValidPdf = () => {
    if (!portalState.valid) return;
    const { context } = portalState;
    const p = context.participant;
    const nextVersion = p.receiptUploads.length + 1;
    const roleSlug = p.role === 'buyer' ? 'Comprador' : 'Vendedor';
    const compactDate = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const conceptTail = p.bankConcept.replace(/[^A-Za-z0-9]/g, '').slice(-6);
    const bankRef = `TRF-${compactDate}-${p.role === 'buyer' ? 'C' : 'V'}${conceptTail}-V${nextVersion}`;
    const bytes = buildDemoReceiptPdfBytes({
      caseId: context.caseId,
      participantName: p.fullName,
      role: p.role,
      bankConcept: p.bankConcept,
      amount: p.commissionAmount,
      bankReference: bankRef,
      variantLabel:
        nextVersion === 1
          ? 'Justificante original (v1)'
          : `Reenvío actualizado (v${nextVersion})`,
    });

    processUpload({
      fileName: `Justificante_${context.caseId}_${roleSlug}_v${nextVersion}.pdf`,
      mimeType: 'application/pdf',
      bytes,
    });
  };

  const handleTestSecurityCase = (
    scenario: 'non_pdf' | 'js_pdf' | 'duplicate' | 'tamper_case'
  ) => {
    if (!portalState.valid) return;
    const p = portalState.context.participant;

    if (scenario === 'non_pdf') {
      const fakeBytes = new TextEncoder().encode(
        'Esto es una imagen o archivo de texto renombrado como PDF.'
      );
      processUpload({
        fileName: 'captura_transferencia.jpg',
        mimeType: 'image/jpeg',
        bytes: fakeBytes,
      });
      return;
    }

    if (scenario === 'js_pdf') {
      const unsafePdf =
        '%PDF-1.4\n1 0 obj\n<< /Type /Catalog /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >>\nendobj\n%%EOF\n';
      processUpload({
        fileName: 'justificante_con_script.pdf',
        mimeType: 'application/pdf',
        bytes: new TextEncoder().encode(unsafePdf),
      });
      return;
    }

    if (scenario === 'duplicate') {
      const latest = p.receiptUploads[0];
      if (!latest || !latest.pdfDataUrl) {
        setUploadError({
          code: 'INFO',
          message:
            'Primero envía un justificante válido (v1) para comprobar el bloqueo de documentos duplicados.',
        });
        return;
      }
      const base64 = latest.pdfDataUrl.split(',')[1] ?? '';
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) {
        bytes[i] = bin.charCodeAt(i);
      }
      processUpload({
        fileName: latest.fileName,
        mimeType: 'application/pdf',
        bytes,
      });
      return;
    }

    // tamper_case: intenta redirigir el envío a otro expediente o rol
    const bytes = buildDemoReceiptPdfBytes({
      caseId: 'SB-2026-99999',
      participantName: p.fullName,
      role: p.role === 'buyer' ? 'seller' : 'buyer',
      bankConcept: p.bankConcept,
      amount: p.commissionAmount,
      bankReference: 'TRF-TAMPER',
    });
    processUpload({
      fileName: 'justificante_manipulado.pdf',
      mimeType: 'application/pdf',
      bytes,
      attemptedCaseId: 'SB-2026-99999',
      attemptedRole: p.role === 'buyer' ? 'seller' : 'buyer',
    });
  };

  if (!portalState.valid) {
    return (
      <section
        aria-label="Acceso bloqueado a recepción de justificantes"
        className="py-6 max-w-2xl mx-auto space-y-5"
      >
        <div className="bg-white rounded-2xl border border-[#DC2626]/35 p-6 space-y-4 shadow-[0_10px_30px_rgba(11,12,14,0.08)]">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#B91C1C]">
                Enlace privado bloqueado ({portalState.code})
              </p>
              <h1 className="text-xl font-black text-[#0B0C0E] mt-0.5">
                No es posible abrir esta página de carga
              </h1>
              <p className="text-sm text-[#4B535C] mt-1.5 leading-relaxed">
                {portalState.reason}
              </p>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={onBackToAdmin}
              className="h-11 px-5 rounded-xl bg-[#0B0C0E] hover:bg-[#23272B] text-white text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-[#00C2D1]" />
              Volver a Gestión de Adjudicación
            </button>
          </div>
        </div>
      </section>
    );
  }

  const { context } = portalState;
  const participant = context.participant;
  const tokenData = participant.uploadToken;
  const isBuyer = participant.role === 'buyer';
  const signal = getParticipantVisualSignal(participant);
  const latestUpload = lastUpload ?? participant.receiptUploads[0] ?? null;
  const uploadBlocked =
    participant.paymentStatus === 'confirmed' ||
    context.caseStatus === 'expediente_cerrado';

  return (
    <section
      aria-label="Página privada de recepción de justificante bancario"
      className="py-4 sm:py-6 max-w-3xl mx-auto space-y-5"
    >
      {/* Barra superior de retorno al módulo administrativo (solo en entorno demo) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToAdmin}
          className="h-9 px-3.5 rounded-xl bg-white border border-black/10 hover:bg-[#F2F4F6] text-xs font-extrabold text-[#111315] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#008C97]" />
          Volver a Gestión de Adjudicación
        </button>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#4B535C]">
          <Lock className="w-3.5 h-3.5 text-[#008C97]" />
          Página privada con enlace seguro temporal (simulación local)
        </span>
      </div>

      {/* Cabecera de marca SHITBID */}
      <div className="rounded-2xl bg-[#0B0C0E] text-white p-5 sm:p-6 space-y-4 border border-black/15">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-logo italic font-black text-xl tracking-tight">
              SHIT<span className="text-[#00C2D1]">BID</span> AUTOSUBASTAS
            </p>
            <h1 className="text-xl sm:text-2xl font-black mt-1 leading-tight">
              Adjuntar justificante bancario en PDF
            </h1>
            <p className="text-xs text-white/75 mt-1">
              Identificación automática verificada · No necesitas introducir códigos ni seleccionar expediente.
            </p>
          </div>

          <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs">
            <span className="block text-[10.5px] font-bold text-white/65">
              Rol autenticado
            </span>
            <span className="font-black text-[#00C2D1]">
              {isBuyer ? 'COMPRADOR' : 'VENDEDOR'}
            </span>
          </div>
        </div>

        {/* Datos vinculados de forma inmutable al token (solo lectura) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-3 border-t border-white/15 text-xs">
          <div className="rounded-xl bg-white/[0.06] p-3">
            <span className="block text-[10.5px] text-white/60">
              Participante
            </span>
            <span className="font-extrabold text-white block mt-0.5">
              {participant.fullName}
            </span>
            <span className="text-[11px] text-white/65 block truncate">
              {participant.email}
            </span>
          </div>

          <div className="rounded-xl bg-white/[0.06] p-3">
            <span className="block text-[10.5px] text-white/60">
              Expediente y subasta
            </span>
            <span className="font-mono font-extrabold text-[#00C2D1] block mt-0.5">
              {tokenData.caseId} · {tokenData.auctionId}
            </span>
            <span className="text-[11px] text-white/75 block truncate">
              {context.vehicleTitle} ({context.vehiclePlate})
            </span>
          </div>

          <div className="rounded-xl bg-white/[0.06] p-3 sm:col-span-2 lg:col-span-1">
            <span className="block text-[10.5px] text-white/60">
              Pago vinculado ({tokenData.paymentId})
            </span>
            <span className="font-black text-white text-base tabular-nums block mt-0.5">
              {formatEur(tokenData.expectedAmount)}
            </span>
            <span className="font-mono text-[11px] text-[#00C2D1] block">
              Concepto: {tokenData.bankConcept}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/65">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#00C2D1]" />
            Enlace personal no editable: el usuario no puede cambiar expediente ni rol.
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="w-3.5 h-3.5" />
            Caduca el {formatDateTimeEs(tokenData.expiresAt)}
          </span>
        </div>
      </div>

      {/* Estado actual del pago y del justificante */}
      <div className="bg-white rounded-2xl border border-black/[0.08] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={`w-4 h-4 rounded-full shrink-0 mt-1 ring-4 ${
              signal.color === 'green'
                ? 'bg-[#16A34A] ring-[#16A34A]/20'
                : signal.color === 'orange'
                  ? 'bg-[#F97316] ring-[#F97316]/20'
                  : 'bg-[#DC2626] ring-[#DC2626]/20'
            }`}
          />
          <div className="text-xs space-y-0.5">
            <p className="font-extrabold text-[#111315]">
              Estado del justificante:{' '}
              <span
                className={
                  participant.receiptStatus === 'received'
                    ? 'text-[#C2410C]'
                    : 'text-[#5B636B]'
                }
              >
                {participant.receiptStatus === 'received'
                  ? 'JUSTIFICANTE RECIBIDO'
                  : 'Sin recibir todavía'}
              </span>
            </p>
            <p className="font-bold text-[#4B535C]">
              Estado bancario:{' '}
              <span
                className={
                  participant.paymentStatus === 'confirmed'
                    ? 'text-[#15803D]'
                    : 'text-[#B91C1C]'
                }
              >
                {participant.paymentStatus === 'confirmed'
                  ? 'CONFIRMADO POR ADMINISTRACIÓN'
                  : 'PENDIENTE DE CONFIRMACIÓN BANCARIA'}
              </span>
            </p>
          </div>
        </div>

        <span className="text-[11px] font-semibold text-[#5B636B]">
          Beneficiario: {SHITBID_DEMO_BANK.beneficiary}
        </span>
      </div>

      {/* Zona principal de carga de justificante PDF */}
      <div className="bg-white rounded-2xl border border-black/[0.08] p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="text-base font-extrabold text-[#111315]">
            Selecciona tu justificante bancario en formato PDF
          </h2>
          <p className="text-xs text-[#5B636B] mt-0.5">
            Solo se aceptan archivos <strong>.pdf</strong> auténticos (máximo{' '}
            {formatFileSize(DEFAULT_MAX_RECEIPT_PDF_BYTES)}). Si necesitas reenviar un nuevo justificante, se guardará como nueva versión sin sobrescribir el anterior.
          </p>
        </div>

        {/* Dropzone + input file real (bloqueado si el pago ya está confirmado o el expediente cerrado) */}
        {uploadBlocked ? (
          <div className="rounded-2xl border border-[#16A34A]/35 bg-[#F0FDF4] p-5 text-xs text-[#14532D] space-y-1.5">
            <p className="font-black text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
              {context.caseStatus === 'expediente_cerrado'
                ? 'Expediente cerrado: carga de justificantes desactivada'
                : 'Comisión ya confirmada por administración'}
            </p>
            <p className="leading-relaxed">
              {context.caseStatus === 'expediente_cerrado'
                ? 'Este expediente de adjudicación se encuentra cerrado y no admite nuevos documentos.'
                : 'Tu ingreso bancario ya ha sido comprobado y confirmado. No se admiten nuevos justificantes para este pago.'}
            </p>
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              void handleRealFile(file);
            }}
            className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
              isDragging
                ? 'border-[#00B5C2] bg-[#E6F8F9]'
                : 'border-black/15 bg-[#FAFBFD] hover:border-[#00B5C2]/70'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-[#0B0C0E] text-[#00C2D1] flex items-center justify-center mx-auto">
              <Upload className="w-6 h-6" />
            </div>
            <p className="text-sm font-extrabold text-[#111315] mt-3">
              Arrastra aquí tu justificante PDF o selecciónalo desde tu dispositivo
            </p>
            <p className="text-xs text-[#5B636B] mt-1">
              Validación automática completa: cabecera %PDF real · tamaño · integridad %%EOF · escaneo íntegro sin scripts · sin duplicados
            </p>

            <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <label className="w-full sm:w-auto h-11 px-5 rounded-xl bg-[#00B5C2] hover:bg-[#009AA6] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-[0_6px_16px_rgba(0,181,194,0.28)]">
                <FileText className="w-4 h-4" />
                Seleccionar archivo PDF
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => void handleRealFile(e.target.files?.[0])}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={handleDemoValidPdf}
                className="w-full sm:w-auto h-11 px-4 rounded-xl bg-[#0B0C0E] hover:bg-[#23272B] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <FileCheck2 className="w-4 h-4 text-[#00C2D1]" />
                {participant.receiptUploads.length > 0
                  ? `Enviar nuevo PDF demo (v${participant.receiptUploads.length + 1})`
                  : 'Simular envío de justificante PDF válido'}
              </button>
            </div>
          </div>
        )}

        {/* Error de validación en tiempo real */}
        {uploadError && (
          <div
            role="alert"
            className="rounded-xl bg-[#FEF2F2] border border-[#DC2626]/35 p-4 flex items-start gap-2.5 text-xs text-[#991B1B]"
          >
            <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold">
                Documento rechazado ({uploadError.code})
              </p>
              <p className="mt-0.5 leading-relaxed">{uploadError.message}</p>
            </div>
          </div>
        )}

        {/* Confirmación tras recepción válida */}
        {lastUpload && (
          <div
            role="status"
            className="rounded-2xl bg-[#FFF7ED] border-2 border-[#F97316]/60 p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#F97316] text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black text-[#C2410C]">
                  JUSTIFICANTE RECIBIDO (v{lastUpload.version}) · NOTIFICACIÓN ENVIADA A ADMINISTRACIÓN
                </p>
                <h3 className="text-sm sm:text-base font-black text-[#111315] mt-0.5 break-all">
                  {lastUpload.fileName}
                </h3>
                <p className="text-xs text-[#7C2D12] mt-1 leading-relaxed">
                  Tu justificante ha sido validado y guardado de forma privada en el expediente <strong>{context.caseId}</strong>. El estado documental pasa a <strong>JUSTIFICANTE RECIBIDO (NARANJA)</strong>. El pago permanecerá <strong>PENDIENTE DE CONFIRMACIÓN</strong> hasta que administración verifique el ingreso efectivo en banco.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px] bg-white/80 rounded-xl p-3 border border-[#F97316]/25">
              <div>
                <span className="text-[#5B636B] block">Fecha y hora de recepción</span>
                <strong className="text-[#111315] tabular-nums">
                  {formatDateTimeEs(lastUpload.receivedAt)}
                </strong>
              </div>
              <div>
                <span className="text-[#5B636B] block">Tamaño y huella digital</span>
                <strong className="font-mono text-[#111315]">
                  {formatFileSize(lastUpload.sizeBytes)} · {lastUpload.contentHash}
                </strong>
              </div>
              <div className="sm:col-span-2">
                <span className="text-[#5B636B] block">Almacenamiento privado asignado</span>
                <strong className="font-mono text-[#111315] break-all">
                  {lastUpload.privateStoragePath}
                </strong>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={onBackToAdmin}
                className="h-10 px-4 rounded-xl bg-[#0B0C0E] hover:bg-[#23272B] text-white text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#00C2D1]" />
                Volver al panel admin (ver indicador NARANJA y aviso)
              </button>

              <button
                type="button"
                onClick={() => triggerPdfDownload(lastUpload)}
                className="h-10 px-4 rounded-xl bg-white hover:bg-[#F4F6F8] border border-black/15 text-[#111315] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#008C97]" />
                Descargar PDF enviado
              </button>
            </div>
          </div>
        )}

        {/* Historial de versiones recibidas (preservadas sin sobrescribir) */}
        {participant.receiptUploads.length > 0 && (
          <div className="pt-3 border-t border-black/[0.07] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-[#111315]">
                Documentos recibidos para este pago ({participant.receiptUploads.length}{' '}
                {participant.receiptUploads.length === 1 ? 'versión' : 'versiones'} · sin sobrescritura)
              </p>
            </div>
            <div className="divide-y divide-black/[0.06] rounded-xl border border-black/[0.08] overflow-hidden">
              {participant.receiptUploads.map((item) => (
                <div
                  key={item.id}
                  className="px-3.5 py-2.5 bg-white flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-extrabold text-[#111315] truncate">
                      v{item.version} · {item.fileName}{' '}
                      {item.isLatest && (
                        <span className="text-[#008C97] font-black">
                          (más reciente)
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-[#5B636B] tabular-nums">
                      Recibido {formatDateTimeEs(item.receivedAt)} ·{' '}
                      {formatFileSize(item.sizeBytes)} · Hash {item.contentHash}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerPdfDownload(item)}
                    className="h-8 px-3 rounded-lg bg-[#F2F4F6] hover:bg-[#E5E9EE] text-[#111315] text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Download className="w-3 h-3 text-[#008C97]" />
                    Descargar PDF
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bloque opcional de verificación de controles de seguridad (entorno demo) */}
        <div className="pt-3 border-t border-black/[0.07] space-y-2.5">
          <button
            type="button"
            onClick={() => setShowSecurityTests((v) => !v)}
            className="text-xs font-extrabold text-[#008C97] hover:underline cursor-pointer"
          >
            {showSecurityTests
              ? 'Ocultar pruebas de seguridad y validación'
              : 'Probar validaciones de seguridad (formato, scripts, duplicados, manipulación)'}
          </button>

          {showSecurityTests && (
            <div className="rounded-xl bg-[#F6F8FA] border border-black/[0.08] p-3.5 space-y-2.5">
              <p className="text-[11.5px] font-semibold text-[#4B535C]">
                Comprueba en directo cómo el sistema bloquea envíos no válidos o intentos de manipulación:
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleTestSecurityCase('non_pdf')}
                  className="h-8 px-3 rounded-lg bg-white border border-black/10 hover:bg-[#EDF1F4] text-[11px] font-bold text-[#111315] cursor-pointer"
                >
                  Rechazar archivo no PDF (.jpg)
                </button>
                <button
                  type="button"
                  onClick={() => handleTestSecurityCase('js_pdf')}
                  className="h-8 px-3 rounded-lg bg-white border border-black/10 hover:bg-[#EDF1F4] text-[11px] font-bold text-[#111315] cursor-pointer"
                >
                  Rechazar PDF con JavaScript
                </button>
                <button
                  type="button"
                  onClick={() => handleTestSecurityCase('duplicate')}
                  className="h-8 px-3 rounded-lg bg-white border border-black/10 hover:bg-[#EDF1F4] text-[11px] font-bold text-[#111315] cursor-pointer"
                >
                  Rechazar PDF duplicado
                </button>
                <button
                  type="button"
                  onClick={() => handleTestSecurityCase('tamper_case')}
                  className="h-8 px-3 rounded-lg bg-white border border-black/10 hover:bg-[#EDF1F4] text-[11px] font-bold text-[#111315] cursor-pointer"
                >
                  Bloquear cambio de expediente/rol
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Estado del último documento validado si existe */}
        {latestUpload && (
          <div className="rounded-xl bg-[#F6F8FA] border border-black/[0.06] p-3 text-[11px] text-[#4B535C] flex flex-wrap gap-x-4 gap-y-1">
            <span className="font-bold text-[#15803D]">✓ Cabecera %PDF real</span>
            <span className="font-bold text-[#15803D]">✓ Tamaño ≤ 5 MB</span>
            <span className="font-bold text-[#15803D]">✓ Integridad %%EOF</span>
            <span className="font-bold text-[#15803D]">✓ Sin scripts activos</span>
            <span className="font-bold text-[#15803D]">✓ Sin duplicados</span>
          </div>
        )}
      </div>
    </section>
  );
};
