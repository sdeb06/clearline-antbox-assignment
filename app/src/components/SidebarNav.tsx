import {
  CheckSquare,
  FileText,
  History,
  SlidersHorizontal,
  ShieldAlert,
  Play,
} from 'lucide-react'
import { formatMoney } from '../data/seedData'
import { LedgerState } from '../types/ledger'

interface SidebarNavProps {
  activeView: LedgerState['activeView']
  pendingCount: number
  auditCount: number
  payoutThreshold: number
  rulesCount: number
  reviewerBarDismissed: boolean
  onSelectView: (view: LedgerState['activeView']) => void
  onRestoreReviewerBar: () => void
}

export function SidebarNav({
  activeView,
  pendingCount,
  auditCount,
  payoutThreshold,
  rulesCount,
  reviewerBarDismissed,
  onSelectView,
  onRestoreReviewerBar,
}: SidebarNavProps) {
  const navItems: Array<{
    id: LedgerState['activeView']
    label: string
    icon: typeof FileText
    badge?: string
  }> = [
    {
      id: 'workspace',
      label: 'Invoice Queue',
      icon: FileText,
      badge: String(pendingCount),
    },
    {
      id: 'audit',
      label: 'Audit Log',
      icon: History,
      badge: String(auditCount),
    },
    {
      id: 'calibration',
      label: 'Trust & Rules',
      icon: SlidersHorizontal,
      badge: String(rulesCount),
    },
    {
      id: 'onboarding',
      label: 'Day-1 Setup',
      icon: Play,
    },
  ]

  return (
    <aside className="w-56 shrink-0 bg-white border-r border-[#E4E7EC] flex flex-col">
      {/* Brand header */}
      <div className="px-4 py-4 border-b border-[#E4E7EC]">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-[5px] bg-[#111827] flex items-center justify-center shrink-0">
            <CheckSquare className="w-3.5 h-3.5 text-white" strokeWidth={2.2} />
          </div>
          <div className="leading-none">
            <div className="text-[14px] font-semibold tracking-tight text-[#111827]">
              LedgerCheck
            </div>
            <div className="text-[11px] text-[#4B5563] mt-0.5">Harborview AP Ops</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-2.5 flex-1 space-y-0.5">
        <div className="px-2 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
          Workspace
        </div>
        {navItems.map((item) => {
          const Icon = item.icon
          const active = activeView === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-[6px] text-[13px] transition-colors cursor-pointer ${
                active
                  ? 'bg-[#F3F4F6] text-[#111827] font-medium'
                  : 'text-[#4B5563] hover:bg-[#F8F9FA] hover:text-[#111827]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 ${active ? 'text-[#111827]' : 'text-[#6B7280]'}`} />
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span
                  className={`num text-[11px] px-1.5 py-0.5 rounded-[4px] ${
                    active
                      ? 'bg-white text-[#111827] border border-[#E4E7EC]'
                      : 'bg-[#F3F4F6] text-[#4B5563]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* Active Policy footer */}
      <div className="p-3 border-t border-[#E4E7EC] space-y-2.5">
        <div className="bg-[#F8F9FA] border border-[#E4E7EC] rounded-[6px] p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#111827]">
            <ShieldAlert className="w-3.5 h-3.5 text-[#B45309]" />
            <span>Active Payout Gate</span>
          </div>
          <p className="text-[11px] text-[#4B5563] mt-1 leading-relaxed">
            Human sign-off required above{' '}
            <span className="num font-medium text-[#111827]">{formatMoney(payoutThreshold)}</span>.
          </p>
          <button
            type="button"
            onClick={() => onSelectView('calibration')}
            className="mt-1.5 text-[11px] font-medium text-[#111827] underline underline-offset-2 hover:text-[#4B5563] cursor-pointer"
          >
            Edit rule
          </button>
        </div>

        <div className="px-1 flex items-center justify-between text-[11px] text-[#4B5563]">
          <span className="truncate">Maya Patel · Ops Mgr</span>
          {reviewerBarDismissed && (
            <button
              type="button"
              onClick={onRestoreReviewerBar}
              className="text-[#111827] font-medium underline cursor-pointer shrink-0 ml-1"
            >
              Show flows
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
