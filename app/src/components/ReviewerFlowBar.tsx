import { RotateCcw, X, Timer } from 'lucide-react'
import { LedgerState } from '../types/ledger'

interface ReviewerFlowBarProps {
  activeView: LedgerState['activeView']
  selectedInvoiceId: string
  slowFallbackActive: boolean
  onJumpFlow1: () => void
  onJumpFlow2: () => void
  onJumpFlow3: (invoiceId: string) => void
  onJumpFlow4: () => void
  onToggleSlowFallback: () => void
  onReset: () => void
  onDismiss: () => void
}

export function ReviewerFlowBar({
  activeView,
  selectedInvoiceId,
  slowFallbackActive,
  onJumpFlow1,
  onJumpFlow2,
  onJumpFlow3,
  onJumpFlow4,
  onToggleSlowFallback,
  onReset,
  onDismiss,
}: ReviewerFlowBarProps) {
  const flows = [
    {
      label: '1. Day-1 Setup',
      active: activeView === 'onboarding',
      onClick: onJumpFlow1,
    },
    {
      label: '2. Clean Evidence',
      active: activeView === 'workspace' && selectedInvoiceId === 'inv-clean-4821' && !slowFallbackActive,
      onClick: onJumpFlow2,
    },
    {
      label: '3a. Blurry Scan',
      active: activeView === 'workspace' && selectedInvoiceId === 'inv-blur-8821' && !slowFallbackActive,
      onClick: () => onJumpFlow3('inv-blur-8821'),
    },
    {
      label: '3b. PO Conflict',
      active: activeView === 'workspace' && selectedInvoiceId === 'inv-conflict-4910' && !slowFallbackActive,
      onClick: () => onJumpFlow3('inv-conflict-4910'),
    },
    {
      label: '3c. >$1k Gate',
      active: activeView === 'workspace' && selectedInvoiceId === 'inv-highstakes-7104' && !slowFallbackActive,
      onClick: () => onJumpFlow3('inv-highstakes-7104'),
    },
    {
      label: '4. Audit Log',
      active: activeView === 'audit' || activeView === 'calibration',
      onClick: onJumpFlow4,
    },
  ]

  return (
    <div className="bg-[#111827] text-white border-b border-[#1F2937] px-4 py-1.5 text-xs">
      <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="uppercase tracking-wider text-[10px] font-semibold text-[#9CA3AF] mr-2">
            Reviewer Flow Bar
          </span>
          {flows.map((f) => (
            <button
              key={f.label}
              type="button"
              onClick={f.onClick}
              className={`px-2 py-0.5 rounded-[4px] border transition-colors cursor-pointer whitespace-nowrap ${
                f.active
                  ? 'bg-white text-[#111827] border-white font-medium'
                  : 'bg-transparent text-[#D1D5DB] border-[#374151] hover:border-[#6B7280] hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onToggleSlowFallback}
            title="Simulate >8s extraction timeout fallback (Failure Matrix #5)"
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] border transition-colors cursor-pointer whitespace-nowrap ${
              slowFallbackActive
                ? 'bg-[#B45309] text-white border-[#B45309] font-medium'
                : 'bg-transparent text-[#D1D5DB] border-[#374151] hover:border-[#6B7280] hover:text-white'
            }`}
          >
            <Timer className="w-3 h-3" />
            <span>{slowFallbackActive ? 'Exit >8s Demo' : 'Simulate >8s'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] border border-[#374151] text-[#D1D5DB] hover:text-white hover:border-[#6B7280] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Demo State</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss reviewer flow bar"
            className="p-0.5 text-[#9CA3AF] hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
