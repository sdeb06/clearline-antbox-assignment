import { formatMoney } from '../data/seedData'

interface TopMetricsBarProps {
  cleared: number
  total: number
  queuedWireTotal: number
  catchRate: number
  overrideRate: number
  humanOverrides: number
  queuedRules: number
  activeRules: number
  onOpenCalibration: () => void
}

export function TopMetricsBar({
  cleared,
  total,
  queuedWireTotal,
  catchRate,
  overrideRate,
  humanOverrides,
  queuedRules,
  activeRules,
  onOpenCalibration,
}: TopMetricsBarProps) {
  return (
    <div className="bg-white border-b border-[#E5E7EB] px-4 py-2 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-5 text-[11px]">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[#6B7280]">Invoices Cleared</span>
          <span className="num font-semibold text-[#111827]">
            {cleared}/{total}
          </span>
          <span className="num text-[10px] text-[#6B7280]">
            ({formatMoney(queuedWireTotal)})
          </span>
        </div>

        <span className="h-3.5 w-px bg-[#E5E7EB]" />

        <div className="flex items-baseline gap-1.5">
          <span className="text-[#6B7280]">Deterministic Catch Rate</span>
          <span className="num font-semibold text-[#15803D]">{catchRate}%</span>
        </div>

        <span className="h-3.5 w-px bg-[#E5E7EB]" />

        <div className="flex items-baseline gap-1.5">
          <span className="text-[#6B7280]">Human Override Rate</span>
          <span className="num font-semibold text-[#111827]">{overrideRate}%</span>
          <span className="num text-[10px] text-[#6B7280]">({humanOverrides})</span>
        </div>

        <span className="h-3.5 w-px bg-[#E5E7EB] hidden md:inline-block" />

        <div className="hidden md:flex items-baseline gap-1.5">
          <span className="text-[#6B7280]">Vendor Rules</span>
          <span className="num font-semibold text-[#111827]">{activeRules} active</span>
          {queuedRules > 0 && (
            <span className="num text-[10px] px-1 py-0.5 rounded-[3px] bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309]">
              {queuedRules} queued
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenCalibration}
        className="text-[11px] font-medium text-[#6B7280] hover:text-[#111827] cursor-pointer"
      >
        Policy &amp; telemetry
      </button>
    </div>
  )
}
