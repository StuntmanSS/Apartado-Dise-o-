import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  FileText,
  FolderOpen,
  History,
  Printer,
  Receipt,
  RotateCcw,
  Scale,
} from 'lucide-react';
import {
  AccountingFolderSummary,
  AdjudicationCase,
  BankReconciliationEntry,
  ParticipantRole,
  ReconciliationStatus,
  RefundStatus,
} from '../../types/adjudication';
import {
  formatDateOnlyEs,
  formatDateTimeEs,
  formatEur,
  RegisterRefundInput,
} from '../../utils/adjudicationEngine';
import { VisualDocumentModalState } from './AdjudicationModals';

interface BillingSectionProps {
  dossier: AdjudicationCase;
  onOpenDoc: (doc: Exclude<VisualDocumentModalState, null>) => void;
  onLogArchiveAction?: (actionLabel: string, docTitle: string) => void;
}

function triggerDirectPdfDownload(pdfDataUrl: string, fileName: string) {
  if (!pdfDataUrl) return;
  const a = document.createElement('a');
  a.href = pdfDataUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export const EconomicDocumentationSection: React.FC<BillingSectionProps> = ({
  dossier,
  onOpenDoc,
  onLogArchiveAction,
}) => {
  const renderPartyBilling = (role: ParticipantRole) => {
    const p = role === 'buyer' ? dossier.buyer : dossier.seller;
    const isBuyer = role === 'buyer';
    const confirmed = p.paymentStatus === 'confirmed' && p.paymentConfirmation;
    const latestReceipt = p.receiptUploads[0] ?? null;
    const hasReceipt = Boolean(latestReceipt || confirmed);
    const inv = p.invoice;

    return (
      <div className="bg-white rounded-2xl border border-black/[0.08] p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-black/[0.06]">
          <div>
            <p className="text-xs font-extrabold text-[#008C97]">
              {isBuyer ? 'Facturación del comprador' : 'Facturación del vendedor'}
            </p>
            <h4 className="text-base font-extrabold text-[#111315] mt-0.5">
              {p.fullName}
            </h4>
          </div>
          <span
            className={`text-xs font-extrabold whitespace-nowrap ${
              inv
                ? 'text-[#15803D]'
                : latestReceipt
                  ? 'text-[#C2410C]'
                  : 'text-[#B91C1C]'
            }`}
          >
            {inv
              ? 'Factura emitida y enviada'
              : latestReceipt
                ? 'PDF recibido · Pendiente banco'
                : 'Pendiente de cobro'}
          </span>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
          <div>
            <dt className="text-[#5B636B]">Importe pagado</dt>
            <dd className="font-extrabold text-[#111315] tabular-nums mt-0.5">
              {confirmed ? formatEur(confirmed.amountReceived) : 'Pendiente (0 €)'}
            </dd>
          </div>
          <div>
            <dt className="text-[#5B636B]">Concepto bancario</dt>
            <dd className="font-mono font-bold text-[#111315] mt-0.5">
              {p.bankConcept}
            </dd>
          </div>
          <div>
            <dt className="text-[#5B636B]">Fecha de ingreso</dt>
            <dd className="font-bold text-[#111315] tabular-nums mt-0.5">
              {confirmed ? confirmed.receivedDate : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[#5B636B]">Referencia de transferencia</dt>
            <dd className="font-mono font-bold text-[#111315] mt-0.5">
              {confirmed ? confirmed.bankReference : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[#5B636B]">Número de factura</dt>
            <dd className="font-mono font-extrabold text-[#111315] mt-0.5">
              {inv ? inv.invoiceNumber : 'Sin emitir'}
            </dd>
          </div>
          <div>
            <dt className="text-[#5B636B]">Fecha de emisión</dt>
            <dd className="font-bold text-[#111315] tabular-nums mt-0.5">
              {inv ? formatDateOnlyEs(inv.issuedAt) : '—'}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[#5B636B]">Justificante PDF recibido</dt>
            <dd className="font-bold text-[#111315] mt-0.5">
              {latestReceipt ? (
                <span>
                  <span className="font-mono">{latestReceipt.fileName}</span>{' '}
                  <span className="text-[#5B636B] font-normal tabular-nums">
                    (v{latestReceipt.version} · {formatDateTimeEs(latestReceipt.receivedAt)})
                  </span>
                </span>
              ) : (
                'Sin justificante PDF recibido'
              )}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[#5B636B]">Correo de envío de factura</dt>
            <dd className="font-bold text-[#111315] mt-0.5">
              {inv ? inv.sentToEmail : p.email}
            </dd>
          </div>
        </dl>

        <div className="pt-3 border-t border-black/[0.06] flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!inv}
            onClick={() => onOpenDoc({ kind: 'invoice', role })}
            className={`h-10 px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              inv
                ? 'bg-[#111315] hover:bg-[#23272B] text-white cursor-pointer'
                : 'bg-[#EEF1F4] text-[#8B949E] cursor-not-allowed'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-[#00C2D1]" />
            Ver PDF de factura
          </button>

          <button
            type="button"
            disabled={!hasReceipt}
            onClick={() => onOpenDoc({ kind: 'receipt', role })}
            className={`h-10 px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap border ${
              hasReceipt
                ? 'bg-white hover:bg-[#F4F6F8] border-black/15 text-[#111315] cursor-pointer'
                : 'bg-[#F8FAFC] border-black/[0.06] text-[#9AA2AA] cursor-not-allowed'
            }`}
          >
            <Receipt
              className={`w-3.5 h-3.5 ${
                confirmed ? 'text-[#16A34A]' : 'text-[#F97316]'
              }`}
            />
            Ver justificante bancario
          </button>

          {latestReceipt && latestReceipt.pdfDataUrl && (
            <button
              type="button"
              onClick={() => {
                triggerDirectPdfDownload(
                  latestReceipt.pdfDataUrl,
                  latestReceipt.fileName
                );
                onLogArchiveAction?.(
                  'Descarga directa de justificante PDF',
                  latestReceipt.fileName
                );
              }}
              className="h-10 px-3.5 rounded-xl bg-[#E6F8F9] hover:bg-[#D2F3F6] border border-[#00B5C2]/35 text-[#007B85] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Descargar PDF
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-[#111315]">
            DOCUMENTACIÓN ECONÓMICA
          </h3>
          <p className="text-xs text-[#5B636B]">
            Facturación individual por comisión cobrada (la factura acredita el servicio de SHITBID y el justificante acredita la transferencia bancaria).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {renderPartyBilling('buyer')}
        {renderPartyBilling('seller')}
      </div>
    </div>
  );
};

interface RefundsSectionProps {
  dossier: AdjudicationCase;
  adminName: string;
  onRegisterRefund: (input: RegisterRefundInput) => string | null;
  onOpenDoc: (doc: Exclude<VisualDocumentModalState, null>) => void;
}

export const RefundsAndRectificationsSection: React.FC<RefundsSectionProps> = ({
  dossier,
  adminName,
  onRegisterRefund,
  onOpenDoc,
}) => {
  const todayIso = new Date().toISOString().slice(0, 10);
  const compactDate = todayIso.replace(/-/g, '');
  const [role, setRole] = useState<ParticipantRole>('buyer');
  const [reason, setReason] = useState(
    'Devolución acordada por incidencia administrativa documentada'
  );
  const [amountStr, setAmountStr] = useState(
    String(dossier.buyer.commissionAmount)
  );
  const [date, setDate] = useState(todayIso);
  const [refundBankRef, setRefundBankRef] = useState(
    `DEV-${dossier.id}-${compactDate}-${String(dossier.refunds.length + 1).padStart(2, '0')}`
  );
  const [status, setStatus] = useState<RefundStatus>('completado');
  const [issueRectifying, setIssueRectifying] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const selectedParticipant = role === 'buyer' ? dossier.buyer : dossier.seller;
  const hasOriginalInvoice = Boolean(selectedParticipant.invoice);
  const alreadyRefunded = dossier.refunds
    .filter((r) => r.role === role)
    .reduce((acc, r) => acc + r.amount, 0);
  const remainingRefundable = selectedParticipant.invoice
    ? Math.max(0, Math.round((selectedParticipant.invoice.amountTotal - alreadyRefunded) * 100) / 100)
    : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = onRegisterRefund({
      role,
      reason,
      amount: Number(amountStr.replace(',', '.')),
      date,
      refundBankReference: refundBankRef,
      status,
      issueRectifyingInvoice: issueRectifying,
      recordedBy: adminName,
    });
    if (err) {
      setFeedback({ type: 'err', text: err });
    } else {
      setFeedback({
        type: 'ok',
        text: 'Devolución registrada manteniendo íntegra la factura original y vinculando su rectificativa.',
      });
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-extrabold text-[#111315]">
          DEVOLUCIONES Y REEMBOLSOS
        </h3>
        <p className="text-xs text-[#5B636B]">
          La factura original nunca desaparece ni se sobrescribe; cuando procede, se emite una factura rectificativa vinculada.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Formulario de registro */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 bg-white rounded-2xl border border-black/[0.08] p-4 space-y-3"
        >
          <p className="text-xs font-extrabold text-[#111315]">
            Registrar devolución o rectificación
          </p>
          {hasOriginalInvoice && (
            <p className="text-[11px] font-semibold text-[#5B636B] tabular-nums">
              Facturado: <strong>{formatEur(selectedParticipant.invoice!.amountTotal)}</strong> · Ya devuelto:{' '}
              <strong>{formatEur(alreadyRefunded)}</strong> · Disponible:{' '}
              <strong className={remainingRefundable > 0 ? 'text-[#007B85]' : 'text-[#B91C1C]'}>
                {formatEur(remainingRefundable)}
              </strong>
            </p>
          )}

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F2F4F6]">
            {(
              [
                { id: 'buyer', label: 'Comprador' },
                { id: 'seller', label: 'Vendedor' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setRole(opt.id);
                  setFeedback(null);
                }}
                className={`h-9 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                  role === opt.id
                    ? 'bg-[#111315] text-white'
                    : 'text-[#525A62] hover:text-[#111315]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="p-2.5 rounded-xl bg-[#F6F8FA] text-xs space-y-0.5">
            <p className="font-bold text-[#111315]">
              Beneficiario: {selectedParticipant.fullName}
            </p>
            <p className="text-[#5B636B]">
              Factura original:{' '}
              <strong className="font-mono text-[#111315]">
                {selectedParticipant.invoice?.invoiceNumber ?? 'Aún no emitida'}
              </strong>
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-[#111315] mb-1">
              Motivo de la devolución
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-[#F6F8FA] border border-black/15 text-xs font-medium text-[#111315]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-extrabold text-[#111315] mb-1">
                Importe (€)
              </label>
              <input
                type="text"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/15 text-xs font-extrabold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold text-[#111315] mb-1">
                Fecha
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/15 text-xs font-bold tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-extrabold text-[#111315] mb-1">
                Ref. transferencia devolución
              </label>
              <input
                type="text"
                value={refundBankRef}
                onChange={(e) => setRefundBankRef(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/15 text-xs font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold text-[#111315] mb-1">
                Estado del reembolso
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as RefundStatus)}
                className="w-full h-10 px-3 rounded-xl bg-[#F6F8FA] border border-black/15 text-xs font-bold"
              >
                <option value="solicitado">Solicitado</option>
                <option value="tramitado">Tramitado</option>
                <option value="completado">Completado</option>
              </select>
            </div>
          </div>

          <label className="flex items-start gap-2 text-xs text-[#242B33] cursor-pointer">
            <input
              type="checkbox"
              checked={issueRectifying}
              onChange={(e) => setIssueRectifying(e.target.checked)}
              className="mt-0.5 accent-[#00B5C2]"
            />
            <span className="font-semibold">
              Emitir factura rectificativa vinculada (mantiene la factura original intacta)
            </span>
          </label>

          {feedback && (
            <div
              className={`rounded-xl px-3 py-2 text-xs font-bold ${
                feedback.type === 'ok'
                  ? 'bg-[#ECFDF5] text-[#14532D] border border-[#16A34A]/30'
                  : 'bg-[#FEF2F2] text-[#991B1B] border border-[#DC2626]/30'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <button
            type="submit"
            disabled={!hasOriginalInvoice}
            className={`w-full h-10 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors ${
              hasOriginalInvoice
                ? 'bg-[#111315] hover:bg-[#23272B] text-white cursor-pointer'
                : 'bg-[#E5E9EE] text-[#8B949E] cursor-not-allowed'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#00C2D1]" />
            Registrar reembolso
          </button>
        </form>

        {/* Historial de devoluciones */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-black/[0.08] p-4 space-y-3">
          <p className="text-xs font-extrabold text-[#111315]">
            Historial de devoluciones y rectificaciones ({dossier.refunds.length})
          </p>

          {dossier.refunds.length === 0 ? (
            <div className="rounded-xl bg-[#F6F8FA] p-6 text-center text-xs text-[#5B636B]">
              No hay devoluciones ni facturas rectificativas registradas en el expediente {dossier.id}.
            </div>
          ) : (
            <div className="divide-y divide-black/[0.06]">
              {dossier.refunds.map((ref) => (
                <div key={ref.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-extrabold text-[#111315]">
                      {ref.beneficiaryName} ·{' '}
                      {ref.role === 'buyer' ? 'Comprador' : 'Vendedor'}
                    </span>
                    <span className="font-black text-[#B91C1C] tabular-nums">
                      -{formatEur(ref.amount)} · {ref.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-[#4B535C]">{ref.reason}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5B636B]">
                    <span>
                      Original: <strong className="font-mono text-[#111315]">{ref.originalInvoiceNumber}</strong>
                      {ref.rectifyingInvoiceNumber && (
                        <>
                          {' · '}Rectificativa:{' '}
                          <strong className="font-mono text-[#B91C1C]">
                            {ref.rectifyingInvoiceNumber}
                          </strong>
                        </>
                      )}
                      {' · '}Ref. {ref.refundBankReference} ({ref.date})
                    </span>
                    {ref.rectifyingInvoiceNumber && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenDoc({ kind: 'rectifying_invoice', refund: ref })
                        }
                        className="text-[#008C97] font-extrabold hover:underline cursor-pointer"
                      >
                        Ver rectificativa PDF
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface AccountingArchiveSectionProps {
  dossier: AdjudicationCase;
  folderSummary: AccountingFolderSummary;
  onOpenDoc: (doc: Exclude<VisualDocumentModalState, null>) => void;
  onLogArchiveAction?: (actionLabel: string, docTitle: string) => void;
}

export const AccountingArchiveSection: React.FC<AccountingArchiveSectionProps> = ({
  dossier,
  folderSummary,
  onOpenDoc,
  onLogArchiveAction,
}) => {
  const handleItemPreview = (
    previewType: AccountingFolderSummary['items'][number]['previewType']
  ) => {
    if (!previewType) return;
    if (previewType === 'cover_index') return onOpenDoc({ kind: 'cover_index' });
    if (previewType === 'invoice_buyer')
      return onOpenDoc({ kind: 'invoice', role: 'buyer' });
    if (previewType === 'receipt_buyer')
      return onOpenDoc({ kind: 'receipt', role: 'buyer' });
    if (previewType === 'invoice_seller')
      return onOpenDoc({ kind: 'invoice', role: 'seller' });
    if (previewType === 'receipt_seller')
      return onOpenDoc({ kind: 'receipt', role: 'seller' });
    if (previewType === 'contact_release')
      return onOpenDoc({ kind: 'vehicle_sheet_pdf' });
    if (previewType === 'refunds' && dossier.refunds[0]) {
      return onOpenDoc({
        kind: 'rectifying_invoice',
        refund: dossier.refunds[0],
      });
    }
    return onOpenDoc({ kind: 'full_dossier' });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-[#111315] flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-[#00B5C2]" />
            ARCHIVO CONTABLE · Carpeta {dossier.id}
          </h3>
          <p className="text-xs text-[#5B636B] mt-0.5">
            Estructura documental normalizada de 8 elementos. Un expediente nunca se marca como completo si faltan justificantes o facturas.
          </p>
        </div>

        <div
          className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
            folderSummary.isDocumentallyComplete
              ? 'bg-[#ECFDF5] text-[#14532D] border-[#16A34A]/35'
              : 'bg-[#FEF2F2] text-[#991B1B] border-[#DC2626]/30'
          }`}
        >
          {folderSummary.isDocumentallyComplete
            ? `Documentación completa (${folderSummary.completedRequiredCount}/${folderSummary.totalRequiredCount})`
            : `Documentación incompleta (${folderSummary.completedRequiredCount}/${folderSummary.totalRequiredCount} · ${folderSummary.pendingTitles.length} pendiente/s)`}
        </div>
      </div>

      {/* 3 botones obligatorios de impresión y descarga */}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => onOpenDoc({ kind: 'full_dossier' })}
          className="h-11 px-4 rounded-xl bg-[#0B0C0E] hover:bg-[#23272B] text-white text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Printer className="w-4 h-4 text-[#00C2D1]" />
          IMPRIMIR EXPEDIENTE COMPLETO
        </button>

        <button
          type="button"
          onClick={() => onOpenDoc({ kind: 'full_dossier' })}
          className="h-11 px-4 rounded-xl bg-[#00B5C2] hover:bg-[#009AA6] text-white text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          DESCARGAR EXPEDIENTE PDF
        </button>

        <button
          type="button"
          onClick={() => onOpenDoc({ kind: 'cover_index' })}
          className="h-11 px-4 rounded-xl bg-white hover:bg-[#F4F6F8] border border-black/15 text-[#111315] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <FileCheck2 className="w-4 h-4 text-[#008C97]" />
          IMPRIMIR PORTADA E ÍNDICE
        </button>
      </div>

      {/* Lista de los 8 documentos */}
      <div className="bg-white rounded-2xl border border-black/[0.08] divide-y divide-black/[0.06] overflow-hidden">
        {folderSummary.items.map((item) => {
          const uploadedReceipt =
            item.previewType === 'receipt_buyer'
              ? dossier.buyer.receiptUploads[0] ?? null
              : item.previewType === 'receipt_seller'
                ? dossier.seller.receiptUploads[0] ?? null
                : null;
          const isReceiptReceivedPendingBank =
            item.status === 'pendiente' && Boolean(uploadedReceipt);
          const canPreview =
            Boolean(item.previewType) &&
            (item.status === 'completo' || isReceiptReceivedPendingBank);

          return (
            <div
              key={item.id}
              className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#FAFBFD]"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 mt-0.5 tabular-nums ${
                    item.status === 'completo'
                      ? 'bg-[#16A34A] text-white'
                      : isReceiptReceivedPendingBank
                        ? 'bg-[#FFEDD5] text-[#C2410C]'
                        : item.status === 'no_aplica'
                          ? 'bg-[#E5E9EE] text-[#525A62]'
                          : 'bg-[#FEE2E2] text-[#B91C1C]'
                  }`}
                >
                  {item.order}
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-[13px] font-extrabold text-[#111315]">
                    {item.title}
                  </p>
                  <p className="text-[11.5px] text-[#5B636B] leading-snug">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pl-9 sm:pl-0 shrink-0">
                <span
                  className={`text-xs font-extrabold whitespace-nowrap ${
                    item.status === 'completo'
                      ? 'text-[#15803D]'
                      : isReceiptReceivedPendingBank
                        ? 'text-[#C2410C]'
                        : item.status === 'no_aplica'
                          ? 'text-[#606A73]'
                          : 'text-[#B91C1C]'
                  }`}
                >
                  {item.status === 'completo'
                    ? 'Completo'
                    : isReceiptReceivedPendingBank
                      ? 'PDF recibido (pendiente banco)'
                      : item.status === 'no_aplica'
                        ? 'Sin incidencias'
                        : 'Pendiente'}
                </span>

                {canPreview && (
                  <button
                    type="button"
                    onClick={() => handleItemPreview(item.previewType)}
                    className="h-8 px-3 rounded-lg bg-[#F2F4F6] hover:bg-[#E5E9EE] text-[#111315] text-[11px] font-extrabold cursor-pointer whitespace-nowrap"
                  >
                    Ver PDF
                  </button>
                )}

                {uploadedReceipt && uploadedReceipt.pdfDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerDirectPdfDownload(
                        uploadedReceipt.pdfDataUrl,
                        uploadedReceipt.fileName
                      );
                      onLogArchiveAction?.(
                        'Descarga directa desde archivo contable',
                        uploadedReceipt.fileName
                      );
                    }}
                    className="h-8 px-2.5 rounded-lg bg-[#E6F8F9] hover:bg-[#D2F3F6] text-[#007B85] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3 h-3" />
                    Descargar PDF
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface ReconciliationSectionProps {
  rows: BankReconciliationEntry[];
}

const RECONCILIATION_LABEL: Record<
  ReconciliationStatus,
  { label: string; textClass: string }
> = {
  conciliado: { label: 'Conciliado', textClass: 'text-[#15803D]' },
  pendiente: { label: 'Pago pendiente', textClass: 'text-[#B45309]' },
  sin_identificar: { label: 'Sin identificar', textClass: 'text-[#B91C1C]' },
  importe_incorrecto: {
    label: 'Importe incorrecto',
    textClass: 'text-[#C2410C]',
  },
  duplicado: { label: 'Duplicado', textClass: 'text-[#7C2D12]' },
};

export const BankReconciliationSection: React.FC<ReconciliationSectionProps> = ({
  rows,
}) => {
  const [filter, setFilter] = useState<'all' | ReconciliationStatus>('all');

  const counts = {
    sin_identificar: rows.filter((r) => r.status === 'sin_identificar').length,
    importe_incorrecto: rows.filter((r) => r.status === 'importe_incorrecto')
      .length,
    duplicado: rows.filter((r) => r.status === 'duplicado').length,
    pendiente: rows.filter((r) => r.status === 'pendiente').length,
  };

  const filtered =
    filter === 'all' ? rows : rows.filter((r) => r.status === filter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-[#111315] flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#00B5C2]" />
            CONCILIACIÓN DE PAGOS
          </h3>
          <p className="text-xs text-[#5B636B]">
            Control visual y demostrativo de transferencias recibidas frente a comisiones esperadas e incidencias bancarias.
          </p>
        </div>
      </div>

      {/* Avisos de incidencias obligatorios */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {(
          [
            {
              id: 'pendiente',
              title: 'Pagos pendientes',
              count: counts.pendiente,
              tone: counts.pendiente > 0 ? 'text-[#B45309]' : 'text-[#15803D]',
            },
            {
              id: 'sin_identificar',
              title: 'Sin identificar',
              count: counts.sin_identificar,
              tone: 'text-[#B91C1C]',
            },
            {
              id: 'importe_incorrecto',
              title: 'Importes incorrectos',
              count: counts.importe_incorrecto,
              tone: 'text-[#C2410C]',
            },
            {
              id: 'duplicado',
              title: 'Transferencias duplicadas',
              count: counts.duplicado,
              tone: 'text-[#7C2D12]',
            },
          ] as const
        ).map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() =>
              setFilter((prev) => (prev === card.id ? 'all' : card.id))
            }
            className={`text-left p-3.5 rounded-xl bg-white border transition-colors cursor-pointer ${
              filter === card.id
                ? 'border-[#00B5C2] ring-2 ring-[#00B5C2]/25'
                : 'border-black/[0.08] hover:bg-[#FAFBFD]'
            }`}
          >
            <span className="block text-[11px] font-bold text-[#5B636B]">
              {card.title}
            </span>
            <span
              className={`block text-2xl font-black tabular-nums mt-0.5 ${card.tone}`}
            >
              {card.count}
            </span>
          </button>
        ))}
      </div>

      {/* Filtro rápido */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: `Todos (${rows.length})` },
            { id: 'conciliado', label: 'Conciliados' },
            { id: 'pendiente', label: 'Pendientes' },
            { id: 'sin_identificar', label: 'Sin identificar' },
            { id: 'importe_incorrecto', label: 'Importe incorrecto' },
            { id: 'duplicado', label: 'Duplicados' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`h-8 px-3 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
              filter === tab.id
                ? 'bg-[#111315] text-white'
                : 'bg-white border border-black/10 text-[#4B535C] hover:bg-[#F2F4F6]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tabla de conciliación */}
      <div className="bg-white rounded-2xl border border-black/[0.08] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs min-w-[760px]">
          <thead>
            <tr className="border-b border-black/[0.08] bg-[#FAFBFD] text-[11px] text-[#5B636B]">
              <th className="py-3 px-4 font-extrabold">Expediente</th>
              <th className="py-3 px-3 font-extrabold">Participante</th>
              <th className="py-3 px-3 font-extrabold">Concepto</th>
              <th className="py-3 px-3 font-extrabold text-right">Esperado</th>
              <th className="py-3 px-3 font-extrabold text-right">Recibido</th>
              <th className="py-3 px-3 font-extrabold">Fecha / Ref.</th>
              <th className="py-3 px-4 font-extrabold">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.06]">
            {filtered.map((row) => {
              const meta = RECONCILIATION_LABEL[row.status];
              return (
                <tr key={row.id} className="hover:bg-[#FAFBFD]">
                  <td className="py-3 px-4 font-mono font-extrabold text-[#111315]">
                    {row.caseId ?? 'Sin asignar'}
                  </td>
                  <td className="py-3 px-3">
                    <span className="font-bold text-[#111315] block">
                      {row.participantName ?? 'Desconocido'}
                    </span>
                    {row.participantRole && (
                      <span className="text-[11px] text-[#5B636B]">
                        {row.participantRole === 'buyer'
                          ? 'Comprador'
                          : 'Vendedor'}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-[#111315]">
                    {row.bankConcept}
                  </td>
                  <td className="py-3 px-3 text-right font-bold tabular-nums">
                    {row.expectedAmount !== null
                      ? formatEur(row.expectedAmount)
                      : '—'}
                  </td>
                  <td className="py-3 px-3 text-right font-extrabold tabular-nums">
                    {row.receivedAmount !== null
                      ? formatEur(row.receivedAmount)
                      : '—'}
                  </td>
                  <td className="py-3 px-3">
                    <span className="block tabular-nums text-[#111315]">
                      {row.date}
                    </span>
                    <span className="block font-mono text-[11px] text-[#5B636B]">
                      {row.bankReference}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`font-extrabold block ${meta.textClass}`}>
                      {meta.label}
                    </span>
                    {row.alertMessage && (
                      <span className="block text-[11px] text-[#5B636B] max-w-[220px] leading-snug mt-0.5">
                        {row.alertMessage}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

interface AuditHistorySectionProps {
  dossier: AdjudicationCase;
}

export const AuditHistorySection: React.FC<AuditHistorySectionProps> = ({
  dossier,
}) => (
  <div className="space-y-3">
    <h3 className="text-base font-extrabold text-[#111315] flex items-center gap-2">
      <History className="w-4 h-4 text-[#00B5C2]" />
      Historial cronológico de auditoría ({dossier.auditLog.length})
    </h3>

    <div className="bg-white rounded-2xl border border-black/[0.08] divide-y divide-black/[0.06]">
      {dossier.auditLog.map((entry) => (
        <div
          key={entry.id}
          className="px-4 py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-xs"
        >
          <div className="min-w-0">
            <p className="font-extrabold text-[#111315]">{entry.title}</p>
            <p className="text-[#4B535C] mt-0.5 leading-snug">{entry.detail}</p>
          </div>
          <div className="sm:text-right shrink-0 text-[11px] text-[#5B636B] tabular-nums">
            <p className="font-bold text-[#111315]">{entry.actor}</p>
            <p className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatDateTimeEs(entry.timestamp)}
            </p>
          </div>
        </div>
      ))}
    </div>
  </div>
);
