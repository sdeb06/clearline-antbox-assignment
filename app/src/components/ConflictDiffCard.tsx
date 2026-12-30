import { ConflictRow } from '../types/ledger'

interface ConflictDiffCardProps {
  rows: ConflictRow[]
  arithmeticRemainderNote: string
}

export function ConflictDiffCard({
  rows,
  arithmeticRemainderNote,
}: ConflictDiffCardProps) {
  return (
    <div className="border border-[#FECACA] bg-[#FEF2F2] rounded-[4px] overflow-hidden">
      <div className="px-3 py-2 border-b border-[#FECACA] flex items-center justify-between">
        <span className="text-[11px] font-semibold text-[#B91C1C]">
          Multi-Source Discrepancy Diff
        </span>
        <span className="num text-[10px] font-semibold text-[#B91C1C]">
          3 flags
        </span>
      </div>

      <div className="bg-white divide-y divide-[#E5E7EB]">
        {rows.map((r) => (
          <div key={r.label} className="px-3 py-2 text-[11px]">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-medium text-[#111827]">{r.label}</span>
              <span
                className={`num text-[10px] font-semibold ${
                  r.status === 'fail' ? 'text-[#B91C1C]' : 'text-[#B45309]'
                }`}
              >
                {r.delta}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-1 num text-[10px]">
              <div className="bg-[#F7F8F9] border border-[#E5E7EB] rounded-[2px] px-1.5 py-1">
                <div className="text-[#6B7280] text-[9px] uppercase">Invoice</div>
                <div className="text-[#111827] font-semibold">{r.invoiceValue}</div>
              </div>
              <div className="bg-[#F7F8F9] border border-[#E5E7EB] rounded-[2px] px-1.5 py-1">
                <div className="text-[#6B7280] text-[9px] uppercase">Record</div>
                <div className="text-[#111827]">{r.referenceValue}</div>
              </div>
            </div>
            <div className="text-[10px] text-[#6B7280] mt-1">{r.note}</div>
          </div>
        ))}
      </div>

      <div className="px-3 py-2 border-t border-[#FECACA] text-[10px] text-[#7F1D1D] leading-snug">
        {arithmeticRemainderNote}
      </div>
    </div>
  )
}
