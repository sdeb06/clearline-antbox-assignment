import { useState } from 'react'
import { ShieldCheck, SlidersHorizontal, CheckCircle2, Clock } from 'lucide-react'
import { formatMoney, formatTimestamp } from '../data/seedData'
import { VendorRule } from '../types/ledger'

interface TrustCalibrationViewProps {
  payoutThreshold: number
  reviewedInvoices: number
  totalInvoices: number
  cleanRate: number
  overrideRate: number
  overrideCount: number
  vendorRules: VendorRule[]
  onUpdateThreshold: (amount: number) => void
  onPromoteRule: (ruleId: string) => void
}

export function TrustCalibrationView({
  payoutThreshold,
  reviewedInvoices,
  totalInvoices,
  cleanRate,
  overrideRate,
  overrideCount,
  vendorRules,
  onUpdateThreshold,
  onPromoteRule,
}: TrustCalibrationViewProps) {
  const [thresholdDraft, setThresholdDraft] = useState(String(payoutThreshold))

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8F9FA] p-6">
      <div className="max-w-5xl mx-auto space-y-5">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Trust &amp; Calibration</span>
          </div>
          <h1 className="text-[20px] font-semibold tracking-tight text-[#111827] mt-0.5">
            Guard Rails &amp; Learned Vendor Rules
          </h1>
          <p className="text-[12px] text-[#4B5563] mt-0.5">
            Adjust your payout sign-off threshold and review rules queued from human overrides. Queued rules never mutate past invoices silently.
          </p>
        </div>

        {/* Summary metric cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white border border-[#E4E7EC] rounded-[8px] p-4">
            <div className="text-[11px] font-medium text-[#4B5563]">Invoices Reviewed</div>
            <div className="num text-[22px] font-semibold text-[#111827] mt-1">
              {reviewedInvoices}/{totalInvoices}
            </div>
            <div className="text-[11px] text-[#6B7280] mt-1">Current AP batch</div>
          </div>
          <div className="bg-white border border-[#E4E7EC] rounded-[8px] p-4">
            <div className="text-[11px] font-medium text-[#4B5563]">Clean Check Rate</div>
            <div className="num text-[22px] font-semibold text-[#15803D] mt-1">{cleanRate}%</div>
            <div className="text-[11px] text-[#6B7280] mt-1">3/3 deterministic pass</div>
          </div>
          <div className="bg-white border border-[#E4E7EC] rounded-[8px] p-4">
            <div className="text-[11px] font-medium text-[#4B5563]">Human Override Rate</div>
            <div className="num text-[22px] font-semibold text-[#111827] mt-1">
              {overrideRate}%
            </div>
            <div className="text-[11px] text-[#6B7280] mt-1">
              {overrideCount} manual override{overrideCount === 1 ? '' : 's'} (healthy band: 5–20%)
            </div>
          </div>
          <div className="bg-white border border-[#E4E7EC] rounded-[8px] p-4">
            <div className="text-[11px] font-medium text-[#4B5563]">Silent Error Ceiling</div>
            <div className="num text-[22px] font-semibold text-[#15803D] mt-1">&lt; 0.5%</div>
            <div className="text-[11px] text-[#6B7280] mt-1">4 active guardrails</div>
          </div>
        </div>

        {/* Editable Payout Policy */}
        <div className="bg-white border border-[#E4E7EC] rounded-[8px] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-[14px] font-semibold text-[#111827]">
                High-stakes payout sign-off gate
              </h2>
              <p className="text-[12px] text-[#4B5563] mt-0.5">
                Any invoice above this value requires explicit confirmation even when all 3 extraction checks pass. Currently{' '}
                <span className="num font-semibold text-[#111827]">{formatMoney(payoutThreshold)}</span>.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <span className="num absolute left-2.5 top-1/2 -translate-y-1/2 text-[12px] text-[#4B5563]">
                  $
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={thresholdDraft}
                  onChange={(e) => setThresholdDraft(e.target.value)}
                  className="num w-28 pl-6 pr-2.5 py-1.5 text-[13px] border border-[#D1D5DB] rounded-[5px] focus:outline-none focus:border-[#111827]"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const val = Number(thresholdDraft.replace(/[^0-9]/g, ''))
                  if (val >= 100) onUpdateThreshold(val)
                }}
                className="bg-[#111827] hover:bg-[#1F2937] text-white text-[12px] font-medium px-3.5 py-1.5 rounded-[5px] cursor-pointer"
              >
                Update Gate
              </button>
            </div>
          </div>
        </div>

        {/* Vendor Rules Queue */}
        <div className="bg-white border border-[#E4E7EC] rounded-[8px] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E4E7EC] flex items-center justify-between">
            <div>
              <h2 className="text-[14px] font-semibold text-[#111827]">
                Vendor Rules Learned from Overrides
              </h2>
              <p className="text-[12px] text-[#4B5563]">
                When reviewers override a field or PO variance, LedgerCheck queues a rule for explicit approval.
              </p>
            </div>
            <span className="num text-[11px] px-2 py-0.5 rounded-[4px] bg-[#F3F4F6] text-[#4B5563]">
              {vendorRules.length} rules
            </span>
          </div>

          <div className="divide-y divide-[#E4E7EC]">
            {vendorRules.map((rule) => (
              <div
                key={rule.id}
                className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    {rule.status === 'active' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
                    )}
                    <span className="text-[13px] font-medium text-[#111827]">{rule.ruleText}</span>
                  </div>
                  <div className="text-[11px] text-[#6B7280] mt-1 pl-5">
                    {rule.vendorName} · From <span className="num">{rule.sourceInvoice}</span> ·{' '}
                    <span className="num">{formatTimestamp(rule.createdAt)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-[4px] border ${
                      rule.status === 'active'
                        ? 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]'
                        : 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]'
                    }`}
                  >
                    {rule.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => onPromoteRule(rule.id)}
                    className="text-[11px] font-medium px-2.5 py-1 rounded-[4px] border border-[#D1D5DB] bg-white text-[#111827] hover:bg-[#F8F9FA] cursor-pointer"
                  >
                    {rule.status === 'active' ? 'Pause' : 'Activate'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Active Deterministic Guardrails */}
        <div className="bg-white border border-[#E4E7EC] rounded-[8px] p-5">
          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#111827] mb-3">
            <ShieldCheck className="w-4 h-4 text-[#15803D]" />
            <span>Active Failure-Matrix Guardrails (4 / 4 Enforced)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12px]">
            {[
              { name: 'Abstain on blurry/unreadable scans', rule: 'RULE_NO_GUESS_ON_BLUR' },
              { name: 'Block one-click approve on PO variance', rule: 'RULE_BLOCK_PO_VARIANCE' },
              { name: `Mandatory sign-off above ${formatMoney(payoutThreshold)}`, rule: 'RULE_HIGH_STAKES_THRESHOLD' },
              { name: '180-day vendor duplicate bill check', rule: 'RULE_DUPLICATE_BLOCK' },
            ].map((g) => (
              <div
                key={g.rule}
                className="border border-[#E4E7EC] bg-[#F8F9FA] rounded-[6px] px-3 py-2 flex items-center justify-between gap-2"
              >
                <span className="text-[#111827] font-medium">{g.name}</span>
                <span className="num text-[10px] text-[#15803D] bg-[#F0FDF4] border border-[#BBF7D0] px-1.5 py-0.5 rounded-[4px] shrink-0">
                  ON
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
