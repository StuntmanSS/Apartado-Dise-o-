export type ParticipantRole = 'buyer' | 'seller';

export type PaymentStatus = 'pending' | 'confirmed';

export type ReceiptDocumentStatus = 'not_received' | 'received';

export type AdjudicationCaseStatus =
  | 'pendiente_pagos'
  | 'pago_parcial'
  | 'listo_liberacion'
  | 'contactos_liberados_plazo_30d'
  | 'expediente_cerrado';

export type AuctionClosureReason =
  | 'closed_awarded'
  | 'still_open'
  | 'no_winner'
  | 'cancelled'
  | 'reserve_not_met';

export type ReserveOutcome = 'no_reserve' | 'reserve_met';

export interface AuctionClosureInput {
  auctionId: string;
  vehicleId: string;
  sellerId: string;
  buyerId: string | null;
  caseId?: string;
  state: AuctionClosureReason;
  finalAuctionState?: AuctionClosureReason;
  reserveOutcome?: ReserveOutcome;
  finalPrice: number;
  awardedAt: string;
  vehicle: AdjudicationVehicleInfo;
  buyer: {
    fullName: string;
    email: string;
    phone: string;
    commissionAmount: number;
    bankConcept?: string;
  } | null;
  seller: {
    fullName: string;
    email: string;
    phone: string;
    commissionAmount: number;
    bankConcept?: string;
  };
}

export interface AdjudicationVehiclePhoto {
  id: string;
  url: string;
  caption: string;
}

export interface AdjudicationVehicleInfo {
  title: string;
  make: string;
  model: string;
  version: string;
  year: number;
  plate: string;
  vin: string;
  categoryLabel: string;
  mileageKm: number;
  fuel: string;
  transmission: string;
  powerHp: number;
  displacementCc: number;
  color: string;
  location: string;
  itvStatus: string;
  documentationSummary: string;
  description: string;
  knownDefects: string;
  mainPhotoUrl: string;
  photos: AdjudicationVehiclePhoto[];
}

export interface PaymentConfirmationRecord {
  amountReceived: number;
  receivedDate: string;
  bankReference: string;
  receiptFileName: string;
  receiptNotes: string;
  verifiedBy: string;
  confirmedAt: string;
  bankDeclarationAccepted: boolean;
}

export interface InvoiceRecord {
  invoiceNumber: string;
  issuedAt: string;
  recipientRole: ParticipantRole;
  recipientName: string;
  recipientEmail: string;
  conceptDescription: string;
  amountTotal: number;
  taxBase: number;
  vatRate: number;
  vatAmount: number;
  bankConcept: string;
  paymentDate: string;
  bankReference: string;
  sentToEmail: string;
  status: 'emitida_enviada';
  isOriginal: true;
}

export interface ReceiptUploadToken {
  token: string;
  paymentId: string;
  caseId: string;
  auctionId: string;
  role: ParticipantRole;
  participantName: string;
  participantEmail: string;
  bankConcept: string;
  expectedAmount: number;
  issuedAt: string;
  expiresAt: string;
  signature: string;
  secureUrlPath: string;
}

export interface BankReceiptUpload {
  id: string;
  version: number;
  isLatest: boolean;
  paymentId: string;
  caseId: string;
  role: ParticipantRole;
  uploadedByName: string;
  uploadedByEmail: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  contentHash: string;
  receivedAt: string;
  privateStoragePath: string;
  pdfDataUrl: string;
  /** True si los bytes solo se mantienen en memoria de sesión por límite de cuota de localStorage. */
  sessionOnlyBytes?: boolean;
  validationSummary: {
    realPdfHeader: boolean;
    withinSizeLimit: boolean;
    integrityOk: boolean;
    securityScanClean: boolean;
    duplicateCheckPassed: boolean;
  };
}

