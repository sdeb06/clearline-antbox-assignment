import { useState } from 'react'
import { History, ArrowRight } from 'lucide-react'
import { formatTimestamp } from '../data/seedData'
import { AuditEntry } from '../types/ledger'

interface AuditLogViewProps {
  entries: AuditEntry[]
  onInspectInvoice: (invoiceId: string) => void
}

const ACTION_BADGE: Record<AuditEntry['action'], string> = {
  APPROVED: 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]',
  OVERRIDDEN: 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]',
  EDITED: 'text-[#111827] bg-[#F3F4F6] border-[#E4E7EC]',
  HELD: 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]',
  REJECTED: 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]',
  PO_LINKED: 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]',
  RULE_QUEUED: 'text-[#111827] bg-[#F3F4F6] border-[#D1D5DB]',
  POLICY_UPDATED: 'text-[#111827] bg-[#F3F4F6] border-[#D1D5DB]',
}

export function AuditLogView({ entries, onInspectInvoice }: AuditLogViewProps) {
  const [filter, setFilter] = useState<'ALL' | 'HUMAN' | 'SYSTEM'>('ALL')

  const filtered = entries.filter((e) => {
    if (filter === 'HUMAN') return e.actor !== 'System Guardrail' && e.actor !== 'Calibration Engine'
    if (filter === 'SYSTEM') return e.actor === 'System Guardrail' || e.actor === 'Calibration Engine'
    return true
  })

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8F9FA] p-6">
      <div className="max-w-6xl mx-auto space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
              <History className="w-3.5 h-3.5" />
              <span>Flow 4 · Immutable Audit Trail</span>
            </div>
            <h1 className="text-[20px] font-semibold tracking-tight text-[#111827] mt-0.5">
              Audit Log
            </h1>
            <p className="text-[12px] text-[#4B5563] mt-0.5">
              Every extraction abstention, field edit, override reason, vendor rule suggestion, and payout sign-off is append-only and timestamped.
            </p>
          </div>

          <div className="inline-flex border border-[#E4E7EC] rounded-[6px] bg-white overflow-hidden text-[12px]">
            {(['ALL', 'HUMAN', 'SYSTEM'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 font-medium cursor-pointer transition-colors ${
                  filter === tab
                    ? 'bg-[#111827] text-white'
                    : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F8F9FA]'
                }`}
              >
                {tab === 'ALL' ? `All (${entries.length})` : tab === 'HUMAN' ? 'Human Actions' : 'Guardrails & Rules'}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E4E7EC] rounded-[8px] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-[#E4E7EC] bg-[#F8F9FA] text-[10px] font-semibold uppercase tracking-wider text-[#4B5563]">
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4">Actor</th>
                <th className="py-2.5 px-4">Invoice</th>
                <th className="py-2.5 px-4">Action</th>
                <th className="py-2.5 px-4">Field Change (Old → New)</th>
                <th className="py-2.5 px-4">Reason / Policy Rule</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] text-[12px]">
              {filtered.map((entry) => (
                <tr key={entry.id} className="hover:bg-[#F8F9FA]/70 align-top">
                  <td className="py-3 px-4 num text-[11px] text-[#4B5563] whitespace-nowrap">
                    {formatTimestamp(entry.timestamp)}
                  </td>
                  <td className="py-3 px-4 text-[#111827] font-medium whitespace-nowrap">
                    {entry.actor}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {entry.invoiceId !== 'workspace-policy' ? (
                      <button
                        type="button"
                        onClick={() => onInspectInvoice(entry.invoiceId)}
                        className="num text-[12px] font-medium text-[#111827] underline underline-offset-2 hover:text-[#4B5563] cursor-pointer"
                      >
                        {entry.invoiceNumber}
                      </button>
                    ) : (
                      <span className="num text-[11px] text-[#4B5563]">POLICY</span>
                    )}
                    <div className="text-[11px] text-[#6B7280] mt-0.5 truncate max-w-[160px]">
                      {entry.vendorName}
                    </div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] border ${ACTION_BADGE[entry.action]}`}
                    >
                      {entry.action}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-[11px] font-medium text-[#111827]">
                      {entry.fieldChanged}
                    </div>
                    <div className="num text-[11px] text-[#4B5563] mt-0.5 flex flex-wrap items-center gap-1">
                      <span className="line-through text-[#6B7280]">{entry.oldValue}</span>
                      <ArrowRight className="w-3 h-3 text-[#9CA3AF]" />
                      <span className="text-[#111827] font-medium">{entry.newValue}</span>
                    </div>
                    {entry.note && (
                      <div className="text-[11px] text-[#4B5563] mt-1 italic">
                        "{entry.note}"
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="text-[11px] text-[#111827]">{entry.reasonTag}</div>
                    <div className="num text-[10px] text-[#6B7280] mt-0.5">
                      {entry.policyRule}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[13px] text-[#4B5563]">
                    No audit entries match this filter yet. Approve or edit an invoice to see live logs.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
