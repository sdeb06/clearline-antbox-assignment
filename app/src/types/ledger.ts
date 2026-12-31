export type InvoiceStatus =
  | 'pending_review'
  | 'needs_input'
  | 'conflict'
  | 'unmatched_context'
  | 'approved'
  | 'held'
  | 'rejected'

export type CheckStatus = 'pass' | 'warn' | 'fail' | 'skipped'

export type FailureScenario =
  | 'clean_verified'
  | 'low_confidence_tax_error'
  | 'multi_source_conflict'
  | 'high_stakes_gate'
  | 'missing_po'
  | 'uploaded_preview'

export interface UploadedFileMeta {
  name: string
  url: string
  sizeKb: number
  mimeType: string
}

export type FieldKey =
  | 'vendor'
  | 'invoiceNumber'
  | 'poNumber'
  | 'dueDate'
  | 'line3Qty'
  | 'subtotal'
  | 'stateTax'
  | 'localTax'
  | 'total'

export type ReasonCode =
  | 'OCR misread'
  | 'Updated rate card'
  | 'Approved one-time fee'
  | 'Wrong PO'
  | 'Non-PO expense'

export interface LineItem {
  id: string
  code: string
  description: string
  qty: number | null // null when OCR abstains
  qtyDisplay: string
  unit: string
  unitPrice: number
  amount: number
  smudged?: boolean
  duplicateRef?: string
  unindexed?: boolean
  poVarianceNote?: string
}

export interface VerificationCheck {
  id: 'line_math' | 'tax_rate' | 'po_match' | 'duplicate_hash'
  label: string
  detail: string
  status: CheckStatus
  latencyMs: number
}

export interface ExtractedField {
  key: FieldKey
  label: string
  value: string
  aiOriginalValue: string
  regionTag: string // e.g. "Region B4 · Line Total"
  coords: string // e.g. "(412, 608, 128, 22)"
  ocrConfidence: number | null
  uncertain?: boolean
  abstained?: boolean
  edited?: boolean
  discrepancyNote?: string
}

export interface ConflictRow {
  label: string
  invoiceValue: string
  referenceValue: string
  delta: string
  status: 'fail' | 'warn'
  note: string
}

export interface PipelineTrace {
  ocrDurationSec: number
  rulesDurationMs: number
  tokensExtracted: number
  abstainedCount: number
  ruleVersion: string
  policyTriggers: string[]
}

export interface InvoiceRecord {
  id: string
  vendorName: string
  vendorAddress: string
  vendorEmail: string
  vendorTaxId: string
  vendorBankRef: string
  billTo: string
  invoiceDate: string
  invoiceNumber: string
  poNumber: string | null
  dueDate: string
  lineItems: LineItem[]
  subtotal: number
  stateTaxLabel?: string
  stateTaxAmount?: number
  localTaxLabel?: string
  localTaxAmount?: number
  expectedLocalTaxAmount?: number
  singleTaxLabel?: string
  singleTaxAmount?: number
  statedTotal: number
  expectedTotal: number
  scanRefNote: string
  scenario: FailureScenario
  status: InvoiceStatus
  statusHeadline: string
  statusMicrocopy: string
  checks: VerificationCheck[]
  fields: Partial<Record<FieldKey, ExtractedField>>
  conflictRows?: ConflictRow[]
  conflictSummary?: {
    poCap: number
    invoiced: number
    varianceAmount: number
    variancePct: number
    arithmeticRemainderNote: string
  }
  taxErrorResolved?: boolean
  taxErrorResolution?: string
  missingPoNote?: string
  availablePos?: string[]
  pipeline: PipelineTrace
  paymentQueuedAt?: string
  lastActor?: string
  lastReason?: ReasonCode
  lastNote?: string
  approvedAmount?: number
  uploadedFile?: UploadedFileMeta
}

export interface AuditEntry {
  id: string
  timestamp: string
  actor: string
  invoiceId: string
  invoiceNumber: string
  vendorName: string
  action:
    | 'APPROVED'
    | 'OVERRIDDEN'
    | 'EDITED'
    | 'HELD'
    | 'REJECTED'
    | 'PO_LINKED'
    | 'RULE_QUEUED'
    | 'POLICY_UPDATED'
    | 'OCR_ABSTAINED'
    | 'CONFLICT_FLAGGED'
  fieldChanged: string
  oldValue: string
  newValue: string
  reasonCode: string
  policyRule: string
  note?: string
  telemetryPayload: Record<string, unknown>
}

export interface VendorRule {
  id: string
  vendorName: string
  ruleText: string
  sourceInvoice: string
  createdAt: string
  status: 'queued' | 'active'
}

export interface LedgerState {
  onboardingComplete: boolean
  payoutThreshold: number
  activeView: 'onboarding' | 'workspace' | 'audit' | 'calibration'
  selectedInvoiceId: string
  reviewerBarDismissed: boolean
  invoices: InvoiceRecord[]
  auditLog: AuditEntry[]
  vendorRules: VendorRule[]
  slowSimActive: boolean
}
