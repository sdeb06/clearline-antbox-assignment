import { X } from 'lucide-react'
import { Notice } from '../state/useLedgerStore'

interface ToastBannerProps {
  notice: Notice | null
  onClose: () => void
}

export function ToastBanner({ notice, onClose }: ToastBannerProps) {
  if (!notice) return null

  const bar =
    notice.tone === 'verified'
      ? 'bg-[#15803D]'
      : notice.tone === 'warn'
        ? 'bg-[#B45309]'
        : 'bg-[#B91C1C]'

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[340px] max-w-[calc(100vw-2rem)] bg-white border border-[#D1D5DB] rounded-[4px] shadow-md overflow-hidden flex">
      <div className={`w-1 shrink-0 ${bar}`} />
      <div className="flex-1 px-3 py-2.5 min-w-0">
        <div className="text-[12px] font-semibold text-[#111827] leading-snug">
          {notice.title}
        </div>
        <div className="text-[11px] text-[#6B7280] mt-0.5 leading-snug">
          {notice.detail}
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        className="px-2.5 text-[#9CA3AF] hover:text-[#111827] cursor-pointer self-start pt-2.5"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}
