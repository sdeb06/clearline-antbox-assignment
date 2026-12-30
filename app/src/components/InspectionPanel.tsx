import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  MinusCircle,
  ShieldAlert,
  Pencil,
  Check,
  X,
  Clock,
  Link2,
} from 'lucide-react'
import { REASON_CHIPS, formatMoney } from '../data/seedData'
import { FieldKey, InvoiceRecord, ReasonChip } from '../types/ledger'
import { ConflictDiffCard } from './ConflictDiffCard'
import { ModalMode, OverrideModal } from './OverrideModal'

interface InspectionPanelProps {
  invoice: InvoiceRecord
  payoutThreshold: number
  activeField: FieldKey | null
  slowFallbackActive: boolean
  onSelectField: (field: FieldKey | null) => void
  onUpdateField: (
    invoiceId: string,
    fieldKey: FieldKey,
    newValue: string,
    reason: ReasonChip,
    note?: string,
  ) => void
  onResolve: (
    invoiceId: string,
    action: 'approve' | 'override_approve' | 'hold' | 'reject',
    reason?: ReasonChip,
    note?: string,
  ) => void
  onExitSlowFallback: () => void
  onOpenAuditLog: () => void
}

const ORDERED_FIELDS: FieldKey[] = [
  'vendor',
  'invoiceNumber',
  'poNumber',
  'dueDate',
  'subtotal',
  'tax',
  'total',
]

