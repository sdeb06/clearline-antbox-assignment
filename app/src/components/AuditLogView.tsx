import { Fragment, useState } from 'react'
import { ArrowRight, Code2 } from 'lucide-react'
import { formatUtc } from '../data/seedData'
import { AuditEntry } from '../types/ledger'

interface AuditLogViewProps {
  entries: AuditEntry[]
  onInspectInvoice: (invoiceId: string) => void
}

const BADGE: Record<AuditEntry['action'], string> = {
  APPROVED: 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]',
  OVERRIDDEN: 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]',
  EDITED: 'text-[#111827] bg-[#F3F4F6] border-[#D1D5DB]',
  HELD: 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]',
  REJECTED: 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]',
  PO_LINKED: 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]',
  RULE_QUEUED: 'text-[#111827] bg-[#F3F4F6] border-[#D1D5DB]',
  POLICY_UPDATED: 'text-[#111827] bg-[#F3F4F6] border-[#D1D5DB]',
  OCR_ABSTAINED: 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]',
  CONFLICT_FLAGGED: 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]',
}

export function AuditLogView({ entries, onInspectInvoice }: AuditLogViewProps) {
  const [filter, setFilter] = useState<'ALL' | 'HUMAN' | 'PIPELINE'>('ALL')
  const [openJsonId, setOpenJsonId] = useState<string | null>(entries[0]?.id ?? null)

  const filtered = entries.filter((e) => {
    const isPipeline = e.actor.startsWith('pipeline:') || e.actor === 'calibration-engine'
    if (filter === 'HUMAN') return !isPipeline
    if (filter === 'PIPELINE') return isPipeline
    return true
  })

  return (
    <div className="flex-1 overflow-y-auto bg-[#F7F8F9] p-5">
      <div className="max-w-6xl mx-auto space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[17px] font-semibold tracking-tight text-[#111827]">
              Audit Log &amp; Telemetry
            </h1>
            <p className="text-[11px] text-[#6B7280] mt-0.5">
              Receipts for your receipts — every OCR abstention, block, override, and wire sign-off logged immutably (yes, even the &ldquo;wait hold on&rdquo; ones). Expand any row for raw event JSON.
            </p>
          </div>

          <div className="inline-flex border border-[#E5E7EB] rounded-[4px] bg-white overflow-hidden text-[11px]">
            {(['ALL', 'HUMAN', 'PIPELINE'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-2.5 py-1 font-medium cursor-pointer ${
                  filter === tab
                    ? 'bg-[#111827] text-white'
                    : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F7F8F9]'
                }`}
              >
                {tab === 'ALL' ? `All (${entries.length})` : tab === 'HUMAN' ? 'Human' : 'Pipeline'}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-[4px] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[840px]">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F7F8F9] text-[9px] font-semibold uppercase tracking-wider text-[#6B7280]">
                <th className="py-2 px-3">UTC Timestamp</th>
                <th className="py-2 px-3">Actor</th>
                <th className="py-2 px-3">Invoice</th>
                <th className="py-2 px-3">Event</th>
                <th className="py-2 px-3">Diff (old -&gt; new)</th>
                <th className="py-2 px-3">Policy / Reason</th>
                <th className="py-2 px-3 text-right">Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] text-[11px]">
              {filtered.map((entry) => {
                const isOpen = openJsonId === entry.id
                return (
                  <Fragment key={entry.id}>
                    <tr className="hover:bg-[#F7F8F9]/60 align-top">
                      <td className="py-2.5 px-3 num text-[10px] text-[#6B7280] whitespace-nowrap">
                        {formatUtc(entry.timestamp)}
                      </td>
                      <td className="py-2.5 px-3 num text-[10px] text-[#111827] whitespace-nowrap">
                        {entry.actor}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {entry.invoiceId !== 'workspace-policy' ? (
                          <button
                            type="button"
                            onClick={() => onInspectInvoice(entry.invoiceId)}
                            className="num text-[11px] font-semibold text-[#111827] underline underline-offset-2 cursor-pointer"
                          >
                            {entry.invoiceNumber}
                          </button>
                        ) : (
                          <span className="num text-[10px] text-[#6B7280]">POLICY</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`num text-[9px] font-semibold px-1.5 py-0.5 rounded-[2px] border ${BADGE[entry.action]}`}
                        >
                          {entry.action}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="num text-[10px] font-medium text-[#111827]">
                          {entry.fieldChanged}
                        </div>
                        <div className="num text-[10px] text-[#6B7280] flex flex-wrap items-center gap-1 mt-0.5">
                          <span className="line-through">{entry.oldValue}</span>
                          <ArrowRight className="w-2.5 h-2.5 text-[#9CA3AF]" />
                          <span className="text-[#111827]">{entry.newValue}</span>
                        </div>
                        {entry.note && (
                          <div className="text-[10px] text-[#6B7280] italic mt-0.5">
                            {entry.note}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="text-[10px] text-[#111827]">{entry.reasonCode}</div>
                        <div className="num text-[9px] text-[#6B7280] mt-0.5">
                          {entry.policyRule}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setOpenJsonId(isOpen ? null : entry.id)}
                          className={`inline-flex items-center gap-1 num text-[10px] px-1.5 py-0.5 rounded-[3px] border cursor-pointer ${
                            isOpen
                              ? 'bg-[#111827] text-white border-[#111827]'
                              : 'bg-white text-[#374151] border-[#D1D5DB] hover:border-[#111827]'
                          }`}
                        >
                          <Code2 className="w-3 h-3" />
                          <span>{isOpen ? 'Hide' : 'View Event JSON'}</span>
                        </button>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="bg-[#F7F8F9]">
                        <td colSpan={7} className="px-4 py-2.5 border-t border-[#E5E7EB]">
                          <pre className="num text-[10px] leading-relaxed text-[#111827] overflow-x-auto bg-white border border-[#E5E7EB] rounded-[3px] p-3">
                            {JSON.stringify(
                              {
                                event_id: entry.id,
                                timestamp_utc: entry.timestamp,
                                actor: entry.actor,
                                policy_rule: entry.policyRule,
                                ...entry.telemetryPayload,
                              },
                              null,
                              2,
                            )}
                          </pre>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
