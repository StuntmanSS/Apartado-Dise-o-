import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Lock,
  Mail,
  Paperclip,
  Printer,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  AccountingFolderSummary,
  AdjudicationCase,
  BankReceiptUpload,
  ParticipantRole,
  RefundRecord,
  SimulatedEmail,
} from '../../types/adjudication';
import {
  ConfirmPaymentInput,
  formatDateOnlyEs,
  formatDateTimeEs,
  formatEur,
  formatFileSize,
  SHITBID_DEMO_BANK,
} from '../../utils/adjudicationEngine';

export type VisualDocumentModalState =
  | { kind: 'vehicle_sheet_pdf' }
  | { kind: 'invoice'; role: ParticipantRole }
  | { kind: 'receipt'; role: ParticipantRole }
  | { kind: 'rectifying_invoice'; refund: RefundRecord }
  | { kind: 'cover_index' }
  | { kind: 'full_dossier' }
  | null;

interface PaymentConfirmModalProps {
  dossier: AdjudicationCase;
  role: ParticipantRole;
  adminName: string;
  onCancel: () => void;
  onConfirm: (role: ParticipantRole, input: ConfirmPaymentInput) => string | null;
}

export const PaymentConfirmModal: React.FC<PaymentConfirmModalProps> = ({
  dossier,
  role,
  adminName,
  onCancel,
  onConfirm,
}) => {
  const participant = role === 'buyer' ? dossier.buyer : dossier.seller;
  const latestPdf = participant.receiptUploads[0] ?? null;
  const roleLabel = role === 'buyer' ? 'COMPRADOR' : 'VENDEDOR';
  const todayIso = new Date().toISOString().slice(0, 10);
  const compactDate = todayIso.replace(/-/g, '');
  const conceptTail = participant.bankConcept.replace(/[^A-Za-z0-9]/g, '').slice(-6);
  const defaultRef = `TRF-${compactDate}-${role === 'buyer' ? 'C' : 'V'}${conceptTail}`;
  const defaultReceipt =
    latestPdf?.fileName ??
    (role === 'buyer'
      ? `Justificante_${dossier.id}_Comprador.pdf`
      : `Justificante_${dossier.id}_Vendedor.pdf`);

  const [amountStr, setAmountStr] = useState(String(participant.commissionAmount));
  const [receivedDate, setReceivedDate] = useState(todayIso);
  const [bankReference, setBankReference] = useState(defaultRef);
  const [receiptFileName, setReceiptFileName] = useState(defaultReceipt);
  const [receiptNotes, setReceiptNotes] = useState(
    latestPdf
      ? `Justificante PDF ${latestPdf.fileName} cotejado frente al extracto bancario ${SHITBID_DEMO_BANK.bankName} con concepto exacto ${participant.bankConcept}.`
      : `Ingreso comprobado en extracto bancario ${SHITBID_DEMO_BANK.bankName} con concepto exacto ${participant.bankConcept}.`
  );
  const verifiedBy = adminName;
  const [bankDeclarationAccepted, setBankDeclarationAccepted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setReceiptFileName(file.name);
      setErrorMsg(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amountStr.replace(',', '.'));
    const err = onConfirm(role, {
      amountReceived: numericAmount,
      receivedDate,
      bankReference,
      receiptFileName,
      receiptNotes,
      verifiedBy,
      bankDeclarationAccepted,
    });
    if (err) {
      setErrorMsg(err);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-payment-title"
      className="fixed inset-0 z-[95] bg-[#0B0C0E]/75 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-[0_24px_64px_rgba(0,0,0,0.36)] border border-black/10 overflow-hidden flex flex-col max-h-[92vh]">
        <div className="bg-[#0B0C0E] px-5 py-4 text-white flex items-center justify-between gap-3 shrink-0">
          <div>
            <p className="text-[11px] font-bold text-[#00C2D1]">
              Confirmación manual bancaria · {roleLabel}
            </p>
            <h3
              id="confirm-payment-title"
              className="text-base sm:text-lg font-extrabold leading-tight mt-0.5"
            >
              Confirmar pago de {participant.fullName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar ventana"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
          <div className="rounded-xl bg-[#F4F6F8] border border-black/[0.07] p-3 text-xs flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[#5B636B] block">Concepto bancario esperado</span>
              <span className="font-mono font-extrabold text-[#111315] text-[13px]">
                {participant.bankConcept}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[#5B636B] block">Comisión esperada</span>
              <span className="font-extrabold text-[#008C97] text-sm tabular-nums">
                {formatEur(participant.commissionAmount)}
              </span>
            </div>
          </div>

          {latestPdf && (
            <div className="rounded-xl bg-[#FFF7ED] border border-[#F97316]/45 p-3 text-xs text-[#7C2D12] space-y-1">
              <p className="font-extrabold text-[#C2410C]">
                Justificante PDF recibido vía enlace seguro (v{latestPdf.version})
              </p>
              <p>
                Archivo: <strong className="font-mono">{latestPdf.fileName}</strong> · Recibido el{' '}
                <strong className="tabular-nums">{formatDateTimeEs(latestPdf.receivedAt)}</strong>. Recuerda verificar que el dinero figura efectivamente abonado en la cuenta bancaria antes de confirmar.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-extrabold text-[#111315] mb-1">
                Importe recibido (€)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(e.target.value);
                  setErrorMsg(null);
                }}
                className="w-full h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/15 text-sm font-extrabold text-[#111315] tabular-nums focus:outline-none focus:bg-white focus:border-[#00B5C2]"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#111315] mb-1">
                Fecha de recepción
              </label>
              <input
                type="date"
                value={receivedDate}
                onChange={(e) => {
                  setReceivedDate(e.target.value);
                  setErrorMsg(null);
                }}
                className="w-full h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/15 text-sm font-bold text-[#111315] tabular-nums focus:outline-none focus:bg-white focus:border-[#00B5C2]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#111315] mb-1">
              Referencia bancaria de la transferencia
            </label>
            <input
              type="text"
              value={bankReference}
              onChange={(e) => {
                setBankReference(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="Ej. TRF-20261224-C7F82A1"
              className="w-full h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/15 text-sm font-mono font-bold text-[#111315] focus:outline-none focus:bg-white focus:border-[#00B5C2]"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#111315] mb-1">
              Justificante de transferencia (independiente de la factura)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={receiptFileName}
                onChange={(e) => {
                  setReceiptFileName(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="Nombre del archivo o referencia del justificante"
                className="flex-1 h-11 px-3 rounded-xl bg-[#F6F8FA] border border-black/15 text-xs font-bold text-[#111315] focus:outline-none focus:bg-white focus:border-[#00B5C2]"
              />
              <label className="h-11 px-3.5 rounded-xl bg-[#111315] hover:bg-[#23272B] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0">
                <Upload className="w-3.5 h-3.5 text-[#00C2D1]" />
                Adjuntar archivo
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#111315] mb-1">
              Verificado por (sesión administrativa activa · solo lectura)
            </label>
            <input
              type="text"
              value={verifiedBy}
              readOnly
              className="w-full h-11 px-3 rounded-xl bg-[#EDF1F4] border border-black/10 text-sm font-bold text-[#4B535C] cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#111315] mb-1">
              Observaciones de conciliación (opcional)
            </label>
            <textarea
              rows={2}
              value={receiptNotes}
              onChange={(e) => setReceiptNotes(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/15 text-xs font-medium text-[#111315] focus:outline-none focus:bg-white focus:border-[#00B5C2]"
            />
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F0FDF4] border border-[#16A34A]/40 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={bankDeclarationAccepted}
              onChange={(e) => {
                setBankDeclarationAccepted(e.target.checked);
                setErrorMsg(null);
              }}
              className="mt-0.5 w-4 h-4 accent-[#16A34A] shrink-0 cursor-pointer"
            />
            <span className="text-xs font-bold text-[#14532D] leading-snug">
              Declaro expresamente que he comprobado la recepción efectiva de este ingreso en la cuenta bancaria de SHITBID. Entiendo que este pago es independiente del de la otra parte y que al confirmar se generará únicamente la factura individual de {participant.fullName}.
            </span>
          </label>

          {errorMsg && (
            <div className="rounded-xl bg-[#FEF2F2] border border-[#DC2626]/40 px-3 py-2.5 flex items-start gap-2 text-xs font-bold text-[#991B1B]">
              <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-2 flex flex-col-reverse sm:flex-row justify-end gap-2 border-t border-black/[0.06]">
            <button
              type="button"
              onClick={onCancel}
              className="h-11 px-4 rounded-xl bg-[#F2F4F6] hover:bg-[#E5E9EE] text-[#111315] text-xs font-extrabold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-11 px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-[0_6px_16px_rgba(22,163,74,0.28)]"
            >
              <CheckCircle2 className="w-4 h-4" />
              Confirmar ingreso y emitir factura
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

interface ContactReleaseConfirmModalProps {
  dossier: AdjudicationCase;
  onCancel: () => void;
  onConfirm: (simulateFailureFor: ParticipantRole | null) => void;
}

export const ContactReleaseConfirmModal: React.FC<
  ContactReleaseConfirmModalProps
> = ({ dossier, onCancel, onConfirm }) => {
  const [simulateFail, setSimulateFail] = useState<'none' | 'buyer' | 'seller'>(
    'none'
  );

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="release-modal-title"
      className="fixed inset-0 z-[95] bg-[#0B0C0E]/75 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-[0_24px_64px_rgba(0,0,0,0.36)] border border-black/10 overflow-hidden flex flex-col max-h-[92vh]">
        <div className="bg-[#0B0C0E] px-5 py-4 text-white flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold text-[#00C2D1]">
              Fase 3 · Confirmación administrativa obligatoria
            </p>
            <h3
              id="release-modal-title"
              className="text-base sm:text-lg font-extrabold leading-tight mt-0.5"
            >
              Liberar contactos y ficha del vehículo
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar confirmación"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs text-[#242B33]">
          <div className="rounded-xl bg-[#ECFDF5] border border-[#16A34A]/35 p-3 flex items-start gap-2.5 text-[#14532D]">
            <ShieldCheck className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold">
                Condición de seguridad verificada (2/2 pagos en VERDE)
              </p>
              <p className="mt-0.5">
                Comprador ({dossier.buyer.fullName}) y vendedor ({dossier.seller.fullName}) tienen sus comisiones confirmadas.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="rounded-xl bg-[#F6F8FA] border border-black/[0.06] p-3">
              <p className="font-extrabold text-[#111315]">
                1. Correo al comprador ({dossier.buyer.email})
              </p>
              <p className="text-[#4B535C] mt-1">
                Incluye nombre y teléfono del vendedor ({dossier.seller.fullName} · {dossier.seller.phone}), matrícula {dossier.vehicle.plate}, bastidor {dossier.vehicle.vin}, fotografías, datos técnicos y PDF completo de la ficha del vehículo.
              </p>
            </div>

            <div className="rounded-xl bg-[#F6F8FA] border border-black/[0.06] p-3">
              <p className="font-extrabold text-[#111315]">
                2. Correo al vendedor ({dossier.seller.email})
              </p>
              <p className="text-[#4B535C] mt-1">
                Incluye nombre y teléfono del comprador ({dossier.buyer.fullName} · {dossier.buyer.phone}), matrícula {dossier.vehicle.plate}, bastidor {dossier.vehicle.vin}, la misma ficha PDF del vehículo e instrucciones de formalización.
              </p>
            </div>
          </div>

          <p className="text-[11.5px] font-semibold text-[#5B636B]">
            Protección de datos: ningún correo incluirá el DNI completo ni el domicilio particular de las partes. Tras el envío se abrirá el plazo de 30 días naturales para completar la compraventa.
          </p>

          {/* Selector opcional de prueba de fallo y reintento sin duplicado */}
          <div className="rounded-xl bg-[#FAFBFD] border border-black/[0.08] p-3 space-y-2">
            <p className="text-[11px] font-extrabold text-[#111315]">
              Modo de simulación de entrega (prototipo)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'none', label: 'Envío correcto (2/2)' },
                  { id: 'seller', label: 'Simular fallo en vendedor (probar reintento)' },
                  { id: 'buyer', label: 'Simular fallo en comprador (probar reintento)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSimulateFail(opt.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                    simulateFail === opt.id
                      ? 'bg-[#111315] text-[#00C2D1]'
                      : 'bg-white border border-black/10 text-[#4B535C] hover:bg-[#EDF1F4]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex flex-col-reverse sm:flex-row justify-end gap-2 border-t border-black/[0.06]">
            <button
              type="button"
              onClick={onCancel}
              className="h-11 px-4 rounded-xl bg-[#F2F4F6] hover:bg-[#E5E9EE] text-[#111315] text-xs font-extrabold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() =>
                onConfirm(simulateFail === 'none' ? null : simulateFail)
              }
              className="h-11 px-5 rounded-xl bg-[#00B5C2] hover:bg-[#009AA6] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-[0_6px_18px_rgba(0,181,194,0.3)]"
            >
              <Mail className="w-4 h-4" />
              Confirmar y enviar ambos correos
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

interface EmailPreviewModalProps {
  email: SimulatedEmail;
  onClose: () => void;
  onOpenAttachment: (docType: SimulatedEmail['attachments'][number]['docType']) => void;
  onOpenReceiptPortal?: (token: string) => void;
}

export const EmailPreviewModal: React.FC<EmailPreviewModalProps> = ({
  email,
  onClose,
  onOpenAttachment,
  onOpenReceiptPortal,
}) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="email-preview-title"
      className="fixed inset-0 z-[95] bg-[#0B0C0E]/75 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-[0_24px_64px_rgba(0,0,0,0.36)] border border-black/10 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="bg-[#0B0C0E] px-5 py-4 text-white flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-[#00C2D1]">
              Vista previa de correo simulado ·{' '}
              {email.recipientRole === 'buyer' ? 'Comprador' : 'Vendedor'}
            </p>
            <h3
              id="email-preview-title"
              className="text-sm sm:text-base font-extrabold leading-snug mt-0.5"
            >
              {email.subject}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar correo"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="rounded-xl bg-[#F6F8FA] border border-black/[0.06] p-3.5 text-xs space-y-1.5">
            <div className="flex flex-wrap justify-between gap-2">
              <span>
                <strong className="text-[#111315]">De:</strong> {email.fromAddress}
              </span>
              <span className="text-[#5B636B] tabular-nums">
                {formatDateTimeEs(email.sentAt)}
              </span>
            </div>
            <div>
              <strong className="text-[#111315]">Para:</strong> {email.recipientName}{' '}
              &lt;{email.recipientEmail}&gt;
            </div>
            <div className="flex items-center gap-2 pt-1">
              <strong className="text-[#111315]">Estado:</strong>
              {email.status === 'sent' ? (
                <span className="font-extrabold text-[#15803D]">
                  Enviado correctamente
                  {email.retryCount > 0 ? ` (reintento #${email.retryCount})` : ''}
                </span>
              ) : (
                <span className="font-extrabold text-[#B91C1C]">
                  Error de entrega — {email.errorReason}
                </span>
              )}
            </div>
          </div>

          {/* Tabla resumen clave */}
          <div className="rounded-xl border border-black/[0.08] overflow-hidden">
            <div className="bg-[#111315] px-4 py-2 text-white flex items-center justify-between">
              <span className="font-logo italic font-black text-sm tracking-tight">
                SHIT<span className="text-[#00C2D1]">BID</span> AUTOSUBASTAS
              </span>
              <span className="text-[11px] font-bold text-white/70">
                Comunicación oficial simulada
              </span>
            </div>
            <div className="divide-y divide-black/[0.06] text-xs">
              {email.highlights.map((h) => (
                <div
                  key={h.label}
                  className="px-4 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5"
                >
                  <span className="text-[#5B636B] font-semibold">{h.label}</span>
                  <span className="font-extrabold text-[#111315] tabular-nums sm:text-right">
                    {h.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 text-[13px] text-[#242B33] leading-relaxed">
            {email.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>

          {email.attachments.length > 0 && (
            <div className="pt-3 border-t border-black/[0.06] space-y-2">
              <p className="text-xs font-extrabold text-[#111315]">
                Documentos adjuntos ({email.attachments.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {email.attachments.map((att) => (
                  <button
                    key={att.id}
                    type="button"
                    onClick={() => onOpenAttachment(att.docType)}
                    className="h-10 px-3.5 rounded-xl bg-[#E6F8F9] hover:bg-[#D2F3F6] border border-[#00B5C2]/40 text-[#007B85] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>{att.fileName}</span>
                    <span className="underline">Ver PDF</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {email.receiptUploadCta && (
            <div className="mt-4 rounded-2xl bg-[#0B0C0E] text-white p-5 border-2 border-[#00B5C2] space-y-3">
              <div className="space-y-1">
                <p className="text-[11px] font-black tracking-wide text-[#00C2D1] uppercase">
                  Envío seguro de comprobante en PDF
                </p>
                <h4 className="text-base sm:text-lg font-black leading-tight">
                  {email.receiptUploadCta.sectionTitle}
                </h4>
                <p className="text-xs text-white/80 leading-relaxed">
                  {email.receiptUploadCta.helperText}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenReceiptPortal?.(email.receiptUploadCta!.token);
                }}
                className="w-full sm:w-auto h-12 px-5 rounded-xl bg-[#00B5C2] hover:bg-[#00A0AC] active:scale-[0.99] text-[#0B0C0E] text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer shadow-[0_8px_22px_rgba(0,181,194,0.36)] transition-all"
              >
                <ExternalLink className="w-4 h-4" strokeWidth={2.5} />
                {email.receiptUploadCta.buttonLabel}
              </button>

              <div className="pt-2 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] text-white/65">
                <span className="inline-flex items-center gap-1.5 font-mono truncate">
                  <Lock className="w-3 h-3 text-[#00C2D1] shrink-0" />
                  {email.receiptUploadCta.secureUrlDisplay}
                </span>
                <span className="tabular-nums shrink-0">
                  Válido hasta {formatDateTimeEs(email.receiptUploadCta.expiresAt)}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-[#FAFBFD] border-t border-black/[0.06] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-5 rounded-xl bg-[#111315] hover:bg-[#23272B] text-white text-xs font-extrabold cursor-pointer"
          >
            Cerrar vista previa
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

interface DocumentPreviewModalProps {
  dossier: AdjudicationCase;
  folderSummary: AccountingFolderSummary;
  doc: Exclude<VisualDocumentModalState, null>;
  onClose: () => void;
  onLogPrintOrDownload: (actionLabel: string) => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  dossier,
  folderSummary,
  doc,
  onClose,
  onLogPrintOrDownload,
}) => {
  const [actionToast, setActionToast] = useState<string | null>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  if (typeof document === 'undefined') return null;

  const docTitle =
    doc.kind === 'vehicle_sheet_pdf'
      ? `Ficha completa del vehículo adjudicado — ${dossier.id}`
      : doc.kind === 'invoice'
        ? `Factura de comisión (${doc.role === 'buyer' ? 'Comprador' : 'Vendedor'})`
        : doc.kind === 'receipt'
          ? `Justificante bancario (${doc.role === 'buyer' ? 'Comprador' : 'Vendedor'})`
          : doc.kind === 'rectifying_invoice'
            ? `Factura rectificativa ${doc.refund.rectifyingInvoiceNumber ?? doc.refund.id}`
            : doc.kind === 'cover_index'
              ? `Portada e índice del Archivo Contable — ${dossier.id}`
              : `Expediente Contable Completo — ${dossier.id}`;

  const handlePrint = () => {
    onLogPrintOrDownload(`Impresión iniciada: ${docTitle}`);
    setActionToast('Abriendo diálogo de impresión del navegador...');
    window.setTimeout(() => {
      window.print();
    }, 120);
  };

  const downloadRealReceiptPdf = (upload: BankReceiptUpload) => {
    const a = document.createElement('a');
    a.href = upload.pdfDataUrl;
    a.download = upload.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onLogPrintOrDownload(`Descarga de justificante PDF: ${upload.fileName}`);
    setActionToast(`Descargado el justificante PDF real: ${upload.fileName}`);
  };

  const handleDownloadSnapshot = () => {
    if (doc.kind === 'receipt') {
      const targetParty = doc.role === 'buyer' ? dossier.buyer : dossier.seller;
      const latestUpload = targetParty.receiptUploads[0];
      if (latestUpload) {
        downloadRealReceiptPdf(latestUpload);
        return;
      }
    }

    const plainLines = [
      `SHITBID AUTOSUBASTAS — ${docTitle}`,
      `Expediente: ${dossier.id} | Subasta: ${dossier.auctionId}`,
      `Vehículo: ${dossier.vehicle.title} | Matrícula: ${dossier.vehicle.plate} | Bastidor: ${dossier.vehicle.vin}`,
      `Precio final adjudicado: ${formatEur(dossier.finalPrice)} | Fecha cierre: ${formatDateTimeEs(dossier.awardedAt)}`,
      `Comprador: ${dossier.buyer.fullName} | Comisión: ${formatEur(dossier.buyer.commissionAmount)} | Concepto: ${dossier.buyer.bankConcept} | Estado: ${dossier.buyer.paymentStatus === 'confirmed' ? 'CONFIRMADO' : 'PENDIENTE'}`,
      `Vendedor: ${dossier.seller.fullName} | Comisión: ${formatEur(dossier.seller.commissionAmount)} | Concepto: ${dossier.seller.bankConcept} | Estado: ${dossier.seller.paymentStatus === 'confirmed' ? 'CONFIRMADO' : 'PENDIENTE'}`,
      `Estado documental: ${folderSummary.isDocumentallyComplete ? 'COMPLETO' : `INCOMPLETO (${folderSummary.pendingTitles.length} pendiente(s))`}`,
      '',
      'ÍNDICE DOCUMENTAL:',
      ...folderSummary.items.map(
        (it) =>
          `${it.order}. ${it.title} — [${it.status.toUpperCase()}] ${it.documentRef ? `(${it.documentRef})` : ''}`
      ),
    ].join('\n');

    const blob = new Blob([plainLines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${dossier.id}_${doc.kind}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    onLogPrintOrDownload(`Descarga generada: ${dossier.id}_${doc.kind}.txt`);
    setActionToast('Documento descargado correctamente (copia demostrativa).');
  };

  const renderInvoiceBody = (role: ParticipantRole) => {
    const p = role === 'buyer' ? dossier.buyer : dossier.seller;
    const inv = p.invoice;
    if (!inv) {
      return (
        <p className="text-sm font-bold text-[#991B1B]">
          Factura todavía no emitida (pago pendiente de confirmación).
        </p>
      );
    }
    return (
      <div className="space-y-5 text-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b-2 border-[#0B0C0E]">
          <div>
            <p className="font-logo italic font-black text-xl tracking-tight text-[#0B0C0E]">
              SHIT<span className="text-[#00B5C2]">BID</span> AUTOSUBASTAS
            </p>
            <p className="text-[#5B636B] mt-1">
              SHITBID AUTOSUBASTAS S.L. · NIF B-00000000 (DEMO)
              <br />
              Documento simulado de facturación por servicio de intermediación
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-[11px] font-bold text-[#008C97]">
              FACTURA ORIGINAL (INMUTABLE)
            </p>
            <p className="text-lg font-black text-[#111315] font-mono">
              {inv.invoiceNumber}
            </p>
            <p className="text-[#5B636B] tabular-nums">
              Fecha emisión: {formatDateOnlyEs(inv.issuedAt)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-xl bg-[#F6F8FA]">
            <p className="text-[11px] font-bold text-[#5B636B]">Destinatario</p>
            <p className="text-sm font-extrabold text-[#111315] mt-0.5">
              {inv.recipientName}
            </p>
            <p className="text-[#4B535C]">
              Rol: {role === 'buyer' ? 'Comprador adjudicatario' : 'Vendedor'}
            </p>
            <p className="text-[#4B535C]">Correo envío: {inv.sentToEmail}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F6F8FA]">
            <p className="text-[11px] font-bold text-[#5B636B]">
              Vinculación bancaria
            </p>
            <p className="font-bold text-[#111315] mt-0.5">
              Expediente: {dossier.id}
            </p>
            <p className="text-[#4B535C] font-mono">
              Concepto: {inv.bankConcept}
            </p>
            <p className="text-[#4B535C] font-mono">
              Ref. transferencia: {inv.bankReference} ({inv.paymentDate})
            </p>
          </div>
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-black/15 text-[11px] text-[#5B636B]">
              <th className="py-2 font-bold">Concepto del servicio</th>
              <th className="py-2 font-bold text-right">Base</th>
              <th className="py-2 font-bold text-right">IVA (21 %)</th>
              <th className="py-2 font-bold text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-black/[0.06]">
              <td className="py-3 pr-3 font-semibold text-[#111315]">
                {inv.conceptDescription}
              </td>
              <td className="py-3 text-right tabular-nums">
                {formatEur(inv.taxBase)}
              </td>
              <td className="py-3 text-right tabular-nums">
                {formatEur(inv.vatAmount)}
              </td>
              <td className="py-3 text-right font-black text-[#111315] tabular-nums">
                {formatEur(inv.amountTotal)}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="rounded-xl bg-[#E6F8F9] border border-[#00B5C2]/35 p-3 text-[11.5px] font-semibold text-[#005B63]">
          Diferenciación contable: esta factura acredita el servicio de intermediación prestado por SHITBID AUTOSUBASTAS. El justificante bancario adjunto en el expediente acredita de forma independiente la transferencia efectuada por el cliente.
        </div>
      </div>
    );
  };

  const renderReceiptBody = (role: ParticipantRole) => {
    const p = role === 'buyer' ? dossier.buyer : dossier.seller;
    const conf = p.paymentConfirmation;
    const latestUpload = p.receiptUploads[0] ?? null;

    if (!conf && !latestUpload) {
      return (
        <p className="text-sm font-bold text-[#991B1B]">
          Justificante bancario todavía no recibido ni registrado.
        </p>
      );
    }

    return (
      <div className="space-y-5 text-xs">
        {/* Cabecera diferenciando claramente estado documental vs estado bancario */}
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-black/10">
          <div className="min-w-0">
            <p
              className={`text-[11px] font-black ${
                conf ? 'text-[#15803D]' : 'text-[#C2410C]'
              }`}
            >
              {conf
                ? 'INGRESO BANCARIO VERIFICADO Y CONFIRMADO (VERDE)'
                : 'JUSTIFICANTE PDF RECIBIDO · PENDIENTE DE CONFIRMACIÓN BANCARIA (NARANJA)'}
            </p>
            <h4 className="text-base font-extrabold text-[#111315] break-all mt-0.5">
              {latestUpload?.fileName ?? conf?.receiptFileName}
            </h4>
          </div>
          <span
            className={`text-lg font-black tabular-nums ${
              conf ? 'text-[#15803D]' : 'text-[#C2410C]'
            }`}
          >
            {formatEur(conf ? conf.amountReceived : p.commissionAmount)}
          </span>
        </div>

        {/* Documento PDF recibido automáticamente vía enlace seguro */}
        {latestUpload && (
          <div className="space-y-3">
            <div className="rounded-xl bg-[#FAFBFD] border border-black/[0.08] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-extrabold text-[#111315]">
                  PDF recibido automáticamente (v{latestUpload.version})
                </p>
                <button
                  type="button"
                  onClick={() => downloadRealReceiptPdf(latestUpload)}
                  className="h-8 px-3 rounded-lg bg-[#00B5C2] hover:bg-[#009AA6] text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Descargar PDF real
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px]">
                <div>
                  <span className="text-[#5B636B] block">Recibido el</span>
                  <strong className="text-[#111315] tabular-nums">
                    {formatDateTimeEs(latestUpload.receivedAt)}
                  </strong>
                </div>
                <div>
                  <span className="text-[#5B636B] block">Tamaño y huella digital</span>
                  <strong className="font-mono text-[#111315]">
                    {formatFileSize(latestUpload.sizeBytes)} · {latestUpload.contentHash}
                  </strong>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[#5B636B] block">Almacenamiento privado vinculado</span>
                  <strong className="font-mono text-[#111315] break-all">
                    {latestUpload.privateStoragePath}
                  </strong>
                </div>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-[11px] font-bold text-[#15803D]">
                <span>✓ Cabecera %PDF real</span>
                <span>✓ Tamaño válido</span>
                <span>✓ Integridad estructural</span>
                <span>✓ Sin scripts activos</span>
                <span>✓ Sin duplicados</span>
              </div>
            </div>

            {/* Vista previa aislada del PDF */}
            <div className="rounded-xl border border-black/10 overflow-hidden bg-[#F4F6F8]">
              {latestUpload.pdfDataUrl ? (
                <iframe
                  src={latestUpload.pdfDataUrl}
                  sandbox=""
                  title={`Vista previa de ${latestUpload.fileName}`}
                  className="w-full h-[320px] bg-white"
                />
              ) : (
                <div className="p-5 text-center text-xs text-[#7C2D12] bg-[#FFF7ED]">
                  Los bytes de este PDF superaron la cuota de almacenamiento local del navegador tras recargar la sesión. En producción los documentos se custodian en almacenamiento privado en servidor.
                </div>
              )}
              <div className="px-3 py-2 bg-[#F6F8FA] border-t border-black/[0.08] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5B636B]">
                <span>
                  Vista previa en contenedor aislado (sandbox). Si tu navegador bloquea el visor integrado, descárgalo directamente.
                </span>
                {latestUpload.pdfDataUrl && (
                  <button
                    type="button"
                    onClick={() => downloadRealReceiptPdf(latestUpload)}
                    className="font-extrabold text-[#008C97] hover:underline cursor-pointer"
                  >
                    Descargar {latestUpload.fileName}
                  </button>
                )}
              </div>
            </div>

            {/* Versiones preservadas sin sobrescritura */}
            {p.receiptUploads.length > 1 && (
              <div className="rounded-xl border border-black/[0.08] p-3 space-y-2">
                <p className="font-extrabold text-[#111315]">
                  Historial de versiones conservadas ({p.receiptUploads.length} archivos · nunca sobrescritos)
                </p>
                <div className="divide-y divide-black/[0.06]">
                  {p.receiptUploads.map((item) => (
                    <div
                      key={item.id}
                      className="py-2 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-[#111315]">
                          v{item.version} · {item.fileName}
                        </span>
                        <span className="block text-[11px] text-[#5B636B] tabular-nums">
                          {formatDateTimeEs(item.receivedAt)} · {formatFileSize(item.sizeBytes)} · Hash {item.contentHash}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadRealReceiptPdf(item)}
                        className="h-7 px-2.5 rounded-lg bg-[#F2F4F6] hover:bg-[#E5E9EE] text-[#111315] text-[11px] font-bold cursor-pointer"
                      >
                        Descargar v{item.version}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Datos bancarios y de verificación administrativa */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-[#F6F8FA] space-y-1">
            <p className="text-[#5B636B]">Ordenante</p>
            <p className="font-extrabold text-[#111315]">{p.fullName}</p>
            <p className="text-[#4B535C]">
              Rol: {role === 'buyer' ? 'Comprador' : 'Vendedor'}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#F6F8FA] space-y-1">
            <p className="text-[#5B636B]">Cuenta destino SHITBID</p>
            <p className="font-extrabold text-[#111315]">
              {SHITBID_DEMO_BANK.beneficiary}
            </p>
            <p className="font-mono text-[#4B535C]">{SHITBID_DEMO_BANK.iban}</p>
          </div>
          <div className="p-3 rounded-xl bg-[#F6F8FA] space-y-1">
            <p className="text-[#5B636B]">Concepto bancario / Referencia</p>
            <p className="font-mono font-extrabold text-[#111315]">
              {p.bankConcept}
            </p>
            <p className="font-mono text-[#4B535C]">
              {conf ? conf.bankReference : 'Pendiente de conciliación bancaria'}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#F6F8FA] space-y-1">
            <p className="text-[#5B636B]">Verificación administrativa</p>
            <p className="font-extrabold text-[#111315]">
              {conf ? conf.verifiedBy : 'Pendiente de comprobación bancaria'}
            </p>
            <p className="text-[#4B535C] tabular-nums">
              {conf
                ? `Recepción: ${conf.receivedDate} · Confirmado: ${formatDateTimeEs(conf.confirmedAt)}`
                : 'Recibir el PDF no confirma automáticamente el abono en banco.'}
            </p>
          </div>
        </div>

        {conf?.receiptNotes && (
          <div className="p-3 rounded-xl bg-[#FAFBFD] border border-black/[0.06]">
            <p className="text-[11px] font-bold text-[#5B636B]">
              Notas de comprobación bancaria
            </p>
            <p className="mt-1 text-[#111315]">{conf.receiptNotes}</p>
          </div>
        )}
      </div>
    );
  };

  const renderVehicleSheetBody = () => (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b-2 border-[#0B0C0E]">
        <div>
          <p className="font-logo italic font-black text-xl text-[#0B0C0E]">
            SHIT<span className="text-[#00B5C2]">BID</span> AUTOSUBASTAS
          </p>
          <p className="text-[#5B636B] font-semibold">
            Copia documental PDF de la ficha del vehículo adjudicado
          </p>
        </div>
        <div className="sm:text-right">
          <p className="font-extrabold text-[#111315]">
            Expediente {dossier.id} · Subasta {dossier.auctionId}
          </p>
          <p className="text-[#008C97] font-black text-base tabular-nums">
            Adjudicado en {formatEur(dossier.finalPrice)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
        <div className="sm:col-span-2 space-y-2">
          <img
            src={dossier.vehicle.mainPhotoUrl}
            alt={dossier.vehicle.title}
            referrerPolicy="no-referrer"
            className="w-full aspect-[4/3] object-cover rounded-xl border border-black/10"
          />
          <div className="grid grid-cols-3 gap-1.5">
            {dossier.vehicle.photos.map((ph) => (
              <img
                key={ph.id}
                src={ph.url}
                alt={ph.caption}
                referrerPolicy="no-referrer"
                className="w-full aspect-[4/3] object-cover rounded-lg border border-black/10"
              />
            ))}
          </div>
        </div>

        <div className="sm:col-span-3 space-y-2.5">
          <h4 className="text-lg font-black text-[#111315]">
            {dossier.vehicle.title}
          </h4>
          <div className="grid grid-cols-2 gap-2">
            {[
              ['Matrícula', dossier.vehicle.plate],
              ['Bastidor (VIN)', dossier.vehicle.vin],
              ['Año / Categoría', `${dossier.vehicle.year} · ${dossier.vehicle.categoryLabel}`],
              ['Kilometraje', `${dossier.vehicle.mileageKm.toLocaleString('es-ES')} km`],
              ['Motor / Potencia', `${dossier.vehicle.displacementCc} cc · ${dossier.vehicle.powerHp} CV`],
              ['Combustible / Cambio', `${dossier.vehicle.fuel} · ${dossier.vehicle.transmission}`],
              ['Ubicación', dossier.vehicle.location],
              ['ITV', dossier.vehicle.itvStatus],
            ].map(([k, v]) => (
              <div key={k} className="p-2 rounded-lg bg-[#F6F8FA]">
                <span className="block text-[10.5px] font-bold text-[#5B636B]">
                  {k}
                </span>
                <span className="font-extrabold text-[#111315] tabular-nums">
                  {v}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-[#F6F8FA] space-y-1">
        <p className="font-extrabold text-[#111315]">Documentación declarada</p>
        <p className="text-[#3A434D]">{dossier.vehicle.documentationSummary}</p>
      </div>

      <div className="p-3 rounded-xl bg-[#F6F8FA] space-y-1">
        <p className="font-extrabold text-[#111315]">Descripción del vehículo</p>
        <p className="text-[#3A434D] leading-relaxed">{dossier.vehicle.description}</p>
      </div>

      <div className="p-3 rounded-xl bg-[#FFF7ED] border border-[#F59E0B]/40 space-y-1">
        <p className="font-extrabold text-[#9A3412]">Defectos conocidos declarados</p>
        <p className="text-[#7C2D12] leading-relaxed">{dossier.vehicle.knownDefects}</p>
      </div>
    </div>
  );

  const renderCoverAndIndex = (includeFullPack: boolean) => (
    <div className="space-y-5 text-xs">
      <div className="rounded-xl bg-[#0B0C0E] text-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-logo italic font-black text-xl">
            SHIT<span className="text-[#00C2D1]">BID</span> AUTOSUBASTAS
          </span>
          <span className="font-mono text-xs font-bold text-[#00C2D1]">
            ARCHIVO CONTABLE · {dossier.id}
          </span>
        </div>
        <h4 className="text-lg font-extrabold">
          {includeFullPack
            ? 'Expediente Contable Completo de Adjudicación'
            : 'Portada e Índice Documental del Expediente'}
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/15">
          <div>
            <span className="text-white/60 block">Vehículo</span>
            <span className="font-extrabold">{dossier.vehicle.title}</span>
          </div>
          <div>
            <span className="text-white/60 block">Matrícula / VIN</span>
            <span className="font-mono font-bold">
              {dossier.vehicle.plate} · {dossier.vehicle.vin}
            </span>
          </div>
          <div>
            <span className="text-white/60 block">Precio adjudicación</span>
            <span className="font-black text-[#00C2D1] tabular-nums">
              {formatEur(dossier.finalPrice)}
            </span>
          </div>
          <div>
            <span className="text-white/60 block">Estado documental</span>
            <span
              className={`font-extrabold ${
                folderSummary.isDocumentallyComplete
                  ? 'text-[#4ADE80]'
                  : 'text-[#FBBF24]'
              }`}
            >
              {folderSummary.isDocumentallyComplete
                ? 'Completo'
                : `Incompleto (${folderSummary.pendingTitles.length} pend.)`}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-[#F6F8FA]">
          <p className="text-[#5B636B] font-bold">Comprador</p>
          <p className="font-extrabold text-[#111315]">{dossier.buyer.fullName}</p>
          <p className="text-[#4B535C]">
            Comisión: {formatEur(dossier.buyer.commissionAmount)} · Concepto{' '}
            <span className="font-mono">{dossier.buyer.bankConcept}</span>
          </p>
        </div>
        <div className="p-3 rounded-xl bg-[#F6F8FA]">
          <p className="text-[#5B636B] font-bold">Vendedor</p>
          <p className="font-extrabold text-[#111315]">{dossier.seller.fullName}</p>
          <p className="text-[#4B535C]">
            Comisión: {formatEur(dossier.seller.commissionAmount)} · Concepto{' '}
            <span className="font-mono">{dossier.seller.bankConcept}</span>
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="font-extrabold text-[#111315] text-sm">
          Índice de la carpeta digital ({folderSummary.completedRequiredCount}/
          {folderSummary.totalRequiredCount} documentos obligatorios completos)
        </p>
        <div className="divide-y divide-black/[0.06] border border-black/[0.08] rounded-xl overflow-hidden">
          {folderSummary.items.map((item) => (
            <div
              key={item.id}
              className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white"
            >
              <div className="min-w-0">
                <p className="font-bold text-[#111315]">
                  {item.order}. {item.title}
                </p>
                <p className="text-[11px] text-[#5B636B]">{item.description}</p>
              </div>
              <span
                className={`text-[11px] font-extrabold whitespace-nowrap shrink-0 ${
                  item.status === 'completo'
                    ? 'text-[#15803D]'
                    : item.status === 'no_aplica'
                      ? 'text-[#5B636B]'
                      : 'text-[#B91C1C]'
                }`}
              >
                {item.status === 'completo'
                  ? 'Completo'
                  : item.status === 'no_aplica'
                    ? 'Sin incidencias'
                    : 'Pendiente'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {includeFullPack && (
        <div className="space-y-6 pt-4 border-t-2 border-dashed border-black/15">
          {dossier.buyer.invoice && (
            <div className="pt-2">{renderInvoiceBody('buyer')}</div>
          )}
          {dossier.seller.invoice && (
            <div className="pt-4 border-t border-black/10">
              {renderInvoiceBody('seller')}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-preview-title"
      className="fixed inset-0 z-[96] bg-[#0B0C0E]/75 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-3xl rounded-2xl bg-white shadow-[0_24px_64px_rgba(0,0,0,0.4)] border border-black/10 overflow-hidden flex flex-col max-h-[92vh]">
        <div className="bg-[#0B0C0E] px-5 py-3.5 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-5 h-5 text-[#00C2D1] shrink-0" />
            <h3
              id="doc-preview-title"
              className="text-sm sm:text-base font-extrabold truncate"
            >
              {docTitle}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="h-9 px-3 rounded-lg bg-[#00B5C2] hover:bg-[#009AA6] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir
            </button>
            <button
              type="button"
              onClick={handleDownloadSnapshot}
              className="h-9 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#00C2D1]" />
              Descargar
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar documento"
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {actionToast && (
          <div className="px-5 py-2 bg-[#ECFDF5] border-b border-[#16A34A]/25 text-xs font-bold text-[#14532D] flex items-center justify-between gap-2">
            <span>{actionToast}</span>
            <button
              type="button"
              onClick={() => setActionToast(null)}
              className="text-[#15803D] font-extrabold cursor-pointer"
            >
              OK
            </button>
          </div>
        )}

        <div className="p-5 sm:p-6 overflow-y-auto bg-white">
          {doc.kind === 'vehicle_sheet_pdf' && renderVehicleSheetBody()}
          {doc.kind === 'invoice' && renderInvoiceBody(doc.role)}
          {doc.kind === 'receipt' && renderReceiptBody(doc.role)}
          {doc.kind === 'cover_index' && renderCoverAndIndex(false)}
          {doc.kind === 'full_dossier' && renderCoverAndIndex(true)}
          {doc.kind === 'rectifying_invoice' && (
            <div className="space-y-4 text-xs">
              <div className="pb-3 border-b-2 border-[#0B0C0E] flex flex-wrap justify-between gap-2">
                <div>
                  <p className="font-logo italic font-black text-xl text-[#0B0C0E]">
                    SHIT<span className="text-[#00B5C2]">BID</span> AUTOSUBASTAS
                  </p>
                  <p className="text-[#5B636B]">
                    Factura rectificativa vinculada (la factura original se conserva íntegra)
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="font-mono font-black text-base text-[#B91C1C]">
                    {doc.refund.rectifyingInvoiceNumber ?? doc.refund.id}
                  </p>
                  <p className="text-[#5B636B]">
                    Factura original vinculada:{' '}
                    <strong className="font-mono text-[#111315]">
                      {doc.refund.originalInvoiceNumber}
                    </strong>
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[#F6F8FA]">
                  <p className="text-[#5B636B]">Beneficiario</p>
                  <p className="font-extrabold text-[#111315]">
                    {doc.refund.beneficiaryName} (
                    {doc.refund.role === 'buyer' ? 'Comprador' : 'Vendedor'})
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#F6F8FA]">
                  <p className="text-[#5B636B]">Importe rectificado / devuelto</p>
                  <p className="font-black text-[#B91C1C] text-base tabular-nums">
                    -{formatEur(doc.refund.amount)}
                  </p>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#DC2626]/25 text-[#7F1D1D]">
                <strong>Motivo:</strong> {doc.refund.reason} ·{' '}
                <strong>Ref. transferencia devolución:</strong>{' '}
                <span className="font-mono">{doc.refund.refundBankReference}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
