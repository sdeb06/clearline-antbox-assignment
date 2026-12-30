import { useState } from 'react'
import { X, ShieldAlert, AlertTriangle, XCircle } from 'lucide-react'
import { REASON_CHIPS, formatMoney } from '../data/seedData'
import { InvoiceRecord, ReasonChip } from '../types/ledger'

export type ModalMode = 'override_approve' | 'high_stakes_approve' | 'hold' | 'reject' | 'non_po_approve'

interface OverrideModalProps {
  mode: ModalMode
  invoice: InvoiceRecord
  payoutThreshold: number
  onClose: () => void
  onConfirm: (reason: ReasonChip, note: string) => void
}

export function OverrideModal({
  mode,
  invoice,
  payoutThreshold,
  onClose,
  onConfirm,
}: OverrideModalProps) {
  const defaultReason: ReasonChip =
    mode === 'non_po_approve'
      ? 'Approved non-PO spend'
      : mode === 'high_stakes_approve'
        ? 'Verified against scan'
        : 'Updated rate card'

  const [reason, setReason] = useState<ReasonChip>(defaultReason)
  const [note, setNote] = useState('')
  const [confirmedAmount, setConfirmedAmount] = useState(false)

  const config = {
    override_approve: {
      title: 'Override warning & approve payout',
      subtitle: `Record why you are approving ${formatMoney(invoice.total)} despite the PO variance (+$350.00).`,
      cta: 'Override & Approve',
      ctaCls: 'bg-[#111827] hover:bg-[#1F2937] text-white',
      icon: AlertTriangle,
      iconCls: 'text-[#B45309]',
      requireCheckbox: true,
      requireNote: true,
      showReasons: true,
    },
    high_stakes_approve: {
      title: 'Mandatory sign-off — High-stakes payout',
      subtitle: `This payout exceeds your ${formatMoney(payoutThreshold)} policy threshold. All 3 extraction checks passed, but explicit human confirmation is required.`,
      cta: `Confirm & Queue ${formatMoney(invoice.total)}`,
      ctaCls: 'bg-[#15803D] hover:bg-[#166534] text-white',
      icon: ShieldAlert,
      iconCls: 'text-[#B45309]',
      requireCheckbox: true,
      requireNote: false,
      showReasons: false,
    },
    non_po_approve: {
      title: 'Approve as non-PO expense',
      subtitle: `No matching PO was found for ${invoice.vendorName}. Confirm unit pricing and log your approval reason.`,
      cta: `Approve ${formatMoney(invoice.total)}`,
      ctaCls: 'bg-[#111827] hover:bg-[#1F2937] text-white',
      icon: AlertTriangle,
      iconCls: 'text-[#B45309]',
      requireCheckbox: true,
      requireNote: true,
      showReasons: true,
    },
    hold: {
      title: 'Hold & flag vendor',
      subtitle: `Remove ${invoice.invoiceNumber} from this week's payout batch until the discrepancy is resolved.`,
      cta: 'Hold Invoice',
      ctaCls: 'bg-[#B45309] hover:bg-[#92400E] text-white',
      icon: AlertTriangle,
      iconCls: 'text-[#B45309]',
      requireCheckbox: false,
      requireNote: true,
      showReasons: true,
    },
    reject: {
      title: 'Reject invoice',
      subtitle: `Decline ${invoice.invoiceNumber} and log reason for vendor dispute.`,
      cta: 'Reject Invoice',
      ctaCls: 'bg-[#B91C1C] hover:bg-[#991B1B] text-white',
      icon: XCircle,
      iconCls: 'text-[#B91C1C]',
      requireCheckbox: false,
      requireNote: true,
      showReasons: true,
    },
  }[mode]

  const Icon = config.icon
  const canSubmit =
    (!config.requireCheckbox || confirmedAmount) &&
    (!config.requireNote || note.trim().length >= 3)

  return (
    <div className="fixed inset-0 z-50 bg-[#111827]/45 flex items-center justify-center p-4">
      <div className="bg-white border border-[#E4E7EC] rounded-[8px] shadow-xl w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC] flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${config.iconCls}`} />
            <div>
              <h3 className="text-[14px] font-semibold text-[#111827]">{config.title}</h3>
              <p className="text-[12px] text-[#4B5563] mt-0.5 leading-snug">{config.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-[#6B7280] hover:text-[#111827] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Payout summary strip */}
          <div className="bg-[#F8F9FA] border border-[#E4E7EC] rounded-[6px] px-3 py-2.5 flex items-center justify-between text-[12px]">
            <div>
              <div className="font-medium text-[#111827]">{invoice.vendorName}</div>
              <div className="num text-[11px] text-[#4B5563]">
                {invoice.invoiceNumber} · Due {invoice.dueDate}
              </div>
            </div>
            <div className="num text-[15px] font-bold text-[#111827]">
              {formatMoney(invoice.total)}
            </div>
          </div>

          {config.showReasons && (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4B5563] mb-2">
                Structured reason chip
              </label>
              <div className="flex flex-wrap gap-1.5">
                {REASON_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setReason(chip)}
                    className={`text-[12px] px-2.5 py-1 rounded-[5px] border transition-colors cursor-pointer ${
                      reason === chip
                        ? 'bg-[#111827] text-white border-[#111827]'
                        : 'bg-white text-[#4B5563] border-[#D1D5DB] hover:border-[#111827]'
                    }`}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4B5563] mb-1.5">
              Audit note {config.requireNote ? '(required)' : '(optional)'}
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                mode === 'hold'
                  ? 'e.g., Emailed vendor AR to confirm 45 vs 50 carton shipment.'
                  : mode === 'override_approve'
                    ? 'e.g., Ops lead approved 5 extra cartons on Dec 19 Slack thread.'
                    : 'Short context for the immutable audit log…'
              }
              className="w-full text-[12px] px-3 py-2 border border-[#D1D5DB] rounded-[5px] text-[#111827] focus:outline-none focus:border-[#111827] resize-none"
            />
          </div>

          {config.requireCheckbox && (
            <label className="flex items-start gap-2.5 text-[12px] text-[#111827] cursor-pointer bg-[#FFFBEB] border border-[#FDE68A] rounded-[5px] p-2.5">
              <input
                type="checkbox"
                checked={confirmedAmount}
                onChange={(e) => setConfirmedAmount(e.target.checked)}
                className="mt-0.5 accent-[#111827]"
              />
              <span>
                I confirm queueing an irreversible ACH payout of{' '}
                <strong className="num">{formatMoney(invoice.total)}</strong> to{' '}
                <strong>{invoice.vendorName}</strong>.
              </span>
            </label>
          )}
        </div>

        <div className="px-5 py-3 bg-[#F8F9FA] border-t border-[#E4E7EC] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="text-[12px] font-medium px-3 py-1.5 rounded-[5px] border border-[#D1D5DB] bg-white text-[#4B5563] hover:text-[#111827] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => onConfirm(reason, note.trim())}
            className={`text-[12px] font-medium px-3.5 py-1.5 rounded-[5px] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${config.ctaCls}`}
          >
            {config.cta}
          </button>
        </div>
      </div>
    </div>
  )
}
