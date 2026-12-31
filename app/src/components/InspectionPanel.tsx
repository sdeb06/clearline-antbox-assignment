import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  MinusCircle,
  Pencil,
  Check,
  X,
  Clock,
} from 'lucide-react'
import { REASON_CODES, formatMoney } from '../data/seedData'
import { FieldKey, InvoiceRecord, ReasonCode } from '../types/ledger'
import { ConflictDiffCard } from './ConflictDiffCard'
import { ModalMode, OverrideModal } from './OverrideModal'
import { PipelineTraceDrawer } from './PipelineTraceDrawer'

interface InspectionPanelProps {
  invoice: InvoiceRecord
  payoutThreshold: number
  activeField: FieldKey | null
  slowSimActive: boolean
  triggerAction?: { type: 'approve' | 'hold' | 'close'; nonce: number } | null
  onSelectField: (field: FieldKey | null) => void
  onInspectField: (invoice: InvoiceRecord, field: FieldKey) => void
  onLogTimeout: (
    invoice: InvoiceRecord,
    resolution: 'manual_entry' | 'skip_next',
    elapsedMs: number,
  ) => void
  onUpdateField: (
    invoiceId: string,
    fieldKey: FieldKey,
    newValue: string,
    reason: ReasonCode,
    note?: string,
  ) => void
  onResolve: (
    invoiceId: string,
    action: 'approve' | 'override_approve' | 'hold' | 'reject',
    reason?: ReasonCode | string,
    note?: string,
  ) => void
  onExitSlowSim: () => void
  onSkipToNext: () => void
  onOpenAudit: () => void
}

const ORDERED_KEYS: FieldKey[] = [
  'vendor',
  'invoiceNumber',
  'poNumber',
  'dueDate',
  'line3Qty',
  'subtotal',
  'stateTax',
  'localTax',
  'total',
]

