import { useEffect, useRef, useState } from 'react'
import { ChevronDown, RotateCcw, X } from 'lucide-react'
import { LedgerState } from '../types/ledger'

interface ReviewerFlowBarProps {
  activeView: LedgerState['activeView']
  selectedInvoiceId: string
  slowSimActive: boolean
  onJumpOnboarding: () => void
  onJumpClean: () => void
  onJumpException: (invoiceId: string) => void
  onSimulateSlow: () => void
  onJumpAudit: () => void
  onReset: () => void
  onDismiss: () => void
}

const EXCEPTION_ITEMS = [
  { id: 'APX-2026-0842', label: 'APX-2026-0842', tag: 'Smudged / +$72 Tax' },
  { id: 'NSF-9914', label: 'NSF-9914', tag: 'Conflict / Dup Wire' },
  { id: 'KST-2026-1190', label: 'KST-2026-1190', tag: '>$1k Policy Gate' },
  { id: 'VLT-2026-0091', label: 'VLT-2026-0091', tag: 'Missing PO' },
]

export function ReviewerFlowBar({
  activeView,
  selectedInvoiceId,
  slowSimActive,
  onJumpOnboarding,
  onJumpClean,
  onJumpException,
  onSimulateSlow,
  onJumpAudit,
  onReset,
  onDismiss,
}: ReviewerFlowBarProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const isExceptionActive =
    slowSimActive ||
    (activeView === 'workspace' &&
      EXCEPTION_ITEMS.some((item) => item.id === selectedInvoiceId))

  const btnCls = (active: boolean) =>
    `px-2 py-1 rounded-[3px] text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
      active
        ? 'bg-[#111827] text-white'
        : 'text-[#374151] hover:bg-[#E5E7EB]/70 hover:text-[#111827]'
    }`

  return (
    <header className="bg-[#EFEFEF] border-b border-[#E5E7EB] px-3 py-1 relative z-40">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          <span className="num text-[10px] uppercase tracking-wider text-[#6B7280] pr-2 mr-1 border-r border-[#D1D5DB]">
            Evaluator Quick-Jump
          </span>

          <button
            type="button"
            onClick={onJumpOnboarding}
            className={btnCls(activeView === 'onboarding')}
          >
            1. Day-1 Onboarding (&lt;2m)
          </button>

          <button
            type="button"
            onClick={onJumpClean}
            className={btnCls(
              activeView === 'workspace' &&
                selectedInvoiceId === 'BRL-2026-3104' &&
                !slowSimActive,
            )}
          >
            2. Clean + Citations
          </button>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className={`inline-flex items-center gap-1 ${btnCls(isExceptionActive)}`}
            >
              <span>3. Exceptions &amp; Gates</span>
              <ChevronDown className="w-3 h-3" />
            </button>

            {menuOpen && (
              <div className="absolute left-0 top-full mt-1 w-64 bg-white border border-[#D1D5DB] rounded-[4px] shadow-md py-1 z-50">
                {EXCEPTION_ITEMS.map((item) => {
                  const active =
                    activeView === 'workspace' &&
                    selectedInvoiceId === item.id &&
                    !slowSimActive
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        onJumpException(item.id)
                      }}
                      className={`w-full px-3 py-1.5 text-left flex items-center justify-between gap-2 text-[11px] cursor-pointer ${
                        active ? 'bg-[#F3F4F6] text-[#111827] font-semibold' : 'text-[#374151] hover:bg-[#F7F8F9]'
                      }`}
                    >
                      <span className="num font-medium">{item.label}</span>
                      <span className="text-[#6B7280]">{item.tag}</span>
                    </button>
                  )
                })}
                <div className="my-1 border-t border-[#E5E7EB]" />
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onSimulateSlow()
                  }}
                  className={`w-full px-3 py-1.5 text-left flex items-center justify-between gap-2 text-[11px] cursor-pointer ${
                    slowSimActive
                      ? 'bg-[#FFFBEB] text-[#B45309] font-semibold'
                      : 'text-[#B45309] hover:bg-[#FFFBEB]'
                  }`}
                >
                  <span className="font-medium">Simulate &gt;8s Slow PDF</span>
                  <span className="num text-[10px]">Row 5</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onJumpAudit}
            className={btnCls(activeView === 'audit' || activeView === 'calibration')}
          >
            4. Audit Log &amp; Telemetry
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-[3px] text-[11px] font-medium text-[#374151] hover:bg-[#E5E7EB]/70 hover:text-[#111827] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Demo</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Hide reviewer bar"
            className="p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>
    </header>
  )
}