export interface AdminReceiptNotification {
  id: string;
  caseId: string;
  role: ParticipantRole;
  senderName: string;
  fileName: string;
  receiptId: string;
  version: number;
  receivedAt: string;
  read: boolean;
}

export interface ParticipantPaymentRecord {
  paymentId: string;
  role: ParticipantRole;
  fullName: string;
  email: string;
  phone: string;
  commissionAmount: number;
  bankConcept: string;
  paymentStatus: PaymentStatus;
  receiptStatus: ReceiptDocumentStatus;
  uploadToken: ReceiptUploadToken;
  receiptUploads: BankReceiptUpload[];
  paymentConfirmation: PaymentConfirmationRecord | null;
  invoice: InvoiceRecord | null;
}

export interface EmailAttachment {
  id: string;
  fileName: string;
  docType:
    | 'vehicle_sheet_pdf'
    | 'invoice_buyer_pdf'
    | 'invoice_seller_pdf'
    | 'receipt_buyer'
    | 'receipt_seller'
    | 'rectifying_invoice_pdf';
  label: string;
}

export interface SimulatedEmail {
  id: string;
  type: 'payment_request' | 'contact_release' | 'invoice';
  recipientRole: ParticipantRole;
  recipientName: string;
  recipientEmail: string;
  fromAddress: string;
  subject: string;
  sentAt: string;
  status: 'sent' | 'failed';
  errorReason?: string;
  retryCount: number;
  highlights: { label: string; value: string }[];
  paragraphs: string[];
  attachments: EmailAttachment[];
  receiptUploadCta?: {
    sectionTitle: string;
    helperText: string;
    buttonLabel: string;
    token: string;
    secureUrlDisplay: string;
    expiresAt: string;
  };
}

export interface ContactReleaseRecord {
  releasedAt: string;
  releasedBy: string;
  buyerEmail: SimulatedEmail;
  sellerEmail: SimulatedEmail;
  vehiclePdfFileName: string;
  overallResult: 'completed' | 'partial_failure';
}

export type RefundStatus = 'solicitado' | 'tramitado' | 'completado';

export interface RefundRecord {
  id: string;
  caseId: string;
  beneficiaryName: string;
  role: ParticipantRole;
  originalInvoiceNumber: string;
  reason: string;
  amount: number;
  date: string;
  refundBankReference: string;
  status: RefundStatus;
  rectifyingInvoiceNumber: string | null;
  rectifyingIssuedAt: string | null;
  recordedBy: string;
  recordedAt: string;
}

export type PostReleaseStatus =
  | 'en_plazo_30_dias'
  | 'pausado_por_incidencia'
  | 'prorroga_15_dias'
  | 'compraventa_confirmada'
  | 'cerrado_por_inactividad';

export interface PartySaleConfirmation {
  confirmed: boolean;
  confirmedAt: string | null;
  confirmedBy: string | null;
  notes?: string;
}

export interface PostReleaseIncident {
  id: string;
  openedBy: ParticipantRole;
  openedByName: string;
  openedAt: string;
  reason: string;
  active: boolean;
  resolvedAt: string | null;
  resolvedBy: string | null;
  resolutionNotes: string | null;
}

export interface PostReleaseExtension {
  extraDays: 15;
  requestedAt: string | null;
  buyerAccepted: boolean;
  buyerAcceptedAt: string | null;
  sellerAccepted: boolean;
  sellerAcceptedAt: string | null;
  activated: boolean;
  activatedAt: string | null;
}

export interface PostReleaseWarningRecord {
  id: string;
  milestoneKey: 'day_20' | 'day_27' | 'day_29_final_24h' | 'inactivity_expired';
  label: string;
  scheduledFor: string;
  triggeredAt: string | null;
  /** Honesto: sin cron en servidor, el aviso solo se evalúa cuando se abre la app o se ejecuta evaluación manual. */
  status: 'programado_pendiente_backend' | 'evaluado_en_cliente';
  simulatedExecutionNote: string;
}