export function InspectionPanel({
  invoice,
  payoutThreshold,
  activeField,
  slowFallbackActive,
  onSelectField,
  onUpdateField,
  onResolve,
  onExitSlowFallback,
  onOpenAuditLog,
}: InspectionPanelProps) {
  const [editingField, setEditingField] = useState<FieldKey | null>(null)
  const [draftValue, setDraftValue] = useState('')
  const [draftReason, setDraftReason] = useState<ReasonChip>('OCR misread')
  const [blurTaxInput, setBlurTaxInput] = useState('')
  const [poLinkInput, setPoLinkInput] = useState('')
  const [modalMode, setModalMode] = useState<ModalMode | null>(null)
  const [manualFallbackForm, setManualFallbackForm] = useState({
    vendor: invoice.vendorName,
    invNo: invoice.invoiceNumber,
    dueDate: invoice.dueDate,
    total: '',
  })

  useEffect(() => {
    setEditingField(null)
    setBlurTaxInput('')
    setPoLinkInput('')
    setModalMode(null)
    setManualFallbackForm({
      vendor: invoice.vendorName,
      invNo: invoice.invoiceNumber,
      dueDate: invoice.dueDate,
      total: '',
    })
  }, [invoice.id, invoice.vendorName, invoice.invoiceNumber, invoice.dueDate])

  if (slowFallbackActive) {
    return (
      <div className="w-[430px] shrink-0 bg-white flex flex-col overflow-hidden">
        <div className="p-5 border-b border-[#E4E7EC] bg-[#FFFBEB]">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-[#B45309]">
            <Clock className="w-4 h-4" />
            <span>Slow extraction fallback (&gt; 8s elapsed)</span>
          </div>
          <p className="text-[12px] text-[#92400E] mt-1.5 leading-relaxed">
            Still reading this scan (taking longer than usual). Keep waiting, or fill the 4 key fields manually to finish now.
          </p>
        </div>

        <div className="p-5 space-y-3 flex-1 overflow-y-auto">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
            Quick manual fallback (Failure Matrix #5)
          </div>
          {[
            { key: 'vendor', label: 'Vendor name', val: manualFallbackForm.vendor },
            { key: 'invNo', label: 'Invoice #', val: manualFallbackForm.invNo },
            { key: 'dueDate', label: 'Due date', val: manualFallbackForm.dueDate },
            { key: 'total', label: 'Total amount ($)', val: manualFallbackForm.total, placeholder: 'Enter from PDF on left' },
          ].map((f) => (
            <div key={f.key}>
              <label className="block text-[11px] font-medium text-[#4B5563] mb-1">
                {f.label}
              </label>
              <input
                type="text"
                value={f.val}
                placeholder={f.placeholder}
                onChange={(e) =>
                  setManualFallbackForm((prev) => ({ ...prev, [f.key]: e.target.value }))
                }
                className="num w-full px-3 py-1.5 text-[13px] border border-[#D1D5DB] rounded-[5px] focus:outline-none focus:border-[#111827]"
              />
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-[#E4E7EC] bg-[#F8F9FA] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onExitSlowFallback}
            className="text-[12px] font-medium text-[#4B5563] hover:text-[#111827] underline cursor-pointer"
          >
            Return to parsed view
          </button>
          <button
            type="button"
            onClick={onExitSlowFallback}
            className="bg-[#111827] hover:bg-[#1F2937] text-white text-[12px] font-medium px-3.5 py-2 rounded-[5px] cursor-pointer"
          >
            Resume Automated Check
          </button>
        </div>
      </div>
    )
  }

  const isTerminal = ['approved', 'held', 'rejected'].includes(invoice.status)
  const hasUncertainTax = invoice.fields.tax.uncertain
  const hasConflict = invoice.status === 'conflict'
  const isMissingPo = invoice.scenario === 'missing_po' && !invoice.poNumber
  const exceedsThreshold = !hasUncertainTax && invoice.total > payoutThreshold

  const statusTone =
    invoice.status === 'approved'
      ? {
          bg: 'bg-[#F0FDF4] border-[#BBF7D0]',
          text: 'text-[#15803D]',
          icon: CheckCircle2,
        }
      : invoice.status === 'conflict' || invoice.status === 'rejected'
        ? {
            bg: 'bg-[#FEF2F2] border-[#FECACA]',
            text: 'text-[#B91C1C]',
            icon: XCircle,
          }
        : hasUncertainTax || isMissingPo || exceedsThreshold || invoice.status === 'held'
          ? {
              bg: 'bg-[#FFFBEB] border-[#FDE68A]',
              text: 'text-[#B45309]',
              icon: exceedsThreshold && !hasUncertainTax && !isMissingPo ? ShieldAlert : AlertTriangle,
            }
          : {
              bg: 'bg-[#F0FDF4] border-[#BBF7D0]',
              text: 'text-[#15803D]',
              icon: CheckCircle2,
            }

  const StatusIcon = statusTone.icon

  const startEdit = (key: FieldKey) => {
    setEditingField(key)
    setDraftValue(invoice.fields[key].value)
    setDraftReason('OCR misread')
  }

  const saveEdit = (key: FieldKey) => {
    if (!draftValue.trim()) return
    onUpdateField(invoice.id, key, draftValue, draftReason)
    setEditingField(null)
  }

  const confirmBlurTax = () => {
    const cleaned = blurTaxInput.replace(/[^0-9.]/g, '')
    if (!cleaned || Number.isNaN(Number(cleaned))) return
    onUpdateField(
      invoice.id,
      'tax',
      Number(cleaned).toFixed(2),
      'Verified against scan',
      'Confirmed smudged tax line against zoomed receipt.',
    )
    setBlurTaxInput('')
  }

  const submitPoLink = () => {
    if (!poLinkInput.trim()) return
    onUpdateField(
      invoice.id,
      'poNumber',
      poLinkInput.trim(),
      'Wrong PO',
      'Manually linked PO for missing-PO invoice.',
    )
    setPoLinkInput('')
  }

  const handlePrimaryApprove = () => {
    if (hasConflict) {
      setModalMode('override_approve')
      return
    }
    if (isMissingPo) {
      setModalMode('non_po_approve')
      return
    }
    if (exceedsThreshold) {
      setModalMode('high_stakes_approve')
      return
    }
    onResolve(invoice.id, 'approve', 'Verified against scan', '3/3 deterministic checks passed.')
  }

  return (
    <div className="w-[440px] shrink-0 bg-white flex flex-col overflow-hidden">
      {/* Status Banner (replaces abstract % badge!) */}
      <div className={`px-5 py-3.5 border-b ${statusTone.bg}`}>
        <div className="flex items-start justify-between gap-2">
          <div className={`flex items-center gap-1.5 text-[13px] font-semibold ${statusTone.text}`}>
            <StatusIcon className="w-4 h-4 shrink-0" />
            <span>
              {exceedsThreshold && !isTerminal && !hasConflict && !hasUncertainTax && !isMissingPo
                ? `Verified — Sign-off required (> ${formatMoney(payoutThreshold)})`
                : invoice.statusHeadline}
            </span>
          </div>
          {isTerminal && (
            <button
              type="button"
              onClick={onOpenAuditLog}
              className="text-[11px] font-medium underline text-[#111827] shrink-0 cursor-pointer"
            >
              View log
            </button>
          )}
        </div>
        <p className="text-[12px] text-[#374151] mt-1 leading-snug">
          {exceedsThreshold && !isTerminal && !hasConflict && !hasUncertainTax && !isMissingPo
            ? `Irreversible payout > ${formatMoney(payoutThreshold)} threshold. All 3 checks passed, but manual sign-off is required before queueing payment.`
            : invoice.statusSummary}
        </p>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {/* Conflict Diff Card */}
        {invoice.conflict && !isTerminal && (
          <ConflictDiffCard conflict={invoice.conflict} />
        )}

        {/* Low-confidence scan inline input gate */}
        {hasUncertainTax && !isTerminal && (
          <div className="border border-[#FDE68A] bg-[#FFFBEB] rounded-[6px] p-3.5 space-y-2.5">
            <div className="text-[12px] font-semibold text-[#B45309]">
              Unreadable field — human confirmation required
            </div>
            <p className="text-[12px] text-[#92400E] leading-snug">
              Couldn't read tax line cleanly — verify against scan before approving. Left blank rather than guessed.
            </p>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <span className="num absolute left-2.5 top-1/2 -translate-y-1/2 text-[12px] text-[#4B5563]">
                  $
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={blurTaxInput}
                  onChange={(e) => setBlurTaxInput(e.target.value)}
                  placeholder="Enter tax (scan shows 63.60)"
                  className="num w-full pl-6 pr-2.5 py-1.5 text-[13px] bg-white border border-[#D97706] rounded-[5px] text-[#111827] focus:outline-none focus:ring-1 focus:ring-[#B45309]"
                />
              </div>
              <button
                type="button"
                onClick={confirmBlurTax}
                disabled={!blurTaxInput.trim()}
                className="bg-[#111827] hover:bg-[#1F2937] disabled:opacity-40 text-white text-[12px] font-medium px-3 py-1.5 rounded-[5px] cursor-pointer shrink-0"
              >
                Confirm Tax
              </button>
            </div>
            <button
              type="button"
              onClick={() => setBlurTaxInput('63.60')}
              className="text-[11px] font-medium text-[#92400E] underline underline-offset-2 cursor-pointer"
            >
              Fill value from scan zoom ($63.60)
            </button>
          </div>
        )}

        {/* Missing PO fallback */}
        {isMissingPo && !isTerminal && (
          <div className="border border-[#FDE68A] bg-[#FFFBEB] rounded-[6px] p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#B45309]">
              <Link2 className="w-3.5 h-3.5" />
              <span>Missing PO — Fallback mode</span>
            </div>
            <p className="text-[12px] text-[#92400E] leading-snug">
              {invoice.missingPoNote}
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={poLinkInput}
                onChange={(e) => setPoLinkInput(e.target.value)}
                placeholder="e.g., PO #4952"
                className="num flex-1 px-2.5 py-1.5 text-[12px] bg-white border border-[#D1D5DB] rounded-[5px] text-[#111827] focus:outline-none focus:border-[#111827]"
              />
              <button
                type="button"
                onClick={submitPoLink}
                disabled={!poLinkInput.trim()}
                className="bg-[#111827] hover:bg-[#1F2937] disabled:opacity-40 text-white text-[12px] font-medium px-3 py-1.5 rounded-[5px] cursor-pointer"
              >
                Link PO
              </button>
            </div>
          </div>
        )}

        {/* Verification Checks */}
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] mb-2">
            Deterministic Checks
          </div>
          <div className="border border-[#E4E7EC] rounded-[6px] divide-y divide-[#E4E7EC]">
            {invoice.checks.map((check) => {
              const icon =
                check.status === 'pass' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                ) : check.status === 'fail' ? (
                  <XCircle className="w-3.5 h-3.5 text-[#B91C1C] shrink-0" />
                ) : check.status === 'warn' ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
                ) : (
                  <MinusCircle className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                )
              return (
                <div key={check.id} className="px-3 py-2 flex items-start gap-2.5">
                  <div className="mt-0.5">{icon}</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[12px] font-medium text-[#111827]">{check.label}</div>
                    <div className="num text-[11px] text-[#4B5563] mt-0.5">{check.detail}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Extracted Fields with Bounding Box Sync */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
              Extracted Fields (Click to highlight)
            </span>
            <span className="text-[10px] text-[#6B7280]">Hover previews box</span>
          </div>

          <div className="border border-[#E4E7EC] rounded-[6px] divide-y divide-[#E4E7EC]">
            {ORDERED_FIELDS.map((key) => {
              const field = invoice.fields[key]
              const isMoney = key === 'subtotal' || key === 'tax' || key === 'total'
              const isActive = activeField === key
              const isEditing = editingField === key

              return (
                <div
                  key={key}
                  onMouseEnter={() => onSelectField(key)}
                  onMouseLeave={() => {
                    if (!isEditing) onSelectField(null)
                  }}
                  onClick={() => onSelectField(key)}
                  className={`px-3 py-2.5 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#F3F4F6]'
                      : field.uncertain
                        ? 'bg-[#FFFBEB]/60 hover:bg-[#FFFBEB]'
                        : 'bg-white hover:bg-[#F8F9FA]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#4B5563] flex items-center gap-1.5">
                      <span>{field.label}</span>
                      {field.edited && (
                        <span className="text-[9px] font-semibold uppercase px-1 py-0.5 rounded-[3px] bg-[#E5E7EB] text-[#111827]">
                          Edited
                        </span>
                      )}
                      {field.uncertain && (
                        <span className="text-[9px] font-semibold uppercase px-1 py-0.5 rounded-[3px] bg-[#FEF3C7] text-[#B45309]">
                          Verify
                        </span>
                      )}
                    </span>

                    {!isEditing && !isTerminal && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          startEdit(key)
                        }}
                        className="text-[#6B7280] hover:text-[#111827] p-0.5 rounded cursor-pointer"
                        title={`Edit ${field.label}`}
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {!isEditing ? (
                    <div className="flex items-baseline justify-between gap-2 mt-0.5">
                      <span
                        className={`text-[13px] ${
                          isMoney || key === 'invoiceNumber' || key === 'poNumber'
                            ? 'num font-medium'
                            : 'font-medium'
                        } ${field.uncertain ? 'text-[#B45309] italic' : 'text-[#111827]'}`}
                      >
                        {field.value
                          ? isMoney && !Number.isNaN(Number(field.value))
                            ? formatMoney(Number(field.value))
                            : field.value
                          : 'Left blank — enter manually'}
                      </span>
                      <span className="text-[10px] text-[#6B7280] shrink-0">
                        {field.citation}
                      </span>
                    </div>
                  ) : (
                    <div
                      className="mt-2 space-y-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        autoFocus
                        value={draftValue}
                        onChange={(e) => setDraftValue(e.target.value)}
                        className="num w-full px-2.5 py-1 text-[12px] bg-white border border-[#111827] rounded-[4px] focus:outline-none"
                      />
                      <div className="flex flex-wrap gap-1">
                        {REASON_CHIPS.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => setDraftReason(chip)}
                            className={`text-[10px] px-1.5 py-0.5 rounded-[3px] border cursor-pointer ${
                              draftReason === chip
                                ? 'bg-[#111827] text-white border-[#111827]'
                                : 'bg-white text-[#4B5563] border-[#D1D5DB]'
                            }`}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingField(null)}
                          className="p-1 text-[#4B5563] hover:text-[#111827] border border-[#D1D5DB] rounded-[4px] bg-white cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(key)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-[#111827] text-white rounded-[4px] cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>Save &amp; Log</span>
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
      <div className="px-5 py-3.5 bg-[#F8F9FA] border-t border-[#E4E7EC]">
        {isTerminal ? (
          <div className="flex items-center justify-between text-[12px]">
            <div>
              <div className="font-semibold text-[#111827] capitalize">
                Status: {invoice.status}
              </div>
              <div className="text-[11px] text-[#4B5563]">
                {invoice.lastActor ?? 'Maya Patel (Ops Mgr)'}
                {invoice.lastReason ? ` · ${invoice.lastReason}` : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenAuditLog}
              className="text-[12px] font-medium px-3 py-1.5 rounded-[5px] border border-[#D1D5DB] bg-white text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
            >
              Inspect Audit Trail
            </button>
          </div>
        ) : hasConflict ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setModalMode('override_approve')}
              className="w-full bg-[#111827] hover:bg-[#1F2937] text-white text-[13px] font-medium py-2 rounded-[5px] transition-colors cursor-pointer"
            >
              Override &amp; Approve with Note
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setModalMode('hold')}
                className="bg-white hover:bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] text-[12px] font-medium py-1.5 rounded-[5px] transition-colors cursor-pointer"
              >
                Hold &amp; Flag Vendor
              </button>
              <button
                type="button"
                onClick={() => setModalMode('reject')}
                className="bg-white hover:bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] text-[12px] font-medium py-1.5 rounded-[5px] transition-colors cursor-pointer"
              >
                Reject
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              disabled={hasUncertainTax}
              onClick={handlePrimaryApprove}
              className={`w-full text-[13px] font-medium py-2 rounded-[5px] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                exceedsThreshold
                  ? 'bg-[#111827] hover:bg-[#1F2937] text-white'
                  : 'bg-[#15803D] hover:bg-[#166534] text-white'
              }`}
            >
              {hasUncertainTax
                ? 'Blocked — Verify Tax Line First'
                : isMissingPo
                  ? 'Approve as Non-PO Expense'
                  : exceedsThreshold
                    ? `Sign Off & Queue ${formatMoney(invoice.total)}`
                    : 'Approve & Queue Payment'}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setModalMode('hold')}
                className="bg-white hover:bg-[#F3F4F6] text-[#4B5563] border border-[#D1D5DB] text-[12px] font-medium py-1.5 rounded-[5px] transition-colors cursor-pointer"
              >
                Hold for Review
              </button>
              <button
                type="button"
                onClick={() => setModalMode('reject')}
                className="bg-white hover:bg-[#FEF2F2] text-[#B91C1C] border border-[#E4E7EC] text-[12px] font-medium py-1.5 rounded-[5px] transition-colors cursor-pointer"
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
            if (modalMode === 'override_approve' || modalMode === 'non_po_approve') {
              onResolve(invoice.id, 'override_approve', reason, note)
            } else if (modalMode === 'high_stakes_approve') {
              onResolve(invoice.id, 'approve', reason, note || `Manual sign-off above ${formatMoney(payoutThreshold)}`)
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
