import { ShieldCheck } from 'lucide-react'
import { formatMoney } from '../data/seedData'

interface TopMetricsBarProps {
  reviewedInvoices: number
  totalInvoices: number
  cleanRate: number
  overrideRate: number
  overrideCount: number
  guardrailsActive: number
  totalQueuedAmount: number
  onOpenCalibration: () => void
}

export function TopMetricsBar({
  reviewedInvoices,
  totalInvoices,
  cleanRate,
  overrideRate,
  overrideCount,
  guardrailsActive,
  totalQueuedAmount,
  onOpenCalibration,
}: TopMetricsBarProps) {
  return (
    <div className="bg-white border-b border-[#E4E7EC] px-5 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-[#6B7280]">
              Invoices Reviewed
            </div>
            <div className="num text-[14px] font-semibold text-[#111827] mt-0.5">
              {reviewedInvoices} / {totalInvoices}
              <span className="text-[11px] font-normal text-[#4B5563] ml-1.5">
                ({formatMoney(totalQueuedAmount)} queued)
              </span>
            </div>
          </div>

          <div className="h-6 w-px bg-[#E4E7EC] hidden sm:block" />

          <div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-[#6B7280]">
              Clean Check Rate
            </div>
            <div className="num text-[14px] font-semibold text-[#15803D] mt-0.5">
              {cleanRate}%
              <span className="text-[11px] font-normal text-[#4B5563] ml-1.5">3/3 passed</span>
            </div>
          </div>

          <div className="h-6 w-px bg-[#E4E7EC] hidden sm:block" />

          <div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-[#6B7280]">
              Human Override Rate
            </div>
            <div className="num text-[14px] font-semibold text-[#111827] mt-0.5">
              {overrideRate}%
              <span className="text-[11px] font-normal text-[#4B5563] ml-1.5">
                {overrideCount} edit{overrideCount === 1 ? '' : 's'}
              </span>
            </div>
          </div>

          <div className="h-6 w-px bg-[#E4E7EC] hidden md:block" />

          <div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-[#6B7280]">
              Silent Error Guardrails
            </div>
            <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#15803D] mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="num">{guardrailsActive} Active</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenCalibration}
          className="text-[12px] font-medium text-[#4B5563] hover:text-[#111827] border border-[#E4E7EC] bg-[#F8F9FA] hover:bg-white px-2.5 py-1 rounded-[5px] transition-colors cursor-pointer"
        >
          View Trust &amp; Rules
        </button>
      </div>
    </div>
  )
}