export interface PostReleaseProcedure {
  startedAt: string;
  deadlineAt: string;
  baseNaturalDays: 30;
  naturalDays: number;
  pausedAt: string | null;
  accumulatedPausedMs: number;
  status: PostReleaseStatus;
  buyerConfirmation: PartySaleConfirmation;
  sellerConfirmation: PartySaleConfirmation;
  incidents: PostReleaseIncident[];
  extension15Days: PostReleaseExtension;
  warnings: PostReleaseWarningRecord[];
  closedAt: string | null;
  closedReason: string | null;
  /** Cierre por inactividad NUNCA cuenta como venta completada ni suma a estadísticas del vendedor. */
  countsAsCompletedSale: boolean;
  addsToSellerStats: boolean;
  notes: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  category:
    | 'creacion'
    | 'requerimiento_pago'
    | 'recepcion_justificante'
    | 'confirmacion_pago'
    | 'facturacion'
    | 'liberacion_contactos'
    | 'procedimiento_30d'
    | 'reembolso'
    | 'archivo_contable';
  title: string;
  detail: string;
}

export interface AccountingFolderItem {
  order: number;
  id: string;
  title: string;
  description: string;
  status: 'completo' | 'pendiente' | 'no_aplica';
  documentRef?: string;
  previewType?:
    | 'cover_index'
    | 'invoice_buyer'
    | 'receipt_buyer'
    | 'invoice_seller'
    | 'receipt_seller'
    | 'refunds'
    | 'contact_release'
    | 'economic_closure';
}

export interface AccountingFolderSummary {
  items: AccountingFolderItem[];
  completedRequiredCount: number;
  totalRequiredCount: number;
  pendingTitles: string[];
  isDocumentallyComplete: boolean;
}

export type ReconciliationStatus =
  | 'conciliado'
  | 'pendiente'
  | 'sin_identificar'
  | 'importe_incorrecto'
  | 'duplicado';

export interface BankReconciliationEntry {
  id: string;
  caseId: string | null;
  participantRole: ParticipantRole | null;
  participantName: string | null;
  bankConcept: string;
  expectedAmount: number | null;
  receivedAmount: number | null;
  date: string;
  bankReference: string;
  status: ReconciliationStatus;
  alertMessage?: string;
}

export interface AdjudicationCase {
  id: string;
  auctionId: string;
  vehicleId: string;
  sellerId: string;
  buyerId: string;
  reserveOutcome: ReserveOutcome;
  finalAuctionState: 'closed_awarded';
  createdAt: string;
  awardedAt: string;
  /** Precio definitivo del remate. Inmutable tras el cierre de la subasta. */
  finalPrice: number;
  finalPriceLocked: true;
  finalPriceIntegrityHash: string;
  vehicle: AdjudicationVehicleInfo;
  status: AdjudicationCaseStatus;
  buyer: ParticipantPaymentRecord;
  seller: ParticipantPaymentRecord;
  paymentDeadlineAt: string;
  paymentRequestsSentAt: string | null;
  paymentRequestEmails: SimulatedEmail[];
  invoiceEmails: SimulatedEmail[];
  contactRelease: ContactReleaseRecord | null;
  refunds: RefundRecord[];
  postReleaseProcedure: PostReleaseProcedure | null;
  economicClosedAt: string | null;
  adminNotifications: AdminReceiptNotification[];
  auditLog: AuditLogEntry[];
}

/**
 * Vista estrictamente acotada para el portal de subida de justificantes:
 * solo expone los datos del participante titular del token y los metadatos mínimos del expediente.
 * Nunca incluye datos personales ni token de la contraparte.
 */
export interface ReceiptPortalScopedContext {
  caseId: string;
  auctionId: string;
  caseStatus: AdjudicationCaseStatus;
  paymentDeadlineAt: string;
  vehicleTitle: string;
  vehiclePlate: string;
  vehicleYear: number;
  participant: ParticipantPaymentRecord;
}
