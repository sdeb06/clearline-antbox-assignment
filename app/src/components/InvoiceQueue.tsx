import { CheckCircle2, AlertTriangle, XCircle, Clock, ShieldAlert } from 'lucide-react'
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
  const getStatusBadge = (inv: InvoiceRecord) => {
    if (inv.status === 'approved') {
      return {
        label: 'Approved',
        icon: CheckCircle2,
        cls: 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]',
      }
    }
    if (inv.status === 'held') {
      return {
        label: 'Held',
        icon: Clock,
        cls: 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]',
      }
    }
    if (inv.status === 'rejected') {
      return {
        label: 'Rejected',
        icon: XCircle,
        cls: 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]',
      }
    }
    if (inv.status === 'conflict') {
      return {
        label: 'PO Conflict',
        icon: XCircle,
        cls: 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]',
      }
    }
    if (inv.status === 'needs_input') {
      return {
        label: 'Blurry Scan',
        icon: AlertTriangle,
        cls: 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]',
      }
    }
    if (inv.scenario === 'missing_po') {
      return {
        label: inv.poNumber ? 'PO Linked' : 'Missing PO',
        icon: inv.poNumber ? CheckCircle2 : AlertTriangle,
        cls: inv.poNumber
          ? 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]'
          : 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]',
      }
    }
    if (inv.total > payoutThreshold) {
      return {
        label: 'Sign-Off Gate',
        icon: ShieldAlert,
        cls: 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]',
      }
    }
    return {
      label: '3/3 Verified',
      icon: CheckCircle2,
      cls: 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]',
    }
  }

  return (
    <div className="w-72 shrink-0 bg-white border-r border-[#E4E7EC] flex flex-col overflow-hidden">
      <div className="px-4 py-3 border-b border-[#E4E7EC] flex items-center justify-between">
        <div>
          <h2 className="text-[13px] font-semibold text-[#111827]">Weekly AP Batch</h2>
          <p className="text-[11px] text-[#4B5563]">Dec 29 run · {invoices.length} invoices</p>
        </div>
        <span className="num text-[11px] px-1.5 py-0.5 rounded-[4px] bg-[#F3F4F6] text-[#4B5563]">
          {invoices.filter((i) => !['approved', 'held', 'rejected'].includes(i.status)).length} open
        </span>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-[#E4E7EC]">
        {invoices.map((inv) => {
          const active = inv.id === selectedId
          const badge = getStatusBadge(inv)
          const Icon = badge.icon
          const displayAmount = inv.fields.total.uncertain ? '—' : formatMoney(inv.total)
          return (
            <button
              key={inv.id}
              type="button"
              onClick={() => onSelect(inv.id)}
              className={`w-full text-left px-4 py-3 transition-colors cursor-pointer relative ${
                active ? 'bg-[#F8F9FA]' : 'bg-white hover:bg-[#F8F9FA]/70'
              }`}
            >
              {active && (
                <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#111827]" />
              )}
              <div className="flex items-start justify-between gap-2">
                <div className="text-[13px] font-medium text-[#111827] leading-snug truncate">
                  {inv.vendorName}
                </div>
                <span className="num text-[13px] font-semibold text-[#111827] shrink-0">
                  {displayAmount}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 mt-1.5">
                <span className="num text-[11px] text-[#4B5563]">
                  {inv.invoiceNumber}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-[4px] border ${badge.cls}`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{badge.label}</span>
                </span>
              </div>

              <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#6B7280]">
                <span className="num">{inv.poNumber ?? 'No PO ref'}</span>
                <span>Due {inv.dueDate.replace(', 2027', '')}</span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
