import { ArrowLeftRight, AlertCircle } from 'lucide-react'
import { formatMoney } from '../data/seedData'
import { ConflictDetail } from '../types/ledger'

interface ConflictDiffCardProps {
  conflict: ConflictDetail
}

export function ConflictDiffCard({ conflict }: ConflictDiffCardProps) {
  return (
    <div className="border border-[#FECACA] bg-[#FEF2F2] rounded-[6px] p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#B91C1C]">
          <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
          <span>Source Conflict — Variance Detected</span>
        </div>
        <span className="num text-[11px] font-semibold px-1.5 py-0.5 rounded-[4px] bg-white border border-[#FECACA] text-[#B91C1C]">
          +{formatMoney(conflict.varianceAmount)} (+{conflict.variancePct}%)
        </span>
      </div>

      <p className="text-[12px] text-[#7F1D1D] mt-1.5 leading-snug">
        Amount conflict: Invoice bills <span className="num font-semibold">{formatMoney(conflict.invoiceAmount)}</span>, but{' '}
        <span className="font-medium">{conflict.sourceLabel}</span> authorizes{' '}
        <span className="num font-semibold">{formatMoney(conflict.sourceAmount)}</span>.
      </p>

      <div className="grid grid-cols-2 gap-2 mt-3">
        <div className="bg-white border border-[#FECACA] rounded-[5px] p-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#B91C1C]">
            On Invoice
          </div>
          <div className="num text-[15px] font-bold text-[#111827] mt-0.5">
            {formatMoney(conflict.invoiceAmount)}
          </div>
          <div className="text-[11px] text-[#4B5563] mt-1">{conflict.invoiceQtyLabel}</div>
        </div>

        <div className="bg-white border border-[#E4E7EC] rounded-[5px] p-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#4B5563]">
            On PO Record
          </div>
          <div className="num text-[15px] font-bold text-[#111827] mt-0.5">
            {formatMoney(conflict.sourceAmount)}
          </div>
          <div className="text-[11px] text-[#4B5563] mt-1">{conflict.sourceQtyLabel}</div>
        </div>
      </div>

      <div className="flex items-start gap-1.5 mt-2.5 text-[11px] text-[#7F1D1D]">
        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B91C1C]" />
        <span>{conflict.note}</span>
      </div>
    </div>
  )
}
