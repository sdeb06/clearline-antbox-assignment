import { CheckCircle2, AlertTriangle, XCircle, X } from 'lucide-react'
import { ToastNotice } from '../state/useLedgerStore'

interface ToastBannerProps {
  toast: ToastNotice | null
  onClose: () => void
}

export function ToastBanner({ toast, onClose }: ToastBannerProps) {
  if (!toast) return null

  const toneStyles =
    toast.tone === 'verified'
      ? {
          icon: CheckCircle2,
          iconCls: 'text-[#15803D]',
          border: 'border-[#BBF7D0]',
        }
      : toast.tone === 'review'
        ? {
            icon: AlertTriangle,
            iconCls: 'text-[#B45309]',
            border: 'border-[#FDE68A]',
          }
        : {
            icon: XCircle,
            iconCls: 'text-[#B91C1C]',
            border: 'border-[#FECACA]',
          }

  const Icon = toneStyles.icon

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-md w-[calc(100vw-2rem)]">
      <div
        className={`bg-white border ${toneStyles.border} rounded-[8px] shadow-lg px-4 py-3 flex items-start gap-3`}
      >
        <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${toneStyles.iconCls}`} />
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-semibold text-[#111827]">{toast.title}</div>
          <div className="text-[12px] text-[#4B5563] mt-0.5 leading-snug">{toast.detail}</div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close notification"
          className="text-[#6B7280] hover:text-[#111827] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}
