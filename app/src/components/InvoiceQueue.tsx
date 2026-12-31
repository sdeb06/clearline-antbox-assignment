import { formatMoney } from '../data/seedData'
import { InvoiceRecord } from '../types/ledger'

interface InvoiceQueueProps {
  invoices: InvoiceRecord[]
  selectedId: string
  payoutThreshold: number
  onSelect: (id: string) => void
}

export function InvoiceQueue({
  invoices,
  selectedId,
  payoutThreshold,
  onSelect,
}: InvoiceQueueProps) {
  const badgeFor = (inv: InvoiceRecord) => {
    if (inv.status === 'approved') {
      return { label: 'Approved', cls: 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]' }
    }
    if (inv.status === 'held') {
      return { label: 'Held', cls: 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]' }
    }
    if (inv.status === 'rejected') {
      return { label: 'Rejected', cls: 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]' }
    }
    if (inv.status === 'conflict') {
      return { label: 'Conflict / Dup', cls: 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]' }
    }
    if (inv.scenario === 'uploaded_preview' && inv.statedTotal === 0) {
      return { label: 'Uploaded', cls: 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]' }
    }
    if (inv.status === 'needs_input') {
      return { label: 'OCR + Tax Err', cls: 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]' }
    }
    if (inv.status === 'unmatched_context') {
      return { label: 'No PO', cls: 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]' }
    }
    if (inv.statedTotal > payoutThreshold) {
      return { label: 'Policy Gate', cls: 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]' }
    }
    return { label: '4/4 Pass', cls: 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]' }
  }

  return (
    <div className="w-56 xl:w-64 shrink-0 bg-white border-r border-[#E5E7EB] flex flex-col overflow-hidden">
      <div className="px-3.5 py-2.5 border-b border-[#E5E7EB] flex items-center justify-between">
        <span className="text-[12px] font-semibold text-[#111827]">
          Queue ({invoices.length})
        </span>
        <span className="num text-[10px] text-[#6B7280]">
          <kbd>J</kbd> <kbd>K</kbd>
        </span>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-[#E5E7EB]">
        {invoices.map((inv) => {
          const active = inv.id === selectedId
          const badge = badgeFor(inv)
          return (
            <button
              key={inv.id}
              type="button"
              onClick={() => onSelect(inv.id)}
              className={`w-full text-left px-3.5 py-2.5 transition-colors cursor-pointer relative ${
                active ? 'bg-[#F7F8F9]' : 'bg-white hover:bg-[#F7F8F9]/60'
              }`}
            >
              {active && <span className="absolute left-0 top-0 bottom-0 w-[2px] bg-[#111827]" />}
              <div className="flex items-baseline justify-between gap-2">
                <span className="num text-[11px] font-semibold text-[#111827]">
                  {inv.invoiceNumber}
                </span>
                <span className="num text-[12px] font-semibold text-[#111827]">
                  {inv.scenario === 'uploaded_preview' && inv.statedTotal === 0
                    ? '—'
                    : formatMoney(inv.statedTotal)}
                </span>
              </div>
              <div className="text-[11px] text-[#374151] truncate mt-0.5">
                {inv.vendorName}
              </div>
              <div className="flex items-center justify-between gap-2 mt-1.5">
                <span className="num text-[10px] text-[#6B7280]">
                  {inv.poNumber ?? 'No PO'}
                </span>
                <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-[3px] border leading-none ${badge.cls}`}>
                  {badge.label}
                </span>
              </div>
            </button>
          )
        })}
      </div>

      <div className="px-3.5 py-2 border-t border-[#E5E7EB] bg-[#F7F8F9] text-[10px] text-[#6B7280] flex items-center justify-between">
        <span><kbd>A</kbd> Approve</span>
        <span><kbd>H</kbd> Hold</span>
        <span><kbd>Esc</kbd> Close</span>
      </div>
    </div>
  )
}
