import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  FolderOpen,
  History,
  Lock,
  Mail,
  MailCheck,
  RefreshCw,
  RotateCcw,
  Scale,
  Send,
  ShieldAlert,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  AdjudicationCase,
  BankReceiptUpload,
  ParticipantRole,
  SimulatedEmail,
} from '../types/adjudication';
import {
  buildReconciliationRows,
  canReleaseContacts,
  computeAccountingFolderChecklist,
  confirmParticipantPayment,
  ConfirmPaymentInput,
  formatDateTimeEs,
  formatEur,
  formatFileSize,
  getParticipantVisualSignal,
  ingestAuctionClosureEvent,
  isPaymentDeadlineExpired,
  markNotificationRead,
  registerRefundAndRectification,
  RegisterRefundInput,
  releaseContactsAndVehicleSheet,
  retryFailedContactEmail,
  sendPaymentRequestEmails,
  verifyFinalPriceIntegrity,
} from '../utils/adjudicationEngine';
import {
  buildSeat131AuctionClosureInput,
  DEMO_EXTRA_BANK_INCIDENTS,
} from '../data/adjudicationSeed';
import {
  ContactReleaseConfirmModal,
  DocumentPreviewModal,
  EmailPreviewModal,
  PaymentConfirmModal,
  VisualDocumentModalState,
} from '../components/adjudication/AdjudicationModals';
import {
  AccountingArchiveSection,
  AuditHistorySection,
  BankReconciliationSection,
  EconomicDocumentationSection,
  RefundsAndRectificationsSection,
} from '../components/adjudication/AdjudicationSubsections';
import { PostReleaseProcedurePanel } from '../components/adjudication/PostReleaseProcedurePanel';

interface AdminAdjudicationScreenProps {
  dossiers: AdjudicationCase[];
  dossier: AdjudicationCase;
  adminName: string;
  adminPendingReviewCount: number;
  storageQuotaWarning?: string | null;
  onSelectDossier: (caseId: string) => void;
  onAddDossier: (next: AdjudicationCase) => void;
  onUpdateDossier: (next: AdjudicationCase) => void;
  onResetSimulation: () => void;
  onOpenReceiptPortal: (token: string) => void;
  onOpenAdminReview: () => void;
  onBackHome: () => void;
}

type SubTabId =
  | 'billing'
  | 'archive'
  | 'refunds'
  | 'reconciliation'
  | 'history';

const STATUS_LABELS: Record<AdjudicationCase['status'], string> = {
  pendiente_pagos: 'Pendiente de confirmación de ambos pagos (0/2)',
  pago_parcial: 'Pago parcial confirmado (1/2) — Liberación bloqueada',
  listo_liberacion: 'Ambos pagos confirmados (2/2) — Listo para liberar contactos',
  contactos_liberados_plazo_30d:
    'Contactos liberados — En plazo de 30 días naturales',
  expediente_cerrado: 'Expediente cerrado',
};

export const AdminAdjudicationScreen: React.FC<
  AdminAdjudicationScreenProps
