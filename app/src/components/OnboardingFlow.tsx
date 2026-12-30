import { useEffect, useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Upload,
  ShieldAlert,
  Loader2,
  AlertTriangle,
} from 'lucide-react'
import { formatMoney } from '../data/seedData'

interface OnboardingFlowProps {
  initialThreshold: number
  onComplete: (invoiceId: string, threshold: number) => void
  onSkipToWorkspace: () => void
}

const TRACE_STEPS = [
  'Reading PDF layout & text regions',
  'Matching PO #4821 against uploaded records',
  'Checking 180-day duplicate invoice history',
  'Verifying line-item subtotal and tax math',
]

export function OnboardingFlow({
  initialThreshold,
  onComplete,
  onSkipToWorkspace,
}: OnboardingFlowProps) {
  const [thresholdInput, setThresholdInput] = useState(String(initialThreshold))
  const [selectedSample, setSelectedSample] = useState<string>('inv-clean-4821')
  const [droppedFileName, setDroppedFileName] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isExtracting, setIsExtracting] = useState(false)
  const [traceIndex, setTraceIndex] = useState(0)

  const thresholdValue = Math.max(100, Number(thresholdInput.replace(/[^0-9]/g, '')) || 1000)

  useEffect(() => {
    if (!isExtracting) return

    const stepMs = 380
    const timer = window.setInterval(() => {
      setTraceIndex((prev) => {
        if (prev >= TRACE_STEPS.length - 1) {
          window.clearInterval(timer)
          return prev
        }
        return prev + 1
      })
    }, stepMs)

    const finish = window.setTimeout(() => {
      setIsExtracting(false)
      onComplete(selectedSample, thresholdValue)
    }, stepMs * TRACE_STEPS.length + 220)

    return () => {
      window.clearInterval(timer)
      window.clearTimeout(finish)
    }
  }, [isExtracting, onComplete, selectedSample, thresholdValue])

  const startExtraction = (invoiceId?: string) => {
    if (invoiceId) setSelectedSample(invoiceId)
    setTraceIndex(0)
    setIsExtracting(true)
  }

  const samples = [
    {
      id: 'inv-clean-4821',
      vendor: 'Apex Packaging Supplies LLC',
      invNo: 'APX-2026-4821',
      po: 'PO #4821',
      total: 638.0,
      tag: 'Clean digital PDF',
      tagTone: 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]',
      desc: 'All 3 checks pass · under $1,000 gate',
    },
    {
      id: 'inv-conflict-4910',
      vendor: 'Apex Packaging Supplies LLC',
      invNo: 'APX-2026-4910',
      po: 'PO #4910',
      total: 2450.0,
      tag: 'PO variance (+$350)',
      tagTone: 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]',
      desc: 'Shows how LedgerCheck catches an overcharge',
    },
  ]

  return (
    <div className="min-h-[calc(100vh-36px)] bg-[#F8F9FA] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl">
        {/* Minimal header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
              Flow 1 · Day-1 Setup (No ERP Connection Required)
            </div>
            <h1 className="text-[22px] font-semibold tracking-tight text-[#111827] mt-1">
              Review your first invoice in under 2 minutes
            </h1>
            <p className="text-[13px] text-[#4B5563] mt-1">
              Set one payout guard rail and drop a vendor bill. No OAuth wall, no chart-of-accounts mapping.
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E4E7EC] rounded-[8px] overflow-hidden">
          {!isExtracting ? (
            <div className="divide-y divide-[#E4E7EC]">
              {/* Step 1: One editable guard rail */}
              <div className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <span className="num w-5 h-5 rounded-full bg-[#111827] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <div>
                      <h2 className="text-[14px] font-semibold text-[#111827]">
                        Pick your payout guard rail
                      </h2>
                      <p className="text-[12px] text-[#4B5563] mt-0.5">
                        Invoices above this amount always require explicit human sign-off, even if every check passes.
                      </p>
                    </div>
                  </div>
                  <ShieldAlert className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2.5 bg-[#F8F9FA] border border-[#E4E7EC] rounded-[6px] p-3">
                  <span className="text-[13px] text-[#111827]">
                    Require human approval for invoices above
                  </span>
                  <div className="relative flex items-center">
                    <span className="num absolute left-2.5 text-[13px] text-[#4B5563]">$</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label="Approval threshold in USD"
                      value={thresholdInput}
                      onChange={(e) => setThresholdInput(e.target.value)}
                      className="num w-24 pl-6 pr-2 py-1 text-[13px] font-semibold bg-white border border-[#D1D5DB] rounded-[5px] text-[#111827] focus:outline-none focus:border-[#111827]"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 ml-auto">
                    {[500, 1000, 2500].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setThresholdInput(String(preset))}
                        className={`num text-[11px] px-2 py-1 rounded-[4px] border cursor-pointer transition-colors ${
                          thresholdValue === preset
                            ? 'bg-[#111827] text-white border-[#111827]'
                            : 'bg-white text-[#4B5563] border-[#E4E7EC] hover:border-[#9CA3AF]'
                        }`}
                      >
                        ${preset.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Step 2: Select sample invoice or drop file */}
              <div className="p-5 sm:p-6">
                <div className="flex items-center gap-2.5 mb-4">
                  <span className="num w-5 h-5 rounded-full bg-[#111827] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <div>
                    <h2 className="text-[14px] font-semibold text-[#111827]">
                      Select a sample invoice or drop a PDF
                    </h2>
                    <p className="text-[12px] text-[#4B5563] mt-0.5">
                      Pick one below to test immediately — no local file needed.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                  {samples.map((s) => {
                    const selected = selectedSample === s.id
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setSelectedSample(s.id)
                          setDroppedFileName(null)
                        }}
                        className={`text-left p-3.5 rounded-[6px] border transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#111827] bg-[#F8F9FA]'
                            : 'border-[#E4E7EC] bg-white hover:border-[#9CA3AF]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#111827]">
                            <FileText className="w-3.5 h-3.5 text-[#4B5563]" />
                            <span className="num">{s.invNo}</span>
                          </span>
                          <span className="num text-[13px] font-semibold text-[#111827]">
                            {formatMoney(s.total)}
                          </span>
                        </div>
                        <div className="text-[12px] text-[#111827] font-medium truncate">
                          {s.vendor}
                        </div>
                        <div className="text-[11px] text-[#4B5563] mt-1">{s.desc}</div>
                        <div className="mt-2.5 flex items-center justify-between">
                          <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-[4px] border ${s.tagTone}`}>
                            {s.tag}
                          </span>
                          <span className="num text-[11px] text-[#4B5563]">{s.po}</span>
                        </div>
                      </button>
                    )
                  })}
                </div>

                {/* Lightweight dropzone */}
                <label
                  onDragOver={(e) => {
                    e.preventDefault()
                    setIsDragging(true)
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setIsDragging(false)
                    const file = e.dataTransfer.files?.[0]
                    if (file) {
                      setDroppedFileName(file.name)
                      setSelectedSample('inv-clean-4821')
                    }
                  }}
                  className={`flex items-center justify-center gap-2.5 border border-dashed rounded-[6px] px-4 py-3 text-[12px] cursor-pointer transition-colors ${
                    isDragging
                      ? 'border-[#111827] bg-[#F3F4F6] text-[#111827]'
                      : 'border-[#D1D5DB] bg-[#F8F9FA] text-[#4B5563] hover:border-[#9CA3AF]'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {droppedFileName ? (
                      <>
                        Loaded <span className="num font-medium text-[#111827]">{droppedFileName}</span> (mapped to sample extraction)
                      </>
                    ) : (
                      'Or drop a vendor PDF here (optional — sample works offline)'
                    )}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        setDroppedFileName(file.name)
                        setSelectedSample('inv-clean-4821')
                      }
                    }}
                  />
                </label>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={onSkipToWorkspace}
                    className="text-[12px] text-[#4B5563] hover:text-[#111827] underline underline-offset-2 cursor-pointer"
                  >
                    Open full 5-invoice queue directly
                  </button>
                  <button
                    type="button"
                    onClick={() => startExtraction()}
                    className="inline-flex items-center gap-2 bg-[#111827] hover:bg-[#1F2937] text-white text-[13px] font-medium px-4 py-2 rounded-[6px] transition-colors cursor-pointer"
                  >
                    <span>Parse &amp; Verify Invoice</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Staged 1.5s extraction trace */
            <div className="p-8 sm:p-10">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                    Processing Invoice
                  </div>
                  <h2 className="text-[17px] font-semibold text-[#111827] mt-0.5">
                    Extracting fields &amp; running deterministic checks…
                  </h2>
                </div>
                <span className="num text-[12px] px-2 py-1 rounded-[4px] bg-[#F3F4F6] text-[#111827] border border-[#E4E7EC]">
                  {selectedSample === 'inv-conflict-4910' ? 'APX-2026-4910' : 'APX-2026-4821'}
                </span>
              </div>

              <div className="space-y-3 border border-[#E4E7EC] rounded-[6px] p-4 bg-[#F8F9FA]">
                {TRACE_STEPS.map((label, idx) => {
                  const done = idx < traceIndex
                  const current = idx === traceIndex
                  const displayLabel =
                    selectedSample === 'inv-conflict-4910' && idx === 1
                      ? 'Matching PO #4910 against uploaded records'
                      : label
                  return (
                    <div key={label} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 text-[13px]">
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                        ) : current ? (
                          <Loader2 className="w-4 h-4 text-[#111827] animate-spin shrink-0" />
                        ) : (
                          <span className="w-4 h-4 rounded-full border border-[#D1D5DB] shrink-0" />
                        )}
                        <span
                          className={
                            done
                              ? 'text-[#111827]'
                              : current
                                ? 'text-[#111827] font-medium'
                                : 'text-[#9CA3AF]'
                          }
                        >
                          {displayLabel}
                        </span>
                      </div>
                      <span className="num text-[11px] text-[#4B5563]">
                        {done ? 'Done' : current ? 'Checking' : 'Queued'}
                      </span>
                    </div>
                  )
                })}
              </div>

              <div className="mt-4 flex items-center gap-2 text-[12px] text-[#4B5563]">
                <AlertTriangle className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
                <span>
                  Guard rail active: sign-off enforced above{' '}
                  <span className="num font-medium text-[#111827]">{formatMoney(thresholdValue)}</span>.
                </span>
              </div>
            </div>
          )}
        </div>

        <p className="text-[11px] text-[#6B7280] mt-3 text-center">
          No login required. All approvals, edits, and vendor rules persist locally in your browser via <span className="num">localStorage</span>.
        </p>
      </div>
    </div>
  )
}
