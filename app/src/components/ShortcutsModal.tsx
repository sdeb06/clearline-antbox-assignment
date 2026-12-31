import { X } from 'lucide-react'

interface ShortcutsModalProps {
  onClose: () => void
}

export function ShortcutsModal({ onClose }: ShortcutsModalProps) {
  const rows = [
    { keys: ['J'], desc: 'Next invoice in queue' },
    { keys: ['K'], desc: 'Previous invoice in queue' },
    { keys: ['A'], desc: 'Approve (disabled when gated or blocked)' },
    { keys: ['H'], desc: 'Hold & Flag Vendor' },
    { keys: ['?'], desc: 'Toggle keyboard shortcuts' },
    { keys: ['Esc'], desc: 'Close open popover or modal' },
  ]

  return (
    <div className="fixed inset-0 z-50 bg-[#111827]/35 flex items-center justify-center p-4">
      <div className="bg-white border border-[#D1D5DB] rounded-[6px] shadow-lg w-full max-w-xs overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#E5E7EB] flex items-center justify-between">
          <div>
            <span className="text-[12px] font-semibold text-[#111827]">Keyboard Triage</span>
            <div className="text-[10px] italic text-[#6B7280]">
              I solemnly swear I&apos;m not rubber-stamping bills.
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="text-[#9CA3AF] hover:text-[#111827] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="divide-y divide-[#E5E7EB]">
          {rows.map((r) => (
            <div key={r.desc} className="px-4 py-2 flex items-center justify-between text-[11px]">
              <span className="text-[#374151]">{r.desc}</span>
              <span className="flex items-center gap-1">
                {r.keys.map((k) => (
                  <kbd key={k}>{k}</kbd>
                ))}
              </span>
            </div>
          ))}
        </div>
        <div className="px-4 py-2 bg-[#F7F8F9] border-t border-[#E5E7EB] text-[10px] text-[#6B7280]">
          Let the deterministic rules cook. You only handle the sketchy ones.
        </div>
      </div>
    </div>
  )
}
