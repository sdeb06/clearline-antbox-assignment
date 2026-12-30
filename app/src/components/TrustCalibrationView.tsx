import { useState } from 'react'
import { formatMoney, formatUtc } from '../data/seedData'
import { VendorRule } from '../types/ledger'

interface TrustCalibrationViewProps {
  payoutThreshold: number
  cleared: number
  total: number
  catchRate: number
  overrideRate: number
  humanOverrides: number
  vendorRules: VendorRule[]
  onUpdateThreshold: (amount: number) => void
  onToggleRule: (id: string) => void
}

export function TrustCalibrationView({
  payoutThreshold,
  cleared,
  total,
  catchRate,
  overrideRate,
  humanOverrides,
  vendorRules,
  onUpdateThreshold,
  onToggleRule,
}: TrustCalibrationViewProps) {
  const [draft, setDraft] = useState(String(payoutThreshold))

  return (
    <div className="flex-1 overflow-y-auto bg-[#F7F8F9] p-5">
      <div className="max-w-5xl mx-auto space-y-4">
        <div>
          <h1 className="text-[17px] font-semibold tracking-tight text-[#111827]">
            Policy &amp; Calibration Rules
          </h1>
          <p className="text-[11px] text-[#6B7280] mt-0.5">
            Hard payout gates enforced in code (Layer 3) and vendor rules queued from human overrides.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Invoices Cleared', val: `${cleared}/${total}`, sub: 'Current batch' },
            { label: 'Deterministic Catch Rate', val: `${catchRate}%`, sub: '2/2 seeded traps', green: true },
            { label: 'Human Override Rate', val: `${overrideRate}%`, sub: `${humanOverrides} overrides · band 4–12%` },
            { label: 'Silent Error Ceiling', val: '< 0.5%', sub: 'Shadow mode guardrail', green: true },
          ].map((m) => (
            <div key={m.label} className="bg-white border border-[#E5E7EB] rounded-[4px] p-3.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[#6B7280]">
                {m.label}
              </div>
              <div
                className={`num text-[20px] font-semibold mt-1 ${
                  m.green ? 'text-[#15803D]' : 'text-[#111827]'
                }`}
              >
                {m.val}
              </div>
              <div className="text-[10px] text-[#6B7280] mt-0.5">{m.sub}</div>
            </div>
          ))}
        </div>

        {/* Threshold editor */}
        <div className="bg-white border border-[#E5E7EB] rounded-[4px] p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[12px] font-semibold text-[#111827]">
              Manual Sign-Off Threshold (<span className="num">GATE_PAYOUT_THRESHOLD</span>)
            </div>
            <p className="text-[11px] text-[#6B7280] mt-0.5">
              Enforces explicit human confirmation above{' '}
              <span className="num text-[#111827] font-medium">{formatMoney(payoutThreshold)}</span> even when all 4 checks pass.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <span className="num absolute left-2 top-1/2 -translate-y-1/2 text-[12px] text-[#6B7280]">
                $
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className="num w-24 pl-5 pr-2 py-1 text-[12px] border border-[#D1D5DB] rounded-[3px] focus:outline-none focus:border-[#111827]"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const v = Number(draft.replace(/[^0-9]/g, ''))
                if (v >= 100) onUpdateThreshold(v)
              }}
              className="bg-[#111827] text-white text-[11px] font-medium px-3 py-1.5 rounded-[3px] cursor-pointer"
            >
              Save Cap
            </button>
          </div>
        </div>

        {/* Vendor Rules */}
        <div className="bg-white border border-[#E5E7EB] rounded-[4px] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#E5E7EB] flex items-center justify-between">
            <span className="text-[12px] font-semibold text-[#111827]">
              Vendor Rules (Queued &amp; Active)
            </span>
            <span className="num text-[10px] text-[#6B7280]">{vendorRules.length} total</span>
          </div>
          <div className="divide-y divide-[#E5E7EB]">
            {vendorRules.map((r) => (
              <div key={r.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-medium text-[#111827]">{r.ruleText}</div>
                  <div className="num text-[10px] text-[#6B7280] mt-0.5">
                    {r.vendorName} · {r.sourceInvoice} · {formatUtc(r.createdAt)}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`num text-[9px] uppercase font-semibold px-1.5 py-0.5 rounded-[2px] border ${
                      r.status === 'active'
                        ? 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]'
                        : 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]'
                    }`}
                  >
                    {r.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleRule(r.id)}
                    className="text-[11px] px-2 py-0.5 rounded-[3px] border border-[#D1D5DB] bg-white text-[#111827] hover:bg-[#F7F8F9] cursor-pointer"
                  >
                    {r.status === 'active' ? 'Pause' : 'Activate'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
