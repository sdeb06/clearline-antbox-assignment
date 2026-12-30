import { useState } from 'react'
import { X } from 'lucide-react'
import { REASON_CODES, formatMoney } from '../data/seedData'
import { InvoiceRecord, ReasonCode } from '../types/ledger'

export type ModalMode =
  | 'high_stakes_approve'
  | 'override_conflict'
  | 'override_tax'
  | 'non_po_approve'
  | 'hold'
  | 'reject'

interface OverrideModalProps {
  mode: ModalMode
  invoice: InvoiceRecord
  payoutThreshold: number
  onClose: () => void
  onConfirm: (reason: ReasonCode, note: string) => void
}

export function OverrideModal({
  mode,
  invoice,
  payoutThreshold,
  onClose,
  onConfirm,
}: OverrideModalProps) {
  const defaultReason: ReasonCode =
    mode === 'non_po_approve'
      ? 'Non-PO expense'
      : mode === 'override_conflict'
        ? 'Approved one-time fee'
        : mode === 'override_tax'
          ? 'Updated rate card'
          : 'Approved one-time fee'

  const [reason, setReason] = useState<ReasonCode>(defaultReason)
  const [note, setNote] = useState('')
  const [checked, setChecked] = useState(false)

  const meta = {
    high_stakes_approve: {
      title: 'Manual Sign-Off Required',
      subtitle: `High-value payout (${formatMoney(invoice.statedTotal)} exceeds your ${formatMoney(payoutThreshold)} cap). All 4 checks passed, but payouts over ${formatMoney(payoutThreshold)} always require manual sign-off.`,
      cta: `Release Wire (${formatMoney(invoice.statedTotal)})`,
      ctaCls: 'bg-[#15803D] hover:bg-[#166534] text-white',
      showReasons: false,
      requireNote: false,
      checkboxLabel: `Verified vendor bank ref & ${invoice.poNumber ?? 'PO'} match`,
    },
    override_conflict: {
      title: 'Finance Head Override — Multi-Source Conflict',
      subtitle: `Approving ${formatMoney(invoice.statedTotal)} overrides PO-4910 cap (+$1,600.00 / +43.2%) and duplicate wire flag NSF-9880.`,
      cta: 'Override & Release Wire',
      ctaCls: 'bg-[#111827] hover:bg-[#1F2937] text-white',
      showReasons: true,
      requireNote: true,
      checkboxLabel:
        'Finance Head sign-off confirmed: verified Shipment #1 is not a duplicate of NSF-9880.',
    },
    override_tax: {
      title: 'Override Local Tax Discrepancy (+$72.00)',
      subtitle:
        'Local Tax is billed at $180.00 vs $108.00 expected (9%). Select a reason code or adjust to $108.00 instead.',
      cta: 'Save Override & Log',
      ctaCls: 'bg-[#111827] hover:bg-[#1F2937] text-white',
      showReasons: true,
      requireNote: true,
      checkboxLabel: null,
    },
    non_po_approve: {
      title: 'Approve as Non-PO Expense',
      subtitle: `No matching PO found for ${invoice.vendorName}. Record a brief note justifying this spend.`,
      cta: `Approve ${formatMoney(invoice.statedTotal)}`,
      ctaCls: 'bg-[#111827] hover:bg-[#1F2937] text-white',
      showReasons: true,
      requireNote: true,
      checkboxLabel: null,
    },
    hold: {
      title: `Hold & Flag ${invoice.invoiceNumber}`,
      subtitle: 'Removes bill from the ACH wire queue until the vendor responds.',
      cta: 'Hold & Flag Vendor',
      ctaCls: 'bg-[#B45309] hover:bg-[#92400E] text-white',
      showReasons: true,
      requireNote: true,
      checkboxLabel: null,
    },
    reject: {
      title: `Reject ${invoice.invoiceNumber}`,
      subtitle: 'Declines this bill permanently and logs the dispute reason.',
      cta: 'Reject Invoice',
      ctaCls: 'bg-[#B91C1C] hover:bg-[#991B1B] text-white',
      showReasons: true,
      requireNote: true,
      checkboxLabel: null,
    },
  }[mode]

  const canSubmit =
    (!meta.checkboxLabel || checked) && (!meta.requireNote || note.trim().length >= 3)

  return (
    <div className="fixed inset-0 z-50 bg-[#111827]/40 flex items-center justify-center p-4">
      <div className="bg-white border border-[#D1D5DB] rounded-[6px] shadow-lg w-full max-w-md overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-start justify-between gap-3">
          <div>
            <h3 className="text-[13px] font-semibold text-[#111827]">{meta.title}</h3>
            <p className="text-[11px] text-[#6B7280] mt-0.5 leading-snug">{meta.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-[#9CA3AF] hover:text-[#111827] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 text-[12px]">
          <div className="bg-[#F7F8F9] border border-[#E5E7EB] rounded-[4px] px-3 py-2 flex items-center justify-between">
            <div className="min-w-0">
              <div className="font-medium text-[#111827] truncate">{invoice.vendorName}</div>
              <div className="num text-[10px] text-[#6B7280]">
                {invoice.invoiceNumber} · {invoice.vendorBankRef}
              </div>
            </div>
            <div className="num text-[14px] font-bold text-[#111827] shrink-0 ml-2">
              {formatMoney(invoice.statedTotal)}
            </div>
          </div>

          {meta.showReasons && (
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] mb-1.5">
                Reason Code
              </div>
              <div className="flex flex-wrap gap-1.5">
                {REASON_CODES.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setReason(code)}
                    className={`text-[11px] px-2 py-1 rounded-[3px] border cursor-pointer ${
                      reason === code
                        ? 'bg-[#111827] text-white border-[#111827]'
                        : 'bg-white text-[#374151] border-[#D1D5DB] hover:border-[#111827]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] mb-1">
              Audit Note {meta.requireNote ? '(required)' : '(optional)'}
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                mode === 'hold'
                  ? 'e.g., Requested revised invoice correcting +$72 tax overcharge.'
                  : 'Short explanation written to immutable audit log…'
              }
              className="w-full px-2.5 py-1.5 text-[12px] border border-[#D1D5DB] rounded-[4px] focus:outline-none focus:border-[#111827] resize-none"
            />
          </div>

          {meta.checkboxLabel && (
            <label className="flex items-start gap-2 bg-[#FFFBEB] border border-[#FDE68A] rounded-[4px] p-2.5 text-[11px] text-[#111827] cursor-pointer">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
                className="mt-0.5 accent-[#111827]"
              />
              <span>{meta.checkboxLabel}</span>
            </label>
          )}
        </div>

        <div className="px-4 py-2.5 bg-[#F7F8F9] border-t border-[#E5E7EB] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="text-[11px] font-medium px-3 py-1.5 rounded-[4px] border border-[#D1D5DB] bg-white text-[#374151] hover:text-[#111827] cursor-pointer"
          >
            Cancel <kbd className="ml-1">Esc</kbd>
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => onConfirm(reason, note.trim())}
            className={`text-[11px] font-medium px-3.5 py-1.5 rounded-[4px] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${meta.ctaCls}`}
          >
            {meta.cta}
          </button>
        </div>
      </div>
    </div>
  )
}
