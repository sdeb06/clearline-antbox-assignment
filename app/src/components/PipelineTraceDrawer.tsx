import { useState } from 'react'
import { ChevronRight, ChevronDown } from 'lucide-react'
import { PipelineTrace } from '../types/ledger'

interface PipelineTraceDrawerProps {
  pipeline: PipelineTrace
}

export function PipelineTraceDrawer({ pipeline }: PipelineTraceDrawerProps) {
  const [open, setOpen] = useState(false)

  return (
    <div className="border border-[#E5E7EB] rounded-[4px] bg-[#F7F8F9] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3 py-1.5 flex items-center justify-between gap-2 text-left hover:bg-[#EFEFEF]/60 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-1.5 min-w-0 text-[10px] text-[#374151]">
          {open ? (
            <ChevronDown className="w-3 h-3 text-[#6B7280] shrink-0" />
          ) : (
            <ChevronRight className="w-3 h-3 text-[#6B7280] shrink-0" />
          )}
          <span className="num truncate">
            <span className="font-semibold text-[#111827]">Pipeline:</span>{' '}
            Layout OCR ({pipeline.ocrDurationSec.toFixed(1)}s) · Deterministic Rules ({pipeline.rulesDurationMs}ms) · Policy Gate (Active)
          </span>
        </div>
        <span className="num text-[9px] text-[#6B7280] shrink-0">
          {open ? 'Hide' : 'Trace'}
        </span>
      </button>

      {open && (
        <div className="border-t border-[#E5E7EB] bg-white px-3 py-2.5 space-y-2.5 text-[11px]">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#111827]">
                Layer 1 — Probabilistic / Vision OCR
              </span>
              <span className="num text-[10px] text-[#6B7280]">
                {pipeline.ocrDurationSec.toFixed(1)}s · {pipeline.tokensExtracted} tokens
              </span>
            </div>
            <p className="text-[#6B7280] leading-snug">
              Extracts raw text, bounding-box coords <span className="num">(x, y, w, h)</span>, and token confidence. Never computes totals or approves money.
              {pipeline.abstainedCount > 0 && (
                <span className="text-[#B45309] font-medium">
                  {' '}Abstained on {pipeline.abstainedCount} field (conf &lt; 0.85).
                </span>
              )}
            </p>
          </div>

          <div className="border-t border-[#E5E7EB] pt-2 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#111827]">
                Layer 2 — Deterministic Code
              </span>
              <span className="num text-[10px] text-[#15803D]">
                {pipeline.rulesDurationMs}ms · {pipeline.ruleVersion}
              </span>
            </div>
            <p className="text-[#6B7280] leading-snug">
              Recomputes line math, tax %, PO cap variance, and invoice/shipment <span className="num">dup_hash</span> collisions. Zero LLM involvement.
            </p>
          </div>

          <div className="border-t border-[#E5E7EB] pt-2 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#111827]">
                Layer 3 — Hard Policy Gate
              </span>
              <span className="num text-[10px] text-[#6B7280]">Code-enforced</span>
            </div>
            <div className="space-y-1 pt-0.5">
              {pipeline.policyTriggers.map((t) => (
                <div
                  key={t}
                  className="num text-[10px] px-1.5 py-0.5 rounded-[2px] bg-[#F7F8F9] border border-[#E5E7EB] text-[#374151]"
                >
                  {t}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
