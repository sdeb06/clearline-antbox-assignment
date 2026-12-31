import { FileText, History, SlidersHorizontal, ArrowUpRight } from 'lucide-react'
import { formatMoney } from '../data/seedData'
import { LedgerState } from '../types/ledger'

interface SidebarNavProps {
  activeView: LedgerState['activeView']
  openCount: number
  auditCount: number
  rulesCount: number
  payoutThreshold: number
  reviewerBarDismissed: boolean
  onSelectView: (view: LedgerState['activeView']) => void
  onRestoreReviewerBar: () => void
  onOpenShortcuts: () => void
}

export function SidebarNav({
  activeView,
  openCount,
  auditCount,
  rulesCount,
  payoutThreshold,
  reviewerBarDismissed,
  onSelectView,
  onRestoreReviewerBar,
  onOpenShortcuts,
}: SidebarNavProps) {
  const nav = [
    { id: 'workspace' as const, label: 'AP Queue', icon: FileText, badge: String(openCount) },
    { id: 'audit' as const, label: 'Audit Log', icon: History, badge: String(auditCount) },
    { id: 'calibration' as const, label: 'Policy & Rules', icon: SlidersHorizontal, badge: String(rulesCount) },
  ]

  return (
    <aside className="w-44 shrink-0 bg-white border-r border-[#E5E7EB] flex flex-col">
      <div className="px-3.5 py-3 border-b border-[#E5E7EB] flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-[2px] bg-[#111827] shrink-0" />
        <div className="leading-none min-w-0">
          <div className="text-[13px] font-semibold tracking-tight text-[#111827]">
            LedgerCheck
          </div>
          <div className="text-[10px] text-[#6B7280] mt-0.5 truncate">
            Soumyadeb · AP Ops
          </div>
        </div>
      </div>

      <nav className="p-2 flex-1 space-y-0.5">
        {nav.map((item) => {
          const Icon = item.icon
          const active = activeView === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`w-full flex items-center justify-between px-2 py-1.5 rounded-[4px] text-[12px] transition-colors cursor-pointer ${
                active
                  ? 'bg-[#F3F4F6] text-[#111827] font-medium'
                  : 'text-[#6B7280] hover:bg-[#F7F8F9] hover:text-[#111827]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#111827]' : 'text-[#9CA3AF]'}`} />
                <span>{item.label}</span>
              </span>
              <span className="num text-[10px] text-[#6B7280]">{item.badge}</span>
            </button>
          )
        })}

        <div className="pt-3 mt-3 border-t border-[#E5E7EB]">
          <button
            type="button"
            onClick={() => onSelectView('onboarding')}
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-[4px] text-[12px] text-[#6B7280] hover:bg-[#F7F8F9] hover:text-[#111827] cursor-pointer"
          >
            <span>Day-1 Setup</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>
      </nav>

      <div className="p-3 border-t border-[#E5E7EB] space-y-2.5 text-[11px]">
        <div className="bg-[#F7F8F9] border border-[#E5E7EB] rounded-[4px] p-2">
          <div className="text-[10px] font-medium uppercase tracking-wider text-[#6B7280]">
            Sign-Off Cap
          </div>
          <div className="num text-[13px] font-semibold text-[#111827] mt-0.5">
            {formatMoney(payoutThreshold)}
          </div>
          <button
            type="button"
            onClick={() => onSelectView('calibration')}
            className="text-[10px] text-[#6B7280] hover:text-[#111827] underline underline-offset-2 mt-0.5 cursor-pointer"
          >
            Configure gate
          </button>
        </div>

        <div className="text-[10px] text-[#9CA3AF] leading-snug px-0.5">
          No dark arts. No vibes-only math.
        </div>

        <div className="flex items-center justify-between px-0.5 text-[10px] text-[#6B7280]">
          <button
            type="button"
            onClick={onOpenShortcuts}
            className="inline-flex items-center gap-1 hover:text-[#111827] cursor-pointer"
          >
            <kbd>?</kbd>
            <span>Shortcuts</span>
          </button>
          {reviewerBarDismissed && (
            <button
              type="button"
              onClick={onRestoreReviewerBar}
              className="text-[#111827] underline cursor-pointer"
            >
              Eval bar
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
