import { useEffect, useState } from 'react'
import { ArrowRight, Upload, Check, Loader2, X, FileText } from 'lucide-react'
import { formatMoney } from '../data/seedData'
import { UploadedFileMeta } from '../types/ledger'

interface OnboardingFlowProps {
  initialThreshold: number
  onComplete: (invoiceId: string, threshold: number, uploaded?: UploadedFileMeta) => void
  onSkipToQueue: () => void
}

export function OnboardingFlow({
  initialThreshold,
  onComplete,
  onSkipToQueue,
}: OnboardingFlowProps) {
  const [thresholdInput, setThresholdInput] = useState(String(initialThreshold))
  const [selectedId, setSelectedId] = useState<string>('BRL-2026-3104')
  const [uploadedFile, setUploadedFile] = useState<UploadedFileMeta | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [running, setRunning] = useState(false)
  const [step, setStep] = useState(0)

  const thresholdValue = Math.max(100, Number(thresholdInput.replace(/[^0-9]/g, '')) || 1000)

  const handlePickedFile = (file: File) => {
    if (uploadedFile?.url) {
      URL.revokeObjectURL(uploadedFile.url)
    }
    const meta: UploadedFileMeta = {
      name: file.name,
      url: URL.createObjectURL(file),
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
      mimeType: file.type || 'application/pdf',
    }
    setUploadedFile(meta)
    setSelectedId('__uploaded__')
  }

  const clearUploadedFile = () => {
    if (uploadedFile?.url) {
      URL.revokeObjectURL(uploadedFile.url)
    }
    setUploadedFile(null)
    setSelectedId('BRL-2026-3104')
  }

  const activeIsUpload = selectedId === '__uploaded__' && uploadedFile !== null

  const layers = activeIsUpload
    ? [
        { layer: 'L1', label: `Loading ${uploadedFile.name} into document viewer`, ms: '0.2s' },
        { layer: 'L2', label: 'No live OCR backend in demo — abstaining rather than guessing', ms: '8ms' },
        { layer: 'L3', label: `Applying ${formatMoney(thresholdValue)} manual sign-off policy gate`, ms: '2ms' },
      ]
    : [
        { layer: 'L1', label: 'Layout OCR — extracting tokens & bounding boxes', ms: '1.1s' },
        {
          layer: 'L2',
          label:
            selectedId === 'APX-2026-0842'
              ? 'Deterministic Rules — line math, tax %, PO-4821 & dup_hash'
              : 'Deterministic Rules — line math, tax %, PO-4790 & dup_hash',
          ms: '14ms',
        },
        { layer: 'L3', label: 'Policy Gate — checking payout threshold & abstention flags', ms: '2ms' },
      ]

  useEffect(() => {
    if (!running) return
    const t = window.setInterval(() => {
      setStep((s) => (s < layers.length - 1 ? s + 1 : s))
    }, 440)
    const done = window.setTimeout(() => {
      setRunning(false)
      if (activeIsUpload && uploadedFile) {
        onComplete('UPL-2026-01', thresholdValue, uploadedFile)
      } else {
        onComplete(selectedId, thresholdValue)
      }
    }, 1420)
    return () => {
      window.clearInterval(t)
      window.clearTimeout(done)
    }
  }, [running, onComplete, selectedId, thresholdValue, activeIsUpload, uploadedFile, layers.length])

  const samples = [
    {
      id: 'BRL-2026-3104',
      vendor: 'Brightline Print Co.',
      po: 'PO-4790',
      amount: 640.0,
      note: 'Clean baseline · 4/4 checks pass · below cap',
      status: 'Clean',
      statusCls: 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]',
    },
    {
      id: 'APX-2026-0842',
      vendor: 'Apex Packaging Supplies Pvt Ltd',
      po: 'PO-4821',
      amount: 1488.0,
      note: 'Part B Task 1 · smudged qty + $72 tax overcharge',
      status: 'Exception',
      statusCls: 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]',
    },
  ]

  return (
    <div className="flex-1 bg-[#F7F8F9] flex items-center justify-center p-6">
      <div className="w-full max-w-xl">
        <div className="mb-5">
          <div className="num text-[10px] font-medium uppercase tracking-wider text-[#6B7280]">
            LedgerCheck · Day-1 Setup (No ERP OAuth Required)
          </div>
          <h1 className="text-[20px] font-semibold tracking-tight text-[#111827] mt-1">
            Set one payout cap and verify a bill
          </h1>
          <p className="text-[12px] text-[#6B7280] mt-1">
            Skips chart-of-accounts mapping and ERP integration. Lands directly in an evidence-linked review queue.
          </p>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-[6px] divide-y divide-[#E5E7EB]">
          {!running ? (
            <>
              <div className="p-5">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <label className="text-[12px] font-semibold text-[#111827]">
                    1. Manual sign-off threshold
                  </label>
                  <span className="num text-[10px] text-[#6B7280]">GATE_PAYOUT_THRESHOLD</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 bg-[#F7F8F9] border border-[#E5E7EB] rounded-[4px] p-2.5">
                  <span className="text-[12px] text-[#374151]">
                    Require manual approval above
                  </span>
                  <div className="relative">
                    <span className="num absolute left-2 top-1/2 -translate-y-1/2 text-[12px] text-[#6B7280]">
                      $
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={thresholdInput}
                      onChange={(e) => setThresholdInput(e.target.value)}
                      className="num w-24 pl-5 pr-2 py-1 text-[12px] font-semibold bg-white border border-[#D1D5DB] rounded-[3px] focus:outline-none focus:border-[#111827]"
                    />
                  </div>
                  <div className="flex items-center gap-1 ml-auto">
                    {[500, 1000, 2500].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setThresholdInput(String(val))}
                        className={`num text-[11px] px-2 py-0.5 rounded-[3px] border cursor-pointer ${
                          thresholdValue === val
                            ? 'bg-[#111827] text-white border-[#111827]'
                            : 'bg-white text-[#6B7280] border-[#E5E7EB] hover:text-[#111827]'
                        }`}
                      >
                        ${val.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-5">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[12px] font-semibold text-[#111827]">
                    2. Choose a sample invoice or upload your own
                  </span>
                  <span className="text-[11px] text-[#6B7280]">PDF / PNG / JPG</span>
                </div>

                <div className="space-y-2 mb-3">
                  {samples.map((s) => {
                    const active = selectedId === s.id
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedId(s.id)}
                        className={`w-full text-left p-3 rounded-[4px] border transition-colors cursor-pointer ${
                          active
                            ? 'border-[#111827] bg-[#F7F8F9] ring-1 ring-[#111827]'
                            : 'border-[#E5E7EB] bg-white hover:border-[#9CA3AF]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="num text-[12px] font-semibold text-[#111827]">
                              {s.id}
                            </span>
                            <span className={`num text-[10px] px-1.5 py-0.5 rounded-[3px] border ${s.statusCls}`}>
                              {s.status}
                            </span>
                          </div>
                          <span className="num text-[12px] font-semibold text-[#111827]">
                            {formatMoney(s.amount)}
                          </span>
                        </div>
                        <div className="text-[12px] text-[#374151] mt-1">
                          {s.vendor} · <span className="num text-[#6B7280]">{s.po}</span>
                        </div>
                        <div className="text-[11px] text-[#6B7280] mt-0.5">{s.note}</div>
                      </button>
                    )
                  })}
                </div>

                {/* Upload card — clearly highlights when selected instead of pre-selected sample */}
                {uploadedFile ? (
                  <div
                    onClick={() => setSelectedId('__uploaded__')}
                    className={`p-3 rounded-[4px] border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                      activeIsUpload
                        ? 'border-[#111827] bg-[#F7F8F9] ring-1 ring-[#111827]'
                        : 'border-[#E5E7EB] bg-white hover:border-[#9CA3AF]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-[#111827] shrink-0" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="num text-[12px] font-semibold text-[#111827] truncate">
                            {uploadedFile.name}
                          </span>
                          <span className="num text-[10px] px-1.5 py-0.5 rounded-[3px] border text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0] shrink-0">
                            Selected
                          </span>
                        </div>
                        <div className="num text-[10px] text-[#6B7280] mt-0.5">
                          {uploadedFile.sizeKb} KB · Opens your real file in the left pane (manual entry mode — no live OCR backend)
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Remove uploaded file"
                      onClick={(e) => {
                        e.stopPropagation()
                        clearUploadedFile()
                      }}
                      className="p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <label
                    onDragOver={(e) => {
                      e.preventDefault()
                      setIsDragging(true)
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault()
                      setIsDragging(false)
                      const f = e.dataTransfer.files?.[0]
                      if (f) handlePickedFile(f)
                    }}
                    className={`flex items-center justify-center gap-2 border border-dashed rounded-[4px] px-3 py-2.5 text-[11px] cursor-pointer transition-colors ${
                      isDragging
                        ? 'border-[#111827] bg-[#F3F4F6] text-[#111827]'
                        : 'border-[#D1D5DB] bg-[#F7F8F9] text-[#6B7280] hover:border-[#9CA3AF]'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Optional: drop or select a PDF / image from disk</span>
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) handlePickedFile(f)
                        e.target.value = ''
                      }}
                    />
                  </label>
                )}

                <div className="mt-4 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={onSkipToQueue}
                    className="text-[11px] text-[#6B7280] hover:text-[#111827] underline underline-offset-2 cursor-pointer"
                  >
                    Open full 5-bill queue
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStep(0)
                      setRunning(true)
                    }}
                    className="inline-flex items-center gap-1.5 bg-[#111827] hover:bg-[#1F2937] text-white text-[12px] font-medium px-3.5 py-2 rounded-[4px] cursor-pointer"
                  >
                    <span>
                      {activeIsUpload ? 'Open Uploaded File' : 'Run Pipeline & Review'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[13px] font-semibold text-[#111827]">
                  Executing 3-layer verification pipeline
                </span>
                <span className="num text-[11px] text-[#6B7280]">
                  {activeIsUpload ? uploadedFile.name : selectedId}
                </span>
              </div>
              <div className="border border-[#E5E7EB] rounded-[4px] divide-y divide-[#E5E7EB] bg-[#F7F8F9]">
                {layers.map((l, idx) => {
                  const done = idx < step
                  const current = idx === step
                  return (
                    <div key={l.layer} className="px-3 py-2.5 flex items-center justify-between gap-3 text-[12px]">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {done ? (
                          <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                        ) : current ? (
                          <Loader2 className="w-3.5 h-3.5 text-[#111827] animate-spin shrink-0" />
                        ) : (
                          <span className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span className="num text-[10px] font-semibold px-1 py-0.5 bg-white border border-[#E5E7EB] rounded-[2px] text-[#111827] shrink-0">
                          {l.layer}
                        </span>
                        <span className={`truncate ${done || current ? 'text-[#111827]' : 'text-[#9CA3AF]'}`}>
                          {l.label}
                        </span>
                      </div>
                      <span className="num text-[10px] text-[#6B7280] shrink-0">
                        {done ? l.ms : current ? 'running' : 'queued'}
                      </span>
                    </div>
                  )
                })}
              </div>
              <div className="mt-3 text-[11px] text-[#6B7280]">
                Policy gate enforced at <span className="num text-[#111827]">{formatMoney(thresholdValue)}</span>.
              </div>
            </div>
          )}
        </div>

        <p className="text-[10px] text-[#9CA3AF] mt-3 text-center">
          No ERP OAuth jumpscare on Day 1. No &ldquo;bro trust me&rdquo; totals either.
        </p>
      </div>
    </div>
  )
}