export function InspectionPanel({
  invoice,
  payoutThreshold,
  activeField,
  slowSimActive,
  triggerAction,
  onSelectField,
  onInspectField,
  onLogTimeout,
  onUpdateField,
  onResolve,
  onExitSlowSim,
  onSkipToNext,
  onOpenAudit,
}: InspectionPanelProps) {
  const [editingField, setEditingField] = useState<FieldKey | null>(null)
  const [draftVal, setDraftVal] = useState('')
  const [draftReason, setDraftReason] = useState<ReasonCode>('OCR misread')
  const [qtyInput, setQtyInput] = useState('')
  const [uploadForm, setUploadForm] = useState({ vendor: '', invNo: '', total: '' })
  const [selectedPoLink, setSelectedPoLink] = useState(
    invoice.availablePos?.[0] ?? 'PO-4920 ($420.00 · Workplace Events)',
  )
  const [modalMode, setModalMode] = useState<ModalMode | null>(null)
  const [shakeApprove, setShakeApprove] = useState(false)
  const [blockedHint, setBlockedHint] = useState<string | null>(null)

  // Progressive >8s simulation state
  const [elapsedMs, setElapsedMs] = useState(0)
  const [showManual3Field, setShowManual3Field] = useState(false)
  const [manualTotals, setManualTotals] = useState({
    subtotal: '',
    tax: '',
    total: '',
  })

  useEffect(() => {
    setEditingField(null)
    setQtyInput('')
    setUploadForm({ vendor: '', invNo: '', total: '' })
    setModalMode(null)
    setBlockedHint(null)
    setSelectedPoLink(
      invoice.availablePos?.[0] ?? 'PO-4920 ($420.00 · Workplace Events)',
    )
  }, [invoice.id, invoice.availablePos])

  useEffect(() => {
    if (!slowSimActive) {
      setElapsedMs(0)
      setShowManual3Field(false)
      return
    }
    setElapsedMs(1200)
    const id = window.setInterval(() => {
      setElapsedMs((prev) => (prev < 9600 ? prev + 800 : prev))
    }, 320)
    return () => window.clearInterval(id)
  }, [slowSimActive])

  const isTerminal = ['approved', 'held', 'rejected'].includes(invoice.status)
  const qtyStillAbstained =
    invoice.scenario === 'low_confidence_tax_error' &&
    Boolean(invoice.fields.line3Qty?.uncertain)
  const taxStillOpen =
    invoice.scenario === 'low_confidence_tax_error' && !invoice.taxErrorResolved
  const isConflict = invoice.status === 'conflict'
  const isMissingPo = invoice.scenario === 'missing_po' && !invoice.poNumber
  const isUploadedIncomplete =
    invoice.scenario === 'uploaded_preview' &&
    (!invoice.fields.vendor?.value ||
      !invoice.fields.invoiceNumber?.value ||
      invoice.statedTotal <= 0)
  const exceedsCap = invoice.statedTotal > payoutThreshold
  const approveBlocked =
    qtyStillAbstained || taxStillOpen || isConflict || isUploadedIncomplete

  // Keyboard shortcut handler passed from App
  useEffect(() => {
    if (!triggerAction) return
    if (triggerAction.type === 'close') {
      setModalMode(null)
      setEditingField(null)
      return
    }
    if (slowSimActive || isTerminal) return
    if (triggerAction.type === 'hold') {
      setModalMode('hold')
      return
    }
    if (triggerAction.type === 'approve') {
      if (approveBlocked) {
        setShakeApprove(true)
        setBlockedHint(
          isUploadedIncomplete
            ? 'Blocked: enter Vendor, Invoice #, and Total first.'
            : qtyStillAbstained
              ? 'Blocked: enter verified Line 3 qty first.'
              : taxStillOpen
                ? 'Blocked: resolve +$72.00 Local Tax discrepancy.'
                : 'Blocked: conflict requires Hold or Finance Head Override.',
        )
        window.setTimeout(() => setShakeApprove(false), 320)
        return
      }
      if (isMissingPo) {
        setModalMode('non_po_approve')
      } else if (exceedsCap) {
        setModalMode('high_stakes_approve')
      } else {
        onResolve(invoice.id, 'approve', 'Verified cleanly', 'Approved via keyboard shortcut (A).')
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerAction?.nonce])

  if (slowSimActive) {
    const timedOut = elapsedMs >= 8000
    const headersReady = elapsedMs >= 1200
    return (
      <div className="w-[390px] xl:w-[440px] shrink-0 bg-white flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E5E7EB] bg-[#F7F8F9] flex items-center justify-between">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-[#111827]">
            <Clock className="w-3.5 h-3.5 text-[#B45309]" />
            <span>Progressive Extraction (Row 5)</span>
          </div>
          <span
            className={`num text-[11px] font-semibold px-1.5 py-0.5 rounded-[3px] border ${
              timedOut
                ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                : 'bg-white border-[#E5E7EB] text-[#111827]'
            }`}
          >
            {(elapsedMs / 1000).toFixed(1)}s
          </span>
        </div>

        <div className="p-4 flex-1 overflow-y-auto space-y-3.5 text-[12px]">
          <div className="border border-[#E5E7EB] rounded-[4px] divide-y divide-[#E5E7EB] text-[11px]">
            <div className="px-3 py-2 flex items-center justify-between">
              <span className="text-[#111827] font-medium">Left invoice PDF rendered</span>
              <span className="num text-[#15803D]">0ms</span>
            </div>
            <div className="px-3 py-2 flex items-center justify-between">
              <span className="text-[#111827] font-medium">Deterministic header checks</span>
              <span className="num text-[#15803D]">{headersReady ? '1.2s' : 'pending'}</span>
            </div>
            <div className="px-3 py-2 flex items-center justify-between">
              <span className="text-[#111827] font-medium">Deep line-item OCR</span>
              <span className={`num ${timedOut ? 'text-[#B45309] font-semibold' : 'text-[#6B7280]'}`}>
                {timedOut ? '>8.0s delayed' : 'running…'}
              </span>
            </div>
          </div>

          {timedOut && (
            <div className="border border-[#FDE68A] bg-[#FFFBEB] rounded-[4px] p-3 space-y-2.5">
              <p className="text-[11px] text-[#92400E] leading-snug">
                Deep line-item extraction is taking longer than usual (&gt;8s). You can enter the 3 required totals manually now or keep reviewing the next bill.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowManual3Field(true)}
                  className="bg-[#111827] hover:bg-[#1F2937] text-white text-[11px] font-medium px-2.5 py-1.5 rounded-[3px] cursor-pointer"
                >
                  Manual 3-Field Entry
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLogTimeout(invoice, 'skip_next', elapsedMs)
                    onSkipToNext()
                  }}
                  className="bg-white border border-[#D1D5DB] text-[#374151] hover:text-[#111827] text-[11px] font-medium px-2.5 py-1.5 rounded-[3px] cursor-pointer"
                >
                  Skip to Next Bill
                </button>
              </div>
            </div>
          )}

          {showManual3Field && (
            <div className="border border-[#E5E7EB] rounded-[4px] p-3 space-y-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Manual 3-Field Override
              </div>
              {(['subtotal', 'tax', 'total'] as const).map((k) => (
                <div key={k} className="flex items-center justify-between gap-3">
                  <label className="text-[11px] capitalize text-[#374151]">{k} ($)</label>
                  <input
                    type="text"
                    value={manualTotals[k]}
                    placeholder="0.00"
                    onChange={(e) =>
                      setManualTotals((p) => ({ ...p, [k]: e.target.value }))
                    }
                    className="num w-32 px-2 py-1 text-[12px] border border-[#D1D5DB] rounded-[3px] focus:outline-none focus:border-[#111827]"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  onLogTimeout(invoice, 'manual_entry', elapsedMs)
                  onExitSlowSim()
                }}
                className="w-full bg-[#15803D] text-white text-[11px] font-medium py-1.5 rounded-[3px] cursor-pointer"
              >
                Save Manual Totals &amp; Resume
              </button>
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-[#E5E7EB] bg-[#F7F8F9] flex justify-end">
          <button
            type="button"
            onClick={onExitSlowSim}
            className="text-[11px] font-medium text-[#6B7280] hover:text-[#111827] underline cursor-pointer"
          >
            Exit &gt;8s simulation
          </button>
        </div>
      </div>
    )
  }

  // Banner semantic styling
  const banner =
    invoice.status === 'approved'
      ? { cls: 'bg-[#F0FDF4] border-[#BBF7D0]', text: 'text-[#15803D]', Icon: CheckCircle2 }
      : invoice.status === 'conflict' || invoice.status === 'rejected' || qtyStillAbstained || taxStillOpen
        ? { cls: 'bg-[#FEF2F2] border-[#FECACA]', text: 'text-[#B91C1C]', Icon: XCircle }
        : isMissingPo || exceedsCap || invoice.status === 'held'
          ? { cls: 'bg-[#FFFBEB] border-[#FDE68A]', text: 'text-[#B45309]', Icon: AlertTriangle }
          : { cls: 'bg-[#F0FDF4] border-[#BBF7D0]', text: 'text-[#15803D]', Icon: CheckCircle2 }

  const BannerIcon = banner.Icon

  const dynamicHeadline =
    !isTerminal && exceedsCap && !qtyStillAbstained && !taxStillOpen && !isConflict && !isMissingPo
      ? 'Policy Gate — Manual Sign-Off Required'
      : invoice.statusHeadline

  const dynamicMicrocopy =
    !isTerminal && exceedsCap && !qtyStillAbstained && !taxStillOpen && !isConflict && !isMissingPo
      ? `High-value payout (${formatMoney(invoice.statedTotal)} exceeds your ${formatMoney(payoutThreshold)} cap). All 4 checks passed, but payouts over ${formatMoney(payoutThreshold)} always require manual sign-off.`
      : invoice.statusMicrocopy

  const saveInlineEdit = (key: FieldKey) => {
    if (!draftVal.trim()) return
    onUpdateField(invoice.id, key, draftVal, draftReason)
    setEditingField(null)
  }

  const submitAbstainedQty = () => {
    if (!qtyInput.trim()) return
    onUpdateField(
      invoice.id,
      'line3Qty',
      qtyInput.trim(),
      'OCR misread',
      'Confirmed Line 3 quantity against physical receiving log / scan.',
    )
    setQtyInput('')
    setBlockedHint(null)
  }

  const handlePrimaryClick = () => {
    if (isConflict) {
      setModalMode('hold')
      return
    }
    if (approveBlocked) {
      setShakeApprove(true)
      setBlockedHint(
        isUploadedIncomplete
          ? 'Enter Vendor, Invoice #, and Total to unlock.'
          : qtyStillAbstained
            ? 'Enter verified Line 3 quantity above to unlock.'
            : 'Resolve the +$72.00 Local Tax discrepancy above.',
      )
      window.setTimeout(() => setShakeApprove(false), 320)
      return
    }
    if (isMissingPo) {
      setModalMode('non_po_approve')
      return
    }
    if (exceedsCap) {
      setModalMode('high_stakes_approve')
      return
    }
    onResolve(invoice.id, 'approve', 'Verified cleanly', '4/4 deterministic checks passed.')
  }

  return (
    <div className="w-[390px] xl:w-[440px] shrink-0 bg-white flex flex-col overflow-hidden">
      {/* Status Banner */}
      <div className={`px-4 py-3 border-b ${banner.cls}`}>
        <div className="flex items-start justify-between gap-2">
          <div className={`flex items-center gap-1.5 text-[12px] font-semibold ${banner.text}`}>
            <BannerIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{dynamicHeadline}</span>
          </div>
          {isTerminal && (
            <button
              type="button"
              onClick={onOpenAudit}
              className="text-[10px] font-medium underline text-[#111827] cursor-pointer shrink-0"
            >
              Audit log
            </button>
          )}
        </div>
        <p className="text-[11px] text-[#374151] mt-1 leading-snug">{dynamicMicrocopy}</p>
      </div>

      {/* Scrollable Inspection Body */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-4">
        {/* Signature Feature #1: Deterministic vs Probabilistic Pipeline Trace */}
        <PipelineTraceDrawer pipeline={invoice.pipeline} />

        {/* Uploaded file honest manual 3-field entry */}
        {isUploadedIncomplete && !isTerminal && (
          <div className="border border-[#FDE68A] bg-[#FFFBEB] rounded-[4px] p-3 space-y-2.5">
            <div className="text-[11px] font-semibold text-[#B45309]">
              Manual Entry — Local File Preview
            </div>
            <p className="text-[11px] text-[#92400E] leading-snug">
              Static demo mode has no live OCR backend, so nothing is guessed from your PDF. Enter 3 fields to test the payout gate &amp; Audit Log.
            </p>
            <div className="space-y-1.5">
              <input
                type="text"
                placeholder="Vendor name (from PDF)"
                value={uploadForm.vendor}
                onChange={(e) => setUploadForm((p) => ({ ...p, vendor: e.target.value }))}
                className="w-full px-2.5 py-1.5 text-[11px] bg-white border border-[#D1D5DB] rounded-[3px] focus:outline-none focus:border-[#111827]"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Invoice # (e.g. INV-101)"
                  value={uploadForm.invNo}
                  onChange={(e) => setUploadForm((p) => ({ ...p, invNo: e.target.value }))}
                  className="num px-2.5 py-1.5 text-[11px] bg-white border border-[#D1D5DB] rounded-[3px] focus:outline-none focus:border-[#111827]"
                />
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="Total ($)"
                  value={uploadForm.total}
                  onChange={(e) => setUploadForm((p) => ({ ...p, total: e.target.value }))}
                  className="num px-2.5 py-1.5 text-[11px] bg-white border border-[#D1D5DB] rounded-[3px] focus:outline-none focus:border-[#111827]"
                />
              </div>
              <button
                type="button"
                disabled={
                  !uploadForm.vendor.trim() ||
                  !uploadForm.invNo.trim() ||
                  !(Number(uploadForm.total.replace(/[^0-9.]/g, '')) > 0)
                }
                onClick={() => {
                  onUpdateField(invoice.id, 'vendor', uploadForm.vendor.trim(), 'OCR misread', 'Manual entry from uploaded PDF.')
                  onUpdateField(invoice.id, 'invoiceNumber', uploadForm.invNo.trim(), 'OCR misread', 'Manual entry from uploaded PDF.')
                  onUpdateField(invoice.id, 'total', Number(uploadForm.total.replace(/[^0-9.]/g, '')).toFixed(2), 'OCR misread', 'Manual entry from uploaded PDF.')
                }}
                className="w-full bg-[#111827] hover:bg-[#1F2937] disabled:opacity-40 text-white text-[11px] font-medium py-1.5 rounded-[3px] cursor-pointer"
              >
                Save Fields &amp; Run Policy Gate
              </button>
            </div>
          </div>
        )}

        {/* Task 1 (APX-2026-0842): Abstained Line 3 Qty Input Gate */}
        {qtyStillAbstained && !isTerminal && (
          <div className="border border-[#FDE68A] bg-[#FFFBEB] rounded-[4px] p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#B45309]">
                Line 3 Qty — OCR Abstained
              </span>
              <span className="num text-[10px] text-[#92400E]">conf 0.41 &lt; 0.85</span>
            </div>
            <p className="text-[11px] text-[#92400E] leading-snug">
              Couldn't read this field cleanly on the scan. Check the highlighted area and enter the value to continue.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                value={qtyInput}
                onChange={(e) => setQtyInput(e.target.value)}
                placeholder="Enter verified boxes (blank — no guess)"
                className="num flex-1 px-2.5 py-1.5 text-[12px] bg-white border border-[#D97706] rounded-[3px] focus:outline-none focus:border-[#B45309]"
              />
              <button
                type="button"
                disabled={!qtyInput.trim()}
                onClick={submitAbstainedQty}
                className="bg-[#111827] hover:bg-[#1F2937] disabled:opacity-40 text-white text-[11px] font-medium px-3 py-1.5 rounded-[3px] cursor-pointer shrink-0"
              >
                Confirm Qty
              </button>
            </div>
          </div>
        )}

        {/* Task 1 (APX-2026-0842): $72 Local Tax Error Resolution */}
        {taxStillOpen && !isTerminal && (
          <div className="border border-[#FECACA] bg-[#FEF2F2] rounded-[4px] p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#B91C1C]">
                Local Tax Overcharge (+$72.00)
              </span>
              <span className="num text-[10px] text-[#B91C1C]">$180 vs $108</span>
            </div>
            <p className="text-[11px] text-[#7F1D1D] leading-snug">
              State Tax (9%) matches at $108.00, but Local Tax (9%) is billed at $180.00 instead of $108.00. Expected total: <span className="num font-semibold">$1,416.00</span>.
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onUpdateField(
                    invoice.id,
                    'localTax',
                    '108.00',
                    'OCR misread',
                    'Corrected Local Tax from $180.00 to 9% = $108.00 ($1,416.00 total).',
                  )
                }
                className="bg-[#111827] hover:bg-[#1F2937] text-white text-[11px] font-medium px-2.5 py-1 rounded-[3px] cursor-pointer"
              >
                Adjust to $108.00
              </button>
              <button
                type="button"
                onClick={() => setModalMode('hold')}
                className="bg-white border border-[#FECACA] text-[#B91C1C] text-[11px] font-medium px-2.5 py-1 rounded-[3px] cursor-pointer"
              >
                Hold for Corrected Bill
              </button>
              <button
                type="button"
                onClick={() => setModalMode('override_tax')}
                className="bg-white border border-[#D1D5DB] text-[#374151] text-[11px] font-medium px-2.5 py-1 rounded-[3px] cursor-pointer"
              >
                Override
              </button>
            </div>
          </div>
        )}

        {/* Task 2 (NSF-9914): Multi-Source Structured Conflict Diff */}
        {invoice.conflictRows && invoice.conflictSummary && !isTerminal && (
          <ConflictDiffCard
            rows={invoice.conflictRows}
            arithmeticRemainderNote={invoice.conflictSummary.arithmeticRemainderNote}
          />
        )}

        {/* Stretch Row 6 (VLT-2026-0091): Missing PO 1-click dropdown */}
        {isMissingPo && !isTerminal && (
          <div className="border border-[#FDE68A] bg-[#FFFBEB] rounded-[4px] p-3 space-y-2">
            <div className="text-[11px] font-semibold text-[#B45309]">
              Link Existing PO or Approve Non-PO
            </div>
            <p className="text-[11px] text-[#92400E] leading-snug">
              {invoice.missingPoNote}
            </p>
            <div className="flex items-center gap-2">
              <select
                value={selectedPoLink}
                onChange={(e) => setSelectedPoLink(e.target.value)}
                className="num flex-1 text-[11px] px-2 py-1.5 bg-white border border-[#D1D5DB] rounded-[3px] focus:outline-none focus:border-[#111827]"
              >
                {(invoice.availablePos ?? []).map((po) => (
                  <option key={po} value={po}>
                    {po}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  onUpdateField(
                    invoice.id,
                    'poNumber',
                    selectedPoLink,
                    'Wrong PO',
                    `Linked ${selectedPoLink} via 1-click PO dropdown.`,
                  )
                }
                className="bg-[#111827] text-white text-[11px] font-medium px-2.5 py-1.5 rounded-[3px] cursor-pointer shrink-0"
              >
                Link PO
              </button>
            </div>
          </div>
        )}

        {/* Verification Checks */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
              Verification Checks
            </span>
            <span className="num text-[10px] text-[#6B7280]">
              {invoice.checks.filter((c) => c.status === 'pass').length}/{invoice.checks.length} pass
            </span>
          </div>
          <div className="border border-[#E5E7EB] rounded-[4px] divide-y divide-[#E5E7EB]">
            {invoice.checks.map((check) => {
              const Icon =
                check.status === 'pass'
                  ? CheckCircle2
                  : check.status === 'fail'
                    ? XCircle
                    : check.status === 'warn'
                      ? AlertTriangle
                      : MinusCircle
              const cls =
                check.status === 'pass'
                  ? 'text-[#15803D]'
                  : check.status === 'fail'
                    ? 'text-[#B91C1C]'
                    : check.status === 'warn'
                      ? 'text-[#B45309]'
                      : 'text-[#6B7280]'
              return (
                <div key={check.id} className="px-3 py-2 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <Icon className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${cls}`} />
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[#111827]">{check.label}</div>
                      <div className="num text-[10px] text-[#6B7280] mt-0.5">{check.detail}</div>
                    </div>
                  </div>
                  <span className="num text-[9px] text-[#9CA3AF] shrink-0 mt-0.5">
                    {check.latencyMs}ms
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Extracted Fields */}
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] mb-1.5">
            Extracted Fields (Click to highlight region)
          </div>
          <div className="border border-[#E5E7EB] rounded-[4px] divide-y divide-[#E5E7EB]">
            {ORDERED_KEYS.map((key) => {
              const f = invoice.fields[key]
              if (!f) return null
              const isMoney =
                key === 'subtotal' || key === 'stateTax' || key === 'localTax' || key === 'total'
              const isActive = activeField === key
              const isEditing = editingField === key

              return (
                <div
                  key={key}
                  onMouseEnter={() => onSelectField(key)}
                  onMouseLeave={() => {
                    if (!isEditing) onSelectField(null)
                  }}
                  onClick={() => {
                    onSelectField(key)
                    onInspectField(invoice, key)
                  }}
                  className={`px-3 py-2 cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-[#F3F4F6]'
                      : f.abstained
                        ? 'bg-[#FFFBEB]/60'
                        : 'bg-white hover:bg-[#F7F8F9]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-medium text-[#6B7280] flex items-center gap-1.5">
                      <span>{f.label}</span>
                      {f.edited && (
                        <span className="num text-[9px] px-1 bg-[#E5E7EB] text-[#111827] rounded-[2px]">
                          EDITED
                        </span>
                      )}
                      {f.abstained && (
                        <span className="num text-[9px] px-1 bg-[#FEF3C7] text-[#B45309] rounded-[2px]">
                          ABSTAINED
                        </span>
                      )}
                    </span>
                    {!isEditing && !isTerminal && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setEditingField(key)
                          setDraftVal(f.value)
                          setDraftReason('OCR misread')
                        }}
                        className="text-[#9CA3AF] hover:text-[#111827] cursor-pointer"
                        title={`Edit ${f.label}`}
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {!isEditing ? (
                    <div className="flex items-baseline justify-between gap-2 mt-0.5">
                      <span
                        className={`num text-[12px] font-medium ${
                          f.abstained || f.uncertain ? 'text-[#B45309] italic' : 'text-[#111827]'
                        }`}
                      >
                        {f.value
                          ? isMoney && !Number.isNaN(Number(f.value))
                            ? formatMoney(Number(f.value))
                            : f.value
                          : 'Blank — verify scan'}
                      </span>
                      <span className="num text-[9px] text-[#9CA3AF] shrink-0">
                        {f.regionTag.split('·')[0].trim()}
                      </span>
                    </div>
                  ) : (
                    <div className="mt-1.5 space-y-1.5" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        autoFocus
                        value={draftVal}
                        onChange={(e) => setDraftVal(e.target.value)}
                        className="num w-full px-2 py-1 text-[11px] bg-white border border-[#111827] rounded-[3px] focus:outline-none"
                      />
                      <div className="text-[10px] text-[#6B7280]">
                        Updating field value. Pick a quick reason for the audit log:
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {REASON_CODES.map((code) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setDraftReason(code)}
                            className={`text-[10px] px-1.5 py-0.5 rounded-[2px] border cursor-pointer ${
                              draftReason === code
                                ? 'bg-[#111827] text-white border-[#111827]'
                                : 'bg-white text-[#6B7280] border-[#D1D5DB]'
                            }`}
                          >
                            {code}
                          </button>
                        ))}
                      </div>
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingField(null)}
                          className="p-1 border border-[#D1D5DB] rounded-[3px] bg-white text-[#6B7280] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => saveInlineEdit(key)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#111827] text-white text-[10px] font-medium rounded-[3px] cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>Save</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="px-4 py-3 border-t border-[#E5E7EB] bg-[#F7F8F9] space-y-2">
        {blockedHint && (
          <div className="text-[10px] text-[#B91C1C] font-medium">{blockedHint}</div>
        )}

        {isTerminal ? (
          <div className="flex items-center justify-between text-[11px]">
            <div>
              <div className="font-semibold text-[#111827] capitalize">
                {invoice.status}
              </div>
              <div className="num text-[10px] text-[#6B7280]">
                {invoice.lastActor ?? 'pipeline'}
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenAudit}
              className="text-[11px] font-medium px-2.5 py-1.5 rounded-[3px] border border-[#D1D5DB] bg-white text-[#111827] cursor-pointer"
            >
              Inspect Audit JSON
            </button>
          </div>
        ) : isConflict ? (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setModalMode('hold')}
              className="w-full bg-[#B45309] hover:bg-[#92400E] text-white text-[12px] font-medium py-2 rounded-[4px] cursor-pointer"
            >
              Hold &amp; Flag Vendor <kbd className="ml-1.5 bg-[#92400E] border-[#FDE68A]/40 text-white">H</kbd>
            </button>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setModalMode('override_conflict')}
                className="bg-white hover:bg-[#F3F4F6] text-[#111827] border border-[#D1D5DB] text-[11px] font-medium py-1.5 rounded-[4px] cursor-pointer"
              >
                Override &amp; Approve
              </button>
              <button
                type="button"
                onClick={() => setModalMode('reject')}
                className="bg-white hover:bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] text-[11px] font-medium py-1.5 rounded-[4px] cursor-pointer"
              >
                Reject
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={handlePrimaryClick}
              title={
                approveBlocked
                  ? 'Blocked until exceptions are resolved'
                  : 'Approve & Queue Wire (Shortcut: A)'
              }
              className={`w-full text-[12px] font-medium py-2 rounded-[4px] cursor-pointer transition-colors ${
                shakeApprove ? 'shake-once' : ''
              } ${
                approveBlocked
                  ? 'bg-[#E5E7EB] text-[#6B7280] cursor-not-allowed'
                  : exceedsCap
                    ? 'bg-[#111827] hover:bg-[#1F2937] text-white'
                    : 'bg-[#15803D] hover:bg-[#166534] text-white'
              }`}
            >
              {isUploadedIncomplete
                ? 'Blocked — Enter Key Fields First'
                : qtyStillAbstained
                  ? 'Blocked — Verify Line 3 Qty First'
                : taxStillOpen
                  ? 'Blocked — Resolve $72 Tax Error'
                  : isMissingPo
                    ? 'Approve as Non-PO Expense'
                    : exceedsCap
                      ? `Sign Off & Queue Wire (${formatMoney(invoice.statedTotal)})`
                      : `Approve & Queue Wire`}
            </button>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setModalMode('hold')}
                className="bg-white hover:bg-[#F3F4F6] text-[#374151] border border-[#D1D5DB] text-[11px] font-medium py-1.5 rounded-[4px] cursor-pointer"
              >
                Hold &amp; Flag
              </button>
              <button
                type="button"
                onClick={() => setModalMode('reject')}
                className="bg-white hover:bg-[#FEF2F2] text-[#B91C1C] border border-[#E5E7EB] text-[11px] font-medium py-1.5 rounded-[4px] cursor-pointer"
              >
                Reject
              </button>
            </div>
          </div>
        )}
      </div>

      {modalMode && (
        <OverrideModal
          mode={modalMode}
          invoice={invoice}
          payoutThreshold={payoutThreshold}
          onClose={() => setModalMode(null)}
          onConfirm={(reason, note) => {
            if (modalMode === 'override_tax') {
              onUpdateField(invoice.id, 'localTax', '180.00', reason, note)
            } else if (modalMode === 'override_conflict' || modalMode === 'non_po_approve') {
              onResolve(invoice.id, 'override_approve', reason, note)
            } else if (modalMode === 'high_stakes_approve') {
              onResolve(
                invoice.id,
                'approve',
                'Manual threshold sign-off',
                note || `Verified bank ref ${invoice.vendorBankRef} & ${invoice.poNumber}`,
              )
            } else if (modalMode === 'hold') {
              onResolve(invoice.id, 'hold', reason, note)
            } else {
              onResolve(invoice.id, 'reject', reason, note)
            }
            setModalMode(null)
          }}
        />
      )}
    </div>
  )
}