> = ({
  dossiers,
  dossier,
  adminName,
  adminPendingReviewCount,
  storageQuotaWarning = null,
  onSelectDossier,
  onAddDossier,
  onUpdateDossier,
  onResetSimulation,
  onOpenReceiptPortal,
  onOpenAdminReview,
  onBackHome,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<SubTabId>('billing');
  const [confirmingRole, setConfirmingRole] = useState<ParticipantRole | null>(
    null
  );
  const [showReleaseConfirm, setShowReleaseConfirm] = useState(false);
  const [previewEmail, setPreviewEmail] = useState<SimulatedEmail | null>(null);
  const [previewDoc, setPreviewDoc] = useState<VisualDocumentModalState>(null);
  const [showCreationTester, setShowCreationTester] = useState(false);
  const [highlightedRole, setHighlightedRole] =
    useState<ParticipantRole | null>(null);
  const [creationTestResult, setCreationTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [bannerFeedback, setBannerFeedback] = useState<{
    tone: 'ok' | 'warn';
    text: string;
  } | null>(null);

  const bothPaid = canReleaseContacts(dossier);
  const paymentDeadlineExpired = isPaymentDeadlineExpired(dossier);
  const finalPriceValid = verifyFinalPriceIntegrity(dossier);
  const buyerSignal = getParticipantVisualSignal(dossier.buyer);
  const sellerSignal = getParticipantVisualSignal(dossier.seller);
  const unreadNotificationsCount = dossier.adminNotifications.filter(
    (n) => !n.read
  ).length;
  const folderSummary = useMemo(
    () => computeAccountingFolderChecklist(dossier),
    [dossier]
  );
  const reconciliationRows = useMemo(
    () => buildReconciliationRows(dossier, DEMO_EXTRA_BANK_INCIDENTS),
    [dossier]
  );

  // Seguimiento en tiempo real de los 8 pasos de la simulación actualizada con recepción automática de PDF
  const simSteps = [
    { num: 1, label: 'Expediente creado', done: true },
    {
      num: 2,
      label: 'Correos con enlace PDF',
      done: Boolean(dossier.paymentRequestsSentAt),
    },
    {
      num: 3,
      label: 'PDF comprador',
      done: dossier.buyer.receiptUploads.length > 0,
    },
    {
      num: 4,
      label: 'Pago comprador (VERDE)',
      done: dossier.buyer.paymentStatus === 'confirmed',
    },
    {
      num: 5,
      label: 'PDF vendedor',
      done: dossier.seller.receiptUploads.length > 0,
    },
    {
      num: 6,
      label: 'Pago vendedor (VERDE)',
      done: dossier.seller.paymentStatus === 'confirmed',
    },
    {
      num: 7,
      label: 'Contactos liberados',
      done: dossier.contactRelease?.overallResult === 'completed',
    },
    {
      num: 8,
      label: 'Archivo completo + 30d',
      done:
        folderSummary.isDocumentallyComplete &&
        Boolean(dossier.postReleaseProcedure),
    },
  ];

  const handleSendPaymentRequests = () => {
    const next = sendPaymentRequestEmails(dossier, adminName);
    onUpdateDossier(next);
    setBannerFeedback({
      tone: 'ok',
      text: `Correos de requerimiento de pago enviados correctamente a ${dossier.buyer.fullName} (${dossier.buyer.bankConcept}) y a ${dossier.seller.fullName} (${dossier.seller.bankConcept}).`,
    });
  };

  const handleConfirmPayment = (
    role: ParticipantRole,
    input: ConfirmPaymentInput
  ): string | null => {
    const result = confirmParticipantPayment(dossier, role, input);
    if (!result.ok) {
      return result.error;
    }
    onUpdateDossier(result.dossier);
    setConfirmingRole(null);
    const label = role === 'buyer' ? 'comprador' : 'vendedor';
    setBannerFeedback({
      tone: 'ok',
      text: `Pago del ${label} confirmado (indicador en VERDE) y factura individual ${
        role === 'buyer'
          ? result.dossier.buyer.invoice?.invoiceNumber
          : result.dossier.seller.invoice?.invoiceNumber
      } emitida.`,
    });
    return null;
  };

  const handleConfirmRelease = (simulateFailureFor: ParticipantRole | null) => {
    const result = releaseContactsAndVehicleSheet(dossier, adminName, {
      simulateFailureFor,
    });
    setShowReleaseConfirm(false);
    if (!result.ok) {
      setBannerFeedback({ tone: 'warn', text: result.error });
      return;
    }
    onUpdateDossier(result.dossier);
    if (result.dossier.contactRelease?.overallResult === 'completed') {
      setBannerFeedback({
        tone: 'ok',
        text: 'Contactos y ficha PDF del vehículo enviados a ambas partes (2/2). Iniciado el plazo de 30 días naturales para formalizar la compraventa.',
      });
    } else {
      setBannerFeedback({
        tone: 'warn',
        text: 'Uno de los dos correos ha fallado (simulación). Puedes reintentar únicamente el correo fallido sin duplicar el enviado correctamente.',
      });
    }
  };

  const handleRetryFailedEmail = (role: ParticipantRole) => {
    const result = retryFailedContactEmail(dossier, role, adminName);
    if (!result.ok) {
      setBannerFeedback({ tone: 'warn', text: result.error });
      return;
    }
    onUpdateDossier(result.dossier);
    setBannerFeedback({
      tone: 'ok',
      text: `Correo al ${role === 'buyer' ? 'comprador' : 'vendedor'} reenviado correctamente sin duplicar el correo de la otra parte. Plazo de 30 días naturales activado.`,
    });
  };

  const handleRegisterRefund = (input: RegisterRefundInput): string | null => {
    const result = registerRefundAndRectification(dossier, input);
    if (!result.ok) {
      return result.error;
    }
    onUpdateDossier(result.dossier);
    return null;
  };

  const handleLogArchiveAction = (actionLabel: string, docTitle?: string) => {
    const fullLabel = docTitle ? `${actionLabel}: ${docTitle}` : actionLabel;
    const next: AdjudicationCase = {
      ...dossier,
      auditLog: [
        {
          id: `AUD-ARC-${Date.now().toString(36).toUpperCase()}`,
          timestamp: new Date().toISOString(),
          actor: adminName,
          category: 'archivo_contable',
          title: fullLabel,
          detail: `Acción documental sobre el expediente ${dossier.id} (${folderSummary.completedRequiredCount}/${folderSummary.totalRequiredCount} documentos obligatorios completos).`,
        },
        ...dossier.auditLog,
      ],
    };
    onUpdateDossier(next);
  };

  type ClosureTestScenario =
    | 'awarded_no_reserve'
    | 'awarded_reserve_met'
    | 'duplicate_auction'
    | 'still_open'
    | 'no_winner'
    | 'cancelled'
    | 'reserve_not_met';

  const handleTestCreationRule = (scenario: ClosureTestScenario) => {
    const base = buildSeat131AuctionClosureInput();
    const nowIso = new Date().toISOString();
    const uniqueSuffix = String(dossiers.length + 126).padStart(5, '0');
    const isDuplicate = scenario === 'duplicate_auction';
    const auctionId = isDuplicate ? dossier.auctionId : `SUB-2026-${uniqueSuffix}`;
    const caseId = isDuplicate ? dossier.id : `SB-2026-${uniqueSuffix}`;

    const hasReserve =
      scenario === 'awarded_reserve_met' || scenario === 'reserve_not_met';
    const highestBid =
      scenario === 'no_winner'
        ? null
        : scenario === 'reserve_not_met'
          ? 2400
          : scenario === 'awarded_reserve_met'
            ? 4200
            : 3250;

    const res = ingestAuctionClosureEvent(
      dossiers,
      {
        auctionId,
        vehicleId: isDuplicate
          ? dossier.vehicleId
          : `VEH-TEST-${uniqueSuffix}`,
        sellerId: isDuplicate ? dossier.sellerId : `USR-SELL-${uniqueSuffix}`,
        caseId,
        auctionState:
          scenario === 'still_open'
            ? 'open'
            : scenario === 'cancelled'
              ? 'cancelled'
              : 'closed',
        closedAt: nowIso,
        dossier: {
          orientativePrice: 5000,
          orientativePriceSource: 'shitbid_auto',
          startingPrice: 1000,
          reserveChoice: hasReserve ? 'with_reserve' : 'without_reserve',
          hasReservePrice: hasReserve,
          reservePrice: hasReserve ? 3500 : null,
          reserveAboveOrientativeConfirmed: false,
          reserveAboveOrientativeConfirmedAt: null,
          noReserveAccepted: !hasReserve,
          noReserveAcceptedAt: !hasReserve ? nowIso : null,
          finalPrice: null,
          sellerEmail:
            scenario === 'awarded_reserve_met'
              ? 'raul.dominguez@demo-shitbid.es'
              : base.seller.email,
          category: 'classic',
          isAuctionActive: scenario === 'still_open',
          lockedAt: nowIso,
        },
        highestBid,
        winningBidder:
          scenario === 'no_winner'
            ? null
            : {
                buyerId: isDuplicate
                  ? dossier.buyerId
                  : `USR-BUY-${uniqueSuffix}`,
                fullName:
                  scenario === 'awarded_reserve_met'
                    ? 'Elena Navarro Soler'
                    : 'Marcos Vidal Ríos',
                email:
                  scenario === 'awarded_reserve_met'
                    ? 'elena.navarro@demo-shitbid.es'
                    : 'marcos.vidal@demo-shitbid.es',
                phone: '+34 622 418 905',
              },
        seller: {
          sellerId: isDuplicate ? dossier.sellerId : `USR-SELL-${uniqueSuffix}`,
          fullName:
            scenario === 'awarded_reserve_met'
              ? 'Raúl Domínguez Gil'
              : base.seller.fullName,
          email:
            scenario === 'awarded_reserve_met'
              ? 'raul.dominguez@demo-shitbid.es'
              : base.seller.email,
          phone: base.seller.phone,
        },
        vehicle:
          scenario === 'awarded_reserve_met'
            ? {
                ...base.vehicle,
                title: '1988 BMW 320i E30 Berlina',
                make: 'BMW',
                model: '320i',
                version: 'E30 6 cilindros',
                year: 1988,
                plate: `M-${uniqueSuffix.slice(-4)}-JW`,
                vin: `WBAAD51000${uniqueSuffix}`,
              }
            : base.vehicle,
      },
      nowIso
    );

    if (res.created) {
      onAddDossier(res.dossier);
      setCreationTestResult({
        ok: true,
        message: `Cierre evaluado vía evaluateAuctionClosureForAdjudication: creado expediente ${res.dossier.id} para subasta ${res.dossier.auctionId} (${res.dossier.reserveOutcome === 'reserve_met' ? 'reserva alcanzada' : 'sin reserva'}) por ${formatEur(res.dossier.finalPrice)} con plazo 48h y comisiones 50 € + 50 € en ROJO.`,
      });
    } else if (res.idempotentDuplicate) {
      setCreationTestResult({
        ok: false,
        message: res.reason,
      });
    } else {
      setCreationTestResult({
        ok: false,
        message: `Bloqueado por PRECIOS/Adjudicación: ${res.reason}`,
      });
    }
  };

  const handleOpenAttachmentFromEmail = (
    docType: SimulatedEmail['attachments'][number]['docType']
  ) => {
    setPreviewEmail(null);
    if (docType === 'vehicle_sheet_pdf') {
      setPreviewDoc({ kind: 'vehicle_sheet_pdf' });
    } else if (docType === 'invoice_buyer_pdf') {
      setPreviewDoc({ kind: 'invoice', role: 'buyer' });
    } else if (docType === 'invoice_seller_pdf') {
      setPreviewDoc({ kind: 'invoice', role: 'seller' });
    } else if (docType === 'receipt_buyer') {
      setPreviewDoc({ kind: 'receipt', role: 'buyer' });
    } else if (docType === 'receipt_seller') {
      setPreviewDoc({ kind: 'receipt', role: 'seller' });
    }
  };

  const handleDownloadReceiptPdf = (upload: BankReceiptUpload) => {
    const a = document.createElement('a');
    a.href = upload.pdfDataUrl;
    a.download = upload.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    handleLogArchiveAction(`Descarga directa de justificante PDF: ${upload.fileName}`);
  };

  const handleJumpToParticipantCard = (
    role: ParticipantRole,
    notificationId?: string
  ) => {
    if (notificationId) {
      onUpdateDossier(markNotificationRead(dossier, notificationId));
    }
    setHighlightedRole(role);
    const el = document.getElementById(`participant-card-${role}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.setTimeout(() => {
      setHighlightedRole((prev) => (prev === role ? null : prev));
    }, 2200);
  };

  const renderParticipantColumn = (role: ParticipantRole) => {
    const p = role === 'buyer' ? dossier.buyer : dossier.seller;
    const isBuyer = role === 'buyer';
    const isConfirmed = p.paymentStatus === 'confirmed';
    const signal = getParticipantVisualSignal(p);
    const latestReceipt = p.receiptUploads[0] ?? null;
    const isHighlighted = highlightedRole === role;

    const circleClasses =
      signal.color === 'green'
        ? 'bg-[#16A34A] ring-[#16A34A]/20'
        : signal.color === 'orange'
          ? 'bg-[#F97316] ring-[#F97316]/25'
          : 'bg-[#DC2626] ring-[#DC2626]/20';

    const labelTextClass =
      signal.color === 'green'
        ? 'text-[#15803D]'
        : signal.color === 'orange'
          ? 'text-[#C2410C]'
          : 'text-[#B91C1C]';

    const statusBoxClasses =
      signal.color === 'green'
        ? 'bg-[#F0FDF4] border-[#16A34A]/30 text-[#14532D]'
        : signal.color === 'orange'
          ? 'bg-[#FFF7ED] border-[#F97316]/45 text-[#7C2D12]'
          : 'bg-[#FEF2F2] border-[#DC2626]/25 text-[#7F1D1D]';

    return (
      <div
        id={`participant-card-${role}`}
        className={`p-5 sm:p-6 flex flex-col justify-between gap-5 bg-white transition-all ${
          isHighlighted ? 'ring-2 ring-inset ring-[#00B5C2] bg-[#F4FCFD]' : ''
        }`}
      >
        <div className="space-y-4">
          {/* Cabecera del participante: Icono grande + Rol + Círculo de 3 estados (ROJO / NARANJA / VERDE) */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                  signal.color === 'green'
                    ? 'bg-[#16A34A] text-white'
                    : signal.color === 'orange'
                      ? 'bg-[#F97316] text-white'
                      : 'bg-[#0B0C0E] text-[#00C2D1]'
                }`}
              >
                <User className="w-8 h-8" strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-black tracking-wide text-[#008C97]">
                  {isBuyer ? 'COMPRADOR' : 'VENDEDOR'}
                </span>
                <h3 className="text-lg sm:text-xl font-black text-[#111315] leading-tight truncate">
                  {p.fullName}
                </h3>
                <p className="text-xs text-[#5B636B] truncate mt-0.5">
                  {p.email}
                </p>
              </div>
            </div>

            {/* Indicador circular de 3 estados: ROJO / NARANJA / VERDE */}
            <div className="flex flex-col items-end shrink-0 gap-1">
              <div className="flex items-center gap-2">
                <span
                  role="status"
                  aria-label={`${isBuyer ? 'Comprador' : 'Vendedor'}: ${signal.paymentLabel}`}
                  className={`w-5 h-5 rounded-full shrink-0 ring-4 ${circleClasses}`}
                />
                <span
                  className={`text-[11px] sm:text-xs font-black whitespace-nowrap ${labelTextClass}`}
                >
                  {signal.shortLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Datos económicos de la parte */}
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-black/[0.07]">
            <div>
              <span className="block text-[11px] font-bold text-[#5B636B]">
                Comisión a pagar
              </span>
              <span className="text-2xl font-black text-[#111315] tabular-nums">
                {formatEur(p.commissionAmount)}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-bold text-[#5B636B]">
                Concepto bancario único
              </span>
              <span className="inline-block mt-1 font-mono text-xs sm:text-[13px] font-extrabold text-[#111315] bg-[#F2F5F8] px-2.5 py-1 rounded-lg border border-black/[0.08]">
                {p.bankConcept}
              </span>
            </div>
          </div>

          {/* Bloque independiente: Estado del pago + Estado del justificante + Visor/Descarga PDF */}
          <div className={`rounded-xl p-3.5 text-xs border space-y-2.5 ${statusBoxClasses}`}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <span className="block text-[10.5px] font-bold opacity-75">
                  Estado del pago (bancario)
                </span>
                <span className="font-extrabold block mt-0.5">
                  {signal.paymentLabel}
                </span>
              </div>
              <div>
                <span className="block text-[10.5px] font-bold opacity-75">
                  Estado del justificante (PDF)
                </span>
                <span className="font-extrabold block mt-0.5">
                  {signal.receiptLabel}
                </span>
              </div>
            </div>

            {/* Información y acciones del justificante PDF recibido automáticamente */}
            {latestReceipt ? (
              <div className="pt-2.5 border-t border-black/10 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2 text-[11.5px]">
                  <div className="min-w-0">
                    <span className="block text-[10.5px] font-bold opacity-75">
                      Documento recibido (v{latestReceipt.version}
                      {p.receiptUploads.length > 1
                        ? ` · ${p.receiptUploads.length} versiones conservadas`
                        : ''}
                      )
                    </span>
                    <span className="font-mono font-extrabold text-[#111315] break-all block">
                      {latestReceipt.fileName}
                    </span>
                    <span className="text-[11px] opacity-80 tabular-nums block mt-0.5">
                      Recibido el {formatDateTimeEs(latestReceipt.receivedAt)} ·{' '}
                      {formatFileSize(latestReceipt.sizeBytes)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenDocOrScroll({ kind: 'receipt', role })}
                    className="h-8 px-3 rounded-lg bg-[#0B0C0E] hover:bg-[#23272B] text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#00C2D1]" />
                    Visualizar PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadReceiptPdf(latestReceipt)}
                    className="h-8 px-3 rounded-lg bg-white hover:bg-[#F4F6F8] border border-black/15 text-[#111315] text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#008C97]" />
                    Descargar PDF
                  </button>
                </div>
              </div>
            ) : (
              <div className="pt-2 border-t border-black/10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="opacity-80">
                  Aún no se ha recibido justificante PDF por el enlace seguro.
                </span>
                {dossier.paymentRequestsSentAt && !isConfirmed && (
                  <button
                    type="button"
                    onClick={() => onOpenReceiptPortal(p.uploadToken.token)}
                    className="font-extrabold text-[#007B85] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Abrir enlace seguro ({p.fullName.split(' ')[0]})
                  </button>
                )}
              </div>
            )}

            {/* Datos de confirmación bancaria (solo cuando está en VERDE) */}
            {isConfirmed && p.paymentConfirmation && (
              <div className="pt-2.5 border-t border-[#16A34A]/25 space-y-1 text-[11.5px] text-[#166534]">
                <p>
                  Abono comprobado:{' '}
                  <strong className="tabular-nums">
                    {formatEur(p.paymentConfirmation.amountReceived)}
                  </strong>{' '}
                  el <strong className="tabular-nums">{p.paymentConfirmation.receivedDate}</strong> · Ref.{' '}
                  <strong className="font-mono">
                    {p.paymentConfirmation.bankReference}
                  </strong>
                </p>
                <p>
                  Verificado por <strong>{p.paymentConfirmation.verifiedBy}</strong> el{' '}
                  <span className="tabular-nums">
                    {formatDateTimeEs(p.paymentConfirmation.confirmedAt)}
                  </span>
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  {p.invoice && (
                    <button
                      type="button"
                      onClick={() => onOpenDocOrScroll({ kind: 'invoice', role })}
                      className="font-extrabold text-[#007B85] hover:underline cursor-pointer"
                    >
                      Ver factura {p.invoice.invoiceNumber}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenDocOrScroll({ kind: 'receipt', role })}
                    className="font-extrabold text-[#15803D] hover:underline cursor-pointer"
                  >
                    Ver ficha de verificación
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Botón de acción individual: CONFIRMAR PAGO (visible en ROJO y NARANJA; solo VERDE bloquea) */}
        <div className="pt-2 space-y-1.5">
          {!isConfirmed ? (
            <>
              <button
                type="button"
                onClick={() => setConfirmingRole(role)}
                className="w-full h-12 px-4 rounded-xl bg-[#0B0C0E] hover:bg-[#1F2429] active:scale-[0.99] text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2.5 cursor-pointer transition-all shadow-[0_6px_18px_rgba(11,12,14,0.18)]"
              >
                <span
                  className={`w-3 h-3 rounded-full ring-2 ring-white/40 shrink-0 ${
                    signal.color === 'orange' ? 'bg-[#F97316]' : 'bg-[#DC2626]'
                  }`}
                />
                <span>
                  {signal.color === 'orange'
                    ? `CONFIRMAR INGRESO BANCARIO (${isBuyer ? 'COMPRADOR' : 'VENDEDOR'})`
                    : `CONFIRMAR PAGO (${isBuyer ? 'COMPRADOR' : 'VENDEDOR'})`}
                </span>
              </button>
              {signal.color === 'orange' && (
                <p className="text-[11px] font-semibold text-[#C2410C] text-center">
                  Justificante recibido (NARANJA): comprueba el extracto bancario antes de pasar a VERDE.
                </p>
              )}
            </>
          ) : (
            <div className="h-12 px-4 rounded-xl bg-[#ECFDF5] border border-[#16A34A]/35 text-[#15803D] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 w-full">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>PAGO VERIFICADO · FACTURA EMITIDA</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  const onOpenDocOrScroll = (doc: Exclude<VisualDocumentModalState, null>) => {
    setPreviewDoc(doc);
  };

  return (
    <section
      aria-label="Gestión de adjudicación administrativa"
      className="py-3 sm:py-5 max-w-6xl mx-auto space-y-5"
    >
      {/* Cabecera de navegación administrativa */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBackHome}
            className="h-9 px-3 rounded-xl bg-white border border-black/[0.08] text-xs font-bold text-[#111315] hover:bg-[#F2F4F6] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Inicio
          </button>

          <div
            role="tablist"
            aria-label="Módulos del panel de administración"
            className="inline-flex items-center p-1 bg-[#E7ECEF] rounded-xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={false}
              onClick={onOpenAdminReview}
              className="h-8 px-3 rounded-lg text-xs font-bold text-[#4B535C] hover:text-[#111315] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              Revisión de anuncios ({adminPendingReviewCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={true}
              className="h-8 px-3 rounded-lg text-xs font-extrabold bg-[#0B0C0E] text-[#00C2D1] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Gestión de adjudicación
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCreationTester((v) => !v)}
            className="h-9 px-3 rounded-xl bg-white border border-black/10 hover:bg-[#F2F4F6] text-xs font-bold text-[#111315] cursor-pointer whitespace-nowrap"
          >
            {showCreationTester
              ? 'Ocultar prueba de creación'
              : 'Probar creación automática'}
          </button>
          <button
            type="button"
            onClick={() => {
              onResetSimulation();
              setBannerFeedback({
                tone: 'ok',
                text: 'Simulación reiniciada al Paso 1 (expediente SB-2026-00125 con ambos pagos en ROJO).',
              });
            }}
            className="h-9 px-3 rounded-xl bg-white border border-black/10 hover:bg-[#F2F4F6] text-xs font-extrabold text-[#111315] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#008C97]" />
            Reiniciar simulación
          </button>
        </div>
      </div>

      {/* Selector de expedientes múltiples (1 subasta = 1 expediente) */}
      <div className="bg-white rounded-2xl border border-black/[0.08] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-extrabold text-[#111315]">
            Expedientes de adjudicación ({dossiers.length})
          </span>
          <span className="text-[11px] font-semibold text-[#5B636B]">
            Idempotencia activa: máximo 1 expediente por subasta
          </span>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          {dossiers.map((item) => {
            const active = item.id === dossier.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectDossier(item.id)}
                className={`px-3 py-2 rounded-xl border text-left transition-colors shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0B0C0E] text-white border-[#00B5C2]'
                    : 'bg-[#F8FAFC] hover:bg-[#EDF1F4] text-[#111315] border-black/10'
                }`}
              >
                <span
                  className={`block font-mono text-[11px] font-black ${
                    active ? 'text-[#00C2D1]' : 'text-[#007B85]'
                  }`}
                >
                  {item.id} · {item.auctionId}
                </span>
                <span className="block text-xs font-extrabold truncate max-w-[210px]">
                  {item.vehicle.title} ({formatEur(item.finalPrice)})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Aviso explícito si se excedió cuota localStorage con PDFs pesados */}
      {storageQuotaWarning && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FFF7ED] border border-[#F97316]/45 px-4 py-3 text-xs font-bold text-[#9A3412] flex items-start gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
          <span>{storageQuotaWarning}</span>
        </div>
      )}

      {/* Probador interactivo conectado con evaluateAuctionClosureForAdjudication (PRECIOS -> ADJUDICACIÓN) */}
      {showCreationTester && (
        <div className="bg-white rounded-2xl border border-black/[0.08] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#111315]">
                Integración PRECIOS → GESTIÓN DE ADJUDICACIÓN (evaluateAuctionClosureForAdjudication)
              </h2>
              <p className="text-xs text-[#5B636B]">
                Todos los cierres pasan por el motor oficial de PRECIOS e idempotencia (1 subasta = 1 expediente):
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                {
                  scenario: 'awarded_no_reserve',
                  label: 'Crear expediente: sin reserva con ganador',
                  primary: true,
                },
                {
                  scenario: 'awarded_reserve_met',
                  label: 'Crear expediente: reserva alcanzada',
                  primary: true,
                },
                {
                  scenario: 'duplicate_auction',
                  label: `Probar idempotencia (${dossier.auctionId} duplicada)`,
                  primary: false,
                },
                {
                  scenario: 'still_open',
                  label: 'Subasta abierta (bloquear)',
                  primary: false,
                },
                {
                  scenario: 'no_winner',
                  label: 'Sin ganador (bloquear)',
                  primary: false,
                },
                {
                  scenario: 'cancelled',
                  label: 'Subasta cancelada (bloquear)',
                  primary: false,
                },
                {
                  scenario: 'reserve_not_met',
                  label: 'Reserva no alcanzada (bloquear)',
                  primary: false,
                },
              ] as const
            ).map((btn) => (
              <button
                key={btn.scenario}
                type="button"
                onClick={() => handleTestCreationRule(btn.scenario)}
                className={`h-9 px-3 rounded-xl text-xs font-bold cursor-pointer border transition-colors ${
                  btn.primary
                    ? 'bg-[#00B5C2] hover:bg-[#009AA6] text-white border-[#00B5C2]'
                    : 'bg-[#F6F8FA] hover:bg-[#EDF1F4] text-[#111315] border-black/10'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
          {creationTestResult && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-bold flex items-start gap-2 ${
                creationTestResult.ok
                  ? 'bg-[#ECFDF5] text-[#14532D] border border-[#16A34A]/30'
                  : 'bg-[#FEF2F2] text-[#991B1B] border border-[#DC2626]/30'
              }`}
            >
              {creationTestResult.ok ? (
                <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
              )}
              <span>{creationTestResult.message}</span>
            </div>
          )}
        </div>
      )}

      {/* Título principal + barra de progreso del recorrido de 8 pasos */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold text-[#008C97]">
              Panel exclusivo de administración · Control de comisiones y contactos
            </p>
            <h1 className="text-2xl sm:text-3xl font-black text-[#0B0C0E] tracking-tight">
              GESTIÓN DE ADJUDICACIÓN
            </h1>
          </div>
          <p className="text-xs font-bold text-[#5B636B]">
            Entorno demostrativo · Sin cobros, correos ni facturas fiscales reales
          </p>
        </div>

        {/* Progreso lineal 8 pasos */}
        <div className="bg-white rounded-2xl border border-black/[0.08] px-4 py-3 overflow-x-auto">
          <ol className="flex items-center gap-3 min-w-[740px]">
            {simSteps.map((st) => (
              <li
                key={st.num}
                className="flex items-center gap-2 text-xs whitespace-nowrap"
              >
                <span
                  className={`w-5 h-5 rounded-full text-[11px] font-black flex items-center justify-center shrink-0 tabular-nums ${
                    st.done
                      ? 'bg-[#00B5C2] text-white'
                      : 'bg-[#E5E9EE] text-[#5B636B]'
                  }`}
                >
                  {st.num}
                </span>
                <span
                  className={
                    st.done
                      ? 'font-extrabold text-[#111315]'
                      : 'font-semibold text-[#6E7781]'
                  }
                >
                  {st.label}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Feedback inmediato tras cada acción */}
      {bannerFeedback && (
        <div
          role="status"
          className={`rounded-2xl px-4 py-3 text-xs sm:text-[13px] font-bold flex items-start justify-between gap-3 border ${
            bannerFeedback.tone === 'ok'
              ? 'bg-[#ECFDF5] border-[#16A34A]/35 text-[#14532D]'
              : 'bg-[#FFF7ED] border-[#F59E0B]/50 text-[#7C2D12]'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {bannerFeedback.tone === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
            )}
            <span>{bannerFeedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerFeedback(null)}
            className="text-xs font-extrabold underline shrink-0 cursor-pointer"
          >
            Ocultar
          </button>
        </div>
      )}

      {/* NOTIFICACIONES ADMINISTRATIVAS DE JUSTIFICANTES RECIBIDOS (Sección 7) */}
      {dossier.adminNotifications.length > 0 && (
        <div
          aria-label="Avisos de justificantes recibidos"
          className="bg-white rounded-2xl border-2 border-[#F97316]/45 p-4 space-y-3 shadow-[0_6px_20px_rgba(249,115,22,0.1)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#FFF7ED] text-[#EA580C] flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-xs sm:text-sm font-black text-[#111315]">
                  Avisos de justificantes recibidos ({dossier.adminNotifications.length})
                </h2>
                <p className="text-[11px] text-[#5B636B]">
                  {unreadNotificationsCount > 0
                    ? `${unreadNotificationsCount} aviso(s) pendiente(s) de revisión bancaria.`
                    : 'Todos los avisos de justificantes han sido revisados.'}
                </p>
              </div>
            </div>
          </div>

          <div className="divide-y divide-black/[0.06] rounded-xl border border-black/[0.07] overflow-hidden">
            {dossier.adminNotifications.map((notif) => (
              <div
                key={notif.id}
                className={`px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                  notif.read ? 'bg-[#FAFBFD]' : 'bg-[#FFF7ED]/70'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {!notif.read && (
                      <span className="w-2 h-2 rounded-full bg-[#F97316] shrink-0" />
                    )}
                    <span className="font-extrabold text-[#111315]">
                      {notif.senderName} (
                      {notif.role === 'buyer' ? 'Comprador' : 'Vendedor'})
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#008C97]">
                      {notif.caseId}
                    </span>
                    <span className="text-[11px] text-[#5B636B] tabular-nums">
                      {formatDateTimeEs(notif.receivedAt)}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-[#4B535C] mt-0.5 truncate">
                    Justificante PDF recibido (v{notif.version}):{' '}
                    <strong className="font-mono text-[#111315]">
                      {notif.fileName}
                    </strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      handleJumpToParticipantCard(notif.role, notif.id)
                    }
                    className="h-8 px-3 rounded-lg bg-[#0B0C0E] hover:bg-[#23272B] text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileCheck2 className="w-3 h-3 text-[#00C2D1]" />
                    Ir a ficha del pago
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateDossier(markNotificationRead(dossier, notif.id));
                      setPreviewDoc({ kind: 'receipt', role: notif.role });
                    }}
                    className="h-8 px-2.5 rounded-lg bg-white border border-black/15 hover:bg-[#F2F4F6] text-[#111315] text-[11px] font-bold cursor-pointer"
                  >
                    Ver PDF
                  </button>
                  {!notif.read && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateDossier(markNotificationRead(dossier, notif.id))
                      }
                      className="h-8 px-2.5 rounded-lg text-[11px] font-bold text-[#5B636B] hover:text-[#111315] cursor-pointer"
                    >
                      Marcar vista
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CABECERA DEL EXPEDIENTE ADJUDICADO (Sección 3) */}
      <div className="bg-[#0B0C0E] text-white rounded-2xl overflow-hidden border border-black/15">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-4 relative bg-[#171A1F] min-h-[200px]">
            <img
              src={dossier.vehicle.mainPhotoUrl}
              alt={dossier.vehicle.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => setPreviewDoc({ kind: 'vehicle_sheet_pdf' })}
              className="absolute bottom-3 left-3 h-8 px-3 rounded-lg bg-[#0B0C0E]/85 hover:bg-[#0B0C0E] text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 border border-white/20 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#00C2D1]" />
              Ver ficha PDF
            </button>
          </div>

          <div className="md:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-mono font-extrabold text-[#00C2D1]">
                  EXPEDIENTE {dossier.id} · SUBASTA {dossier.auctionId} · VEHÍCULO {dossier.vehicleId}
                </p>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight mt-0.5">
                  {dossier.vehicle.title}
                </h2>
                <p className="text-xs text-white/75 mt-1">
                  Matrícula{' '}
                  <strong className="font-mono text-white">
                    {dossier.vehicle.plate}
                  </strong>{' '}
                  · Bastidor{' '}
                  <strong className="font-mono text-white">
                    {dossier.vehicle.vin}
                  </strong>{' '}
                  · Resultado reserva:{' '}
                  <strong className="text-white">
                    {dossier.reserveOutcome === 'reserve_met'
                      ? 'Reserva alcanzada'
                      : 'Sin reserva'}
                  </strong>
                </p>
                <p className="text-[11px] font-mono text-white/55 mt-0.5">
                  Comprador ID: {dossier.buyerId} · Vendedor ID: {dossier.sellerId}
                </p>
              </div>

              <div className="sm:text-right">
                <span className="block text-[11px] font-bold text-white/65">
                  Precio final adjudicado{' '}
                  {finalPriceValid ? '(bloqueado)' : '(integridad alterada)'}
                </span>
                <span className="text-2xl sm:text-3xl font-black text-[#00C2D1] tabular-nums">
                  {formatEur(dossier.finalPrice)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-white/15 text-xs">
              <div>
                <span className="block text-white/60">Fecha de cierre</span>
                <span className="font-extrabold tabular-nums">
                  {formatDateTimeEs(dossier.awardedAt)}
                </span>
                {paymentDeadlineExpired && (
                  <span className="block text-[11px] font-black text-[#FCA5A5] mt-0.5">
                    Plazo 48h vencido con pagos pendientes
                  </span>
                )}
              </div>
              <div>
                <span className="block text-white/60">Comisiones totales</span>
                <span className="font-extrabold tabular-nums">
                  {formatEur(
                    dossier.buyer.commissionAmount +
                      dossier.seller.commissionAmount
                  )}{' '}
                  ({formatEur(dossier.buyer.commissionAmount)} +{' '}
                  {formatEur(dossier.seller.commissionAmount)})
                </span>
              </div>
              <div>
                <span className="block text-white/60">Estado del expediente</span>
                <span className="font-extrabold text-[#00C2D1]">
                  {STATUS_LABELS[dossier.status]}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* FASE 1 — SOLICITUD DE PAGO */}
      <div className="bg-white rounded-2xl border border-black/[0.08] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-extrabold text-[#008C97]">
            Fase 1 · Solicitud de pago de comisiones
          </p>
          <p className="text-sm font-extrabold text-[#111315]">
            Envía dos correos independientes con conceptos bancarios únicos (sin DNI completo)
          </p>
          {dossier.paymentRequestsSentAt ? (
            <p className="text-xs font-bold text-[#15803D] flex items-center gap-1.5">
              <MailCheck className="w-4 h-4 shrink-0" />
              Ambos correos enviados el{' '}
              <span className="tabular-nums">
                {formatDateTimeEs(dossier.paymentRequestsSentAt)}
              </span>
            </p>
          ) : (
            <p className="text-xs text-[#5B636B]">
              Fecha límite de pago prevista:{' '}
              <strong className="text-[#111315] tabular-nums">
                {formatDateTimeEs(dossier.paymentDeadlineAt)}
              </strong>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSendPaymentRequests}
            className="h-11 px-4 rounded-xl bg-[#00B5C2] hover:bg-[#009AA6] active:scale-[0.99] text-white text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-[0_6px_16px_rgba(0,181,194,0.28)] transition-all"
          >
            <Mail className="w-4 h-4" />
            ENVIAR CORREO PARA REQUERIR EL PAGO
          </button>

          {dossier.paymentRequestEmails.map((em) => (
            <button
              key={em.id}
              type="button"
              onClick={() => setPreviewEmail(em)}
              className="h-11 px-3.5 rounded-xl bg-[#F4F6F8] hover:bg-[#E7ECEF] text-[#111315] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <MailCheck className="w-3.5 h-3.5 text-[#16A34A]" />
              Ver correo {em.recipientRole === 'buyer' ? 'comprador' : 'vendedor'}
            </button>
          ))}
        </div>
      </div>

      {/* PANTALLA DIVIDIDA VERTICALMENTE EN DOS COLUMNAS SIMÉTRICAS: COMPRADOR | VENDEDOR */}
      <div className="rounded-2xl border border-black/[0.1] overflow-hidden bg-white shadow-[0_4px_20px_rgba(11,12,14,0.06)]">
        <div className="px-5 py-3 bg-[#F6F8FA] border-b border-black/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-extrabold text-[#111315]">
            Fase 2 · Control individual de pagos y justificantes PDF
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] font-bold text-[#4B535C]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
              Rojo: pago no confirmado
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]" />
              Naranja: justificante recibido, pendiente de comprobación
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" />
              Verde: ingreso bancario comprobado y confirmado
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-black/[0.1] items-stretch">
          {renderParticipantColumn('buyer')}
          {renderParticipantColumn('seller')}
        </div>
      </div>

      {/* FASE 3 — LIBERACIÓN DE CONTACTOS (BLOQUEADA HASTA QUE AMBOS CÍRCULOS ESTÉN EN VERDE) */}
      <div
        className={`rounded-2xl p-5 border transition-all ${
          bothPaid
            ? 'bg-[#0B0C0E] text-white border-[#00B5C2]/60'
            : 'bg-white text-[#111315] border-black/[0.08]'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p
              className={`text-xs font-extrabold ${
                bothPaid ? 'text-[#00C2D1]' : 'text-[#5B636B]'
              }`}
            >
              Fase 3 · Liberación de contactos y ficha completa del vehículo
            </p>
            {bothPaid ? (
              <>
                <h3 className="text-base sm:text-lg font-black">
                  Ambos indicadores están en VERDE (2/2) — Liberación habilitada
                </h3>
                <p className="text-xs text-white/75">
                  Se enviarán dos correos independientes con los datos cruzados necesarios (sin DNI completo ni domicilio) y el PDF de la ficha completa del vehículo adjudicado.
                </p>
              </>
            ) : (
              <>
                <h3 className="text-base font-extrabold flex items-center gap-2 text-[#111315]">
                  <Lock className="w-4 h-4 text-[#DC2626]" />
                  Liberación bloqueada por seguridad
                </h3>
                <p className="text-xs text-[#5B636B]">
                  El botón «ENVIAR CONTACTOS Y FICHA DEL VEHÍCULO» solo se habilita cuando tanto el comprador como el vendedor tienen su ingreso confirmado en VERDE (recibir un PDF en NARANJA nunca desbloquea contactos). Estado actual:{' '}
                  <strong className="text-[#111315]">
                    Comprador (
                    {buyerSignal.color === 'green'
                      ? 'VERDE'
                      : buyerSignal.color === 'orange'
                        ? 'NARANJA'
                        : 'ROJO'}
                    ) · Vendedor (
                    {sellerSignal.color === 'green'
                      ? 'VERDE'
                      : sellerSignal.color === 'orange'
                        ? 'NARANJA'
                        : 'ROJO'}
                    )
                  </strong>
                  .
                </p>
              </>
            )}
          </div>

          {bothPaid && !dossier.contactRelease && (
            <button
              type="button"
              onClick={() => setShowReleaseConfirm(true)}
              className="h-12 px-5 rounded-xl bg-[#00B5C2] hover:bg-[#00A0AC] active:scale-[0.99] text-[#0B0C0E] text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shadow-[0_8px_22px_rgba(0,181,194,0.36)] transition-all"
            >
              <Send className="w-4 h-4" strokeWidth={2.5} />
              ENVIAR CONTACTOS Y FICHA DEL VEHÍCULO
            </button>
          )}
          {dossier.contactRelease?.overallResult === 'completed' && (
            <span className="h-11 px-4 rounded-xl bg-[#16A34A]/20 border border-[#4ADE80]/40 text-[#4ADE80] text-xs font-black inline-flex items-center gap-2 whitespace-nowrap">
              <CheckCircle2 className="w-4 h-4" />
              Contactos liberados (repetición bloqueada)
            </span>
          )}
          {dossier.contactRelease?.overallResult === 'partial_failure' && (
            <span className="h-11 px-4 rounded-xl bg-[#F97316]/20 border border-[#FB923C]/40 text-[#FDBA74] text-xs font-black inline-flex items-center gap-2 whitespace-nowrap">
              <AlertTriangle className="w-4 h-4" />
              Envío parcial: usa reintento individual abajo
            </span>
          )}
        </div>

        {/* Registro del resultado de envío de correos de liberación */}
        {dossier.contactRelease && (
          <div className="mt-4 pt-4 border-t border-white/15 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-white/80">
                Ejecutado el{' '}
                <strong className="text-white tabular-nums">
                  {formatDateTimeEs(dossier.contactRelease.releasedAt)}
                </strong>{' '}
                por <strong className="text-white">{dossier.contactRelease.releasedBy}</strong> · Adjunto:{' '}
                <strong className="font-mono text-[#00C2D1]">
                  {dossier.contactRelease.vehiclePdfFileName}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setPreviewDoc({ kind: 'vehicle_sheet_pdf' })}
                className="text-[#00C2D1] font-extrabold hover:underline cursor-pointer"
              >
                Abrir PDF de la ficha del vehículo
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(
                [
                  dossier.contactRelease.buyerEmail,
                  dossier.contactRelease.sellerEmail,
                ] as const
              ).map((em) => (
                <div
                  key={em.id}
                  className="rounded-xl bg-white/[0.06] border border-white/15 p-3.5 flex flex-col justify-between gap-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-extrabold text-white">
                        Correo al{' '}
                        {em.recipientRole === 'buyer' ? 'comprador' : 'vendedor'}:{' '}
                        {em.recipientName}
                      </p>
                      <p className="text-white/65">{em.recipientEmail}</p>
                    </div>
                    <span
                      className={`font-extrabold whitespace-nowrap ${
                        em.status === 'sent'
                          ? 'text-[#4ADE80]'
                          : 'text-[#F87171]'
                      }`}
                    >
                      {em.status === 'sent' ? 'Enviado' : 'Fallido'}
                    </span>
                  </div>

                  {em.errorReason && (
                    <p className="text-[11px] text-[#FCA5A5]">{em.errorReason}</p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewEmail(em)}
                      className="h-8 px-3 rounded-lg bg-white/12 hover:bg-white/20 text-white text-[11px] font-extrabold cursor-pointer"
                    >
                      Ver contenido del correo
                    </button>
                    {em.status === 'failed' && (
                      <button
                        type="button"
                        onClick={() => handleRetryFailedEmail(em.recipientRole)}
                        className="h-8 px-3 rounded-lg bg-[#00B5C2] hover:bg-[#009AA6] text-[#0B0C0E] text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Reintentar solo este correo
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* PASO 8 — PROCEDIMIENTO COMPLETO DE 30 DÍAS NATURALES */}
      {dossier.postReleaseProcedure && (
        <PostReleaseProcedurePanel
          dossier={dossier}
          adminName={adminName}
          onUpdateDossier={onUpdateDossier}
          onOpenArchive={() => setActiveSubTab('archive')}
        />
      )}

      {/* NAVEGACIÓN DE SECCIONES ECONÓMICAS, ARCHIVO, REEMBOLSOS, CONCILIACIÓN E HISTORIAL */}
      <div className="space-y-4">
        <div
          role="tablist"
          aria-label="Secciones del expediente de adjudicación"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {(
            [
              {
                id: 'billing',
                label: 'Documentación económica',
                icon: FileText,
              },
              {
                id: 'archive',
                label: `Archivo contable (${folderSummary.completedRequiredCount}/${folderSummary.totalRequiredCount})`,
                icon: FolderOpen,
              },
              {
                id: 'refunds',
                label: `Devoluciones (${dossier.refunds.length})`,
                icon: RotateCcw,
              },
              {
                id: 'reconciliation',
                label: 'Conciliación de pagos',
                icon: Scale,
              },
              {
                id: 'history',
                label: `Historial (${dossier.auditLog.length})`,
                icon: History,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveSubTab(tab.id)}
                className={`h-10 px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0B0C0E] text-[#00C2D1]'
                    : 'bg-white border border-black/[0.08] text-[#4B535C] hover:text-[#111315] hover:bg-[#F2F4F6]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeSubTab === 'billing' && (
          <EconomicDocumentationSection
            dossier={dossier}
            onOpenDoc={(doc) => setPreviewDoc(doc)}
            onLogArchiveAction={handleLogArchiveAction}
          />
        )}

        {activeSubTab === 'archive' && (
          <AccountingArchiveSection
            dossier={dossier}
            folderSummary={folderSummary}
            onOpenDoc={(doc) => setPreviewDoc(doc)}
            onLogArchiveAction={handleLogArchiveAction}
          />
        )}

        {activeSubTab === 'refunds' && (
          <RefundsAndRectificationsSection
            dossier={dossier}
            adminName={adminName}
            onRegisterRefund={handleRegisterRefund}
            onOpenDoc={(doc) => setPreviewDoc(doc)}
          />
        )}

        {activeSubTab === 'reconciliation' && (
          <BankReconciliationSection rows={reconciliationRows} />
        )}

        {activeSubTab === 'history' && <AuditHistorySection dossier={dossier} />}
      </div>

      {/* MODALES INTERACTIVOS */}
      {confirmingRole && (
        <PaymentConfirmModal
          dossier={dossier}
          role={confirmingRole}
          adminName={adminName}
          onCancel={() => setConfirmingRole(null)}
          onConfirm={handleConfirmPayment}
        />
      )}

      {showReleaseConfirm && (
        <ContactReleaseConfirmModal
          dossier={dossier}
          onCancel={() => setShowReleaseConfirm(false)}
          onConfirm={handleConfirmRelease}
        />
      )}

      {previewEmail && (
        <EmailPreviewModal
          email={previewEmail}
          onClose={() => setPreviewEmail(null)}
          onOpenAttachment={handleOpenAttachmentFromEmail}
          onOpenReceiptPortal={onOpenReceiptPortal}
        />
      )}

      {previewDoc && (
        <DocumentPreviewModal
          dossier={dossier}
          folderSummary={folderSummary}
          doc={previewDoc}
          onClose={() => setPreviewDoc(null)}
          onLogPrintOrDownload={handleLogArchiveAction}
        />
      )}
    </section>
  );
};
