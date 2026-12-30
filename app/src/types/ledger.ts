export type InvoiceStatus =
  | 'pending_review'
  | 'needs_input'
  | 'conflict'
  | 'approved'
  | 'held'
  | 'rejected'

export type CheckStatus = 'pass' | 'warn' | 'fail' | 'skipped'

export type FailureScenario =
  | 'clean_verified'
  | 'low_confidence_scan'
  | 'source_conflict'
  | 'high_stakes_gate'
  | 'missing_po'

export type FieldKey =
  | 'vendor'
  | 'invoiceNumber'
  | 'poNumber'
  | 'dueDate'
  | 'subtotal'
  | 'tax'
  | 'total'

export type ReasonChip =
  | 'OCR misread'
  | 'Updated rate card'
  | 'One-time exception'
  | 'Wrong PO'
  | 'Verified against scan'
  | 'Approved non-PO spend'

export interface LineItem {
  description: string
  qty: number
  unit: string
  unitPrice: number
  amount: number
}

export interface VerificationCheck {
  id: 'po_match' | 'duplicate' | 'math' | 'policy_gate'
  label: string
  detail: string
  status: CheckStatus
}

export interface ExtractedField {
  key: FieldKey
  label: string
  value: string
  aiOriginalValue: string
  citation: string
  uncertain?: boolean
  uncertainNote?: string
  edited?: boolean
  expectedHint?: string // realistic scan reference value
}

export interface ConflictDetail {
  sourceLabel: string
  invoiceAmount: number
  sourceAmount: number
  invoiceQtyLabel: string
  sourceQtyLabel: string
  invoiceLineDesc: string
  sourceLineDesc: string
  varianceAmount: number
  variancePct: number
  note: string
}

export interface InvoiceRecord {
  id: string
  vendorName: string
  vendorAddress: string
  vendorEmail: string
  vendorTaxId: string
  billTo: string
  invoiceDate: string
  invoiceNumber: string
  poNumber: string | null
  dueDate: string
  currency: string
  lineItems: LineItem[]
  subtotal: number
  taxRateLabel: string
  taxAmount: number
  total: number
  scanRefNote?: string
  scenario: FailureScenario
  status: InvoiceStatus
  statusHeadline: string
  statusSummary: string
  checks: VerificationCheck[]
  fields: Record<FieldKey, ExtractedField>
  conflict?: ConflictDetail
  missingPoNote?: string
  isHighStakesCandidate?: boolean
  paymentQueuedAt?: string
  lastActor?: string
  lastNote?: string
  lastReason?: ReasonChip
  approvedAmount?: number
}

export interface AuditEntry {
  id: string
  timestamp: string
  actor: string
  invoiceId: string
  invoiceNumber: string
  vendorName: string
  action: 'APPROVED' | 'OVERRIDDEN' | 'EDITED' | 'HELD' | 'REJECTED' | 'PO_LINKED' | 'RULE_QUEUED' | 'POLICY_UPDATED'
  fieldChanged: string
  oldValue: string
  newValue: string
  reasonTag: string
  policyRule: string
  note?: string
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
  sampleRunsCompleted: number
  slowFallbackActive: boolean
}
