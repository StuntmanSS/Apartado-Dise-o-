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

export interface AuctionClosureInput {
  auctionId: string;
  caseId?: string;
  state: AuctionClosureReason;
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

export interface PostReleaseProcedure {
  startedAt: string;
  deadlineAt: string;
  naturalDays: number;
  status: 'en_plazo_30_dias' | 'compraventa_confirmada';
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
  createdAt: string;
  awardedAt: string;
  finalPrice: number;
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
