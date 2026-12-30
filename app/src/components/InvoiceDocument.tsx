import { useState } from 'react'
import { Eye, ScanLine, AlertTriangle } from 'lucide-react'
import { formatMoney } from '../data/seedData'
import { FieldKey, InvoiceRecord } from '../types/ledger'

interface InvoiceDocumentProps {
  invoice: InvoiceRecord
  activeField: FieldKey | null
  onSelectField: (field: FieldKey | null) => void
}

export function InvoiceDocument({
  invoice,
  activeField,
  onSelectField,
}: InvoiceDocumentProps) {
  const [revealSmudge, setRevealSmudge] = useState(false)

  const boxClass = (field: FieldKey, opts?: { uncertain?: boolean; conflict?: boolean }) => {
    const isActive = activeField === field
    if (opts?.conflict) {
      return isActive
        ? 'ring-2 ring-[#B91C1C] bg-[#FEF2F2]/80 rounded-[3px] relative'
        : 'ring-1 ring-[#FECACA] bg-[#FEF2F2]/40 hover:ring-[#B91C1C] rounded-[3px] relative'
    }
    if (opts?.uncertain) {
      return isActive
        ? 'ring-2 ring-[#B45309] bg-[#FFFBEB]/85 rounded-[3px] relative'
        : 'ring-1 ring-dashed ring-[#D97706] bg-[#FFFBEB]/65 hover:ring-[#B45309] rounded-[3px] relative'
    }
    return isActive
      ? 'ring-2 ring-[#111827] bg-[#F3F4F6]/80 rounded-[3px] relative'
      : 'ring-1 ring-transparent hover:ring-[#9CA3AF] hover:bg-[#F8F9FA]/70 rounded-[3px] relative'
  }

  const Callout = ({ field, label, tone = 'dark' }: { field: FieldKey; label: string; tone?: 'dark' | 'amber' | 'red' }) => {
    if (activeField !== field) return null
    const bg =
      tone === 'red' ? 'bg-[#B91C1C]' : tone === 'amber' ? 'bg-[#B45309]' : 'bg-[#111827]'
    return (
      <span
        className={`absolute -top-5 right-0 z-20 whitespace-nowrap ${bg} text-white text-[9px] font-medium px-1.5 py-0.5 rounded-[3px] shadow-sm pointer-events-none`}
      >
        {label}
      </span>
    )
  }

  const isTaxSmudged = invoice.scenario === 'low_confidence_scan' && invoice.fields.tax.uncertain
  const isTotalConflict = invoice.scenario === 'source_conflict'
  const isMissingPo = invoice.scenario === 'missing_po' && !invoice.poNumber

  return (
    <div className="flex-1 min-w-[360px] bg-[#F1F3F5] border-r border-[#E4E7EC] flex flex-col overflow-hidden">
      {/* Document Toolbar */}
      <div className="px-4 py-2 bg-white border-b border-[#E4E7EC] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[12px] text-[#4B5563] min-w-0">
          <ScanLine className="w-3.5 h-3.5 text-[#111827] shrink-0" />
          <span className="num font-medium text-[#111827] truncate">
            {invoice.invoiceNumber}.pdf
          </span>
          <span className="text-[#9CA3AF]">·</span>
          <span className="truncate text-[11px]">
            {invoice.scanRefNote ?? 'Digital PDF · Page 1 of 1'}
          </span>
        </div>

        {invoice.scenario === 'low_confidence_scan' && (
          <button
            type="button"
            onClick={() => setRevealSmudge((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-[4px] border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] hover:bg-[#FEF3C7] transition-colors cursor-pointer shrink-0"
          >
            <Eye className="w-3 h-3" />
            <span>{revealSmudge ? 'Hide magnifier' : 'Inspect scan zoom'}</span>
          </button>
        )}
      </div>

      {/* Scrollable paper canvas */}
      <div className="flex-1 overflow-y-auto p-5 lg:p-7 flex justify-center">
        <div
          className="invoice-paper w-full max-w-[600px] border border-[#D1D5DB] rounded-[3px] p-7 sm:p-8 text-[#111827] relative self-start"
          onClick={(e) => {
            if (e.target === e.currentTarget) onSelectField(null)
          }}
        >
          {/* Subtle receipt watermark stamp when processed */}
          {invoice.status === 'approved' && (
            <div className="absolute top-6 right-28 border-2 border-[#15803D] text-[#15803D] text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-[3px] -rotate-6 opacity-80 pointer-events-none">
              Approved
            </div>
          )}
          {invoice.status === 'held' && (
            <div className="absolute top-6 right-28 border-2 border-[#B45309] text-[#B45309] text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-[3px] -rotate-6 opacity-80 pointer-events-none">
              On Hold
            </div>
          )}
          {invoice.status === 'rejected' && (
            <div className="absolute top-6 right-28 border-2 border-[#B91C1C] text-[#B91C1C] text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-[3px] -rotate-6 opacity-80 pointer-events-none">
              Rejected
            </div>
          )}

          {/* Header row */}
          <div className="flex items-start justify-between gap-6 pb-5 border-b border-[#E4E7EC]">
            <div
              onMouseEnter={() => onSelectField('vendor')}
              onMouseLeave={() => onSelectField(null)}
              onClick={() => onSelectField('vendor')}
              className={`p-1.5 -m-1.5 cursor-pointer transition-all ${boxClass('vendor')}`}
            >
              <Callout field="vendor" label={invoice.fields.vendor.citation} />
              <div className="text-[16px] font-bold tracking-tight text-[#111827]">
                {invoice.vendorName}
              </div>
              <div className="text-[11px] text-[#4B5563] mt-1 leading-relaxed max-w-[260px]">
                {invoice.vendorAddress}
              </div>
              <div className="num text-[10px] text-[#6B7280] mt-1">
                {invoice.vendorEmail} · {invoice.vendorTaxId}
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-[18px] font-semibold tracking-tight text-[#111827] uppercase">
                Invoice
              </div>
              <div className="mt-2 space-y-1 text-[11px]">
                <div
                  onMouseEnter={() => onSelectField('invoiceNumber')}
                  onMouseLeave={() => onSelectField(null)}
                  onClick={() => onSelectField('invoiceNumber')}
                  className={`inline-flex items-center gap-2 px-1.5 py-0.5 cursor-pointer transition-all ${boxClass('invoiceNumber')}`}
                >
                  <Callout field="invoiceNumber" label={invoice.fields.invoiceNumber.citation} />
                  <span className="text-[#6B7280]">No.</span>
                  <span className="num font-semibold text-[#111827]">{invoice.invoiceNumber}</span>
                </div>
                <div className="text-[#4B5563] px-1.5">
                  Date: <span className="num text-[#111827]">{invoice.invoiceDate}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bill To + Reference boxes */}
          <div className="grid grid-cols-2 gap-4 py-4 border-b border-[#E4E7EC] text-[11px]">
            <div>
              <div className="text-[9px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Bill To
              </div>
              <div className="text-[#111827] font-medium mt-1">{invoice.billTo}</div>
              <div className="text-[#4B5563] mt-0.5">Harborview Receiving Dock, Unit 12</div>
            </div>

            <div className="space-y-1.5 text-right">
              <div
                onMouseEnter={() => onSelectField('poNumber')}
                onMouseLeave={() => onSelectField(null)}
                onClick={() => onSelectField('poNumber')}
                className={`inline-flex items-center justify-end gap-2 px-1.5 py-0.5 cursor-pointer transition-all ${boxClass('poNumber', {
                  uncertain: isMissingPo,
                })}`}
              >
                <Callout
                  field="poNumber"
                  label={invoice.fields.poNumber.citation}
                  tone={isMissingPo ? 'amber' : 'dark'}
                />
                <span className="text-[#6B7280]">PO Ref:</span>
                <span className={`num font-semibold ${isMissingPo ? 'text-[#B45309] italic' : 'text-[#111827]'}`}>
                  {invoice.poNumber ?? '— None —'}
                </span>
              </div>
              <br />
              <div
                onMouseEnter={() => onSelectField('dueDate')}
                onMouseLeave={() => onSelectField(null)}
                onClick={() => onSelectField('dueDate')}
                className={`inline-flex items-center justify-end gap-2 px-1.5 py-0.5 cursor-pointer transition-all ${boxClass('dueDate')}`}
              >
                <Callout field="dueDate" label={invoice.fields.dueDate.citation} />
                <span className="text-[#6B7280]">Due Date:</span>
                <span className="num font-semibold text-[#111827]">{invoice.dueDate}</span>
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="py-4">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#111827] text-[10px] uppercase tracking-wider text-[#4B5563]">
                  <th className="py-1.5 font-semibold">Description</th>
                  <th className="py-1.5 font-semibold text-right w-16">Qty</th>
                  <th className="py-1.5 font-semibold text-right w-20">Rate</th>
                  <th className="py-1.5 font-semibold text-right w-24">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC] text-[12px]">
                {invoice.lineItems.map((item, idx) => (
                  <tr
                    key={item.description}
                    className={
                      isTotalConflict && idx === 0
                        ? 'bg-[#FEF2F2]/60'
                        : ''
                    }
                  >
                    <td className="py-2.5 pr-3 text-[#111827]">
                      {item.description}
                      {isTotalConflict && idx === 0 && (
                        <div className="text-[10px] text-[#B91C1C] font-medium mt-0.5">
                          PO #4910 authorized 45 cartons @ $40.00/ea
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 text-right num text-[#4B5563]">
                      {item.qty}
                    </td>
                    <td className="py-2.5 text-right num text-[#4B5563]">
                      {formatMoney(item.unitPrice)}
                    </td>
                    <td className="py-2.5 text-right num font-medium text-[#111827]">
                      {formatMoney(item.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals box */}
          <div className="pt-2 border-t border-[#E4E7EC] flex justify-end">
            <div className="w-72 space-y-1.5 text-[12px]">
              {/* Subtotal */}
              <div
                onMouseEnter={() => onSelectField('subtotal')}
                onMouseLeave={() => onSelectField(null)}
                onClick={() => onSelectField('subtotal')}
                className={`flex items-center justify-between px-2 py-1 cursor-pointer transition-all ${boxClass('subtotal')}`}
              >
                <Callout field="subtotal" label={invoice.fields.subtotal.citation} />
                <span className="text-[#4B5563]">Subtotal</span>
                <span className="num text-[#111827]">{formatMoney(invoice.subtotal)}</span>
              </div>

              {/* Tax row (with optional thermal smudge effect!) */}
              <div
                onMouseEnter={() => onSelectField('tax')}
                onMouseLeave={() => onSelectField(null)}
                onClick={() => onSelectField('tax')}
                className={`flex items-center justify-between px-2 py-1.5 cursor-pointer transition-all ${boxClass('tax', {
                  uncertain: isTaxSmudged,
                })}`}
              >
                <Callout
                  field="tax"
                  label={invoice.fields.tax.citation}
                  tone={isTaxSmudged ? 'amber' : 'dark'}
                />
                <span className="text-[#4B5563] text-[11px]">{invoice.taxRateLabel}</span>
                <span className="relative flex items-center gap-1.5">
                  <span
                    className={`num ${
                      isTaxSmudged && !revealSmudge
                        ? 'smudge-region text-[#111827] font-medium'
                        : 'text-[#111827] font-medium'
                    }`}
                  >
                    {invoice.scenario === 'low_confidence_scan'
                      ? '$63.60'
                      : formatMoney(invoice.taxAmount)}
                  </span>
                </span>
              </div>

              {isTaxSmudged && (
                <div className="flex items-start gap-1.5 px-2 py-1.5 rounded-[4px] bg-[#FFFBEB] border border-[#FDE68A] text-[10px] text-[#92400E] leading-snug">
                  <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5 text-[#B45309]" />
                  <span>
                    {revealSmudge
                      ? 'Zoomed crease view: thermal ink appears to read $63.60. Confirm on the right panel.'
                      : 'Crease/smudge detected in scan region. Enter value manually on the right.'}
                  </span>
                </div>
              )}

              {/* Total row */}
              <div
                onMouseEnter={() => onSelectField('total')}
                onMouseLeave={() => onSelectField(null)}
                onClick={() => onSelectField('total')}
                className={`flex items-center justify-between px-2 py-2 border-t border-[#111827] cursor-pointer transition-all ${boxClass('total', {
                  conflict: isTotalConflict,
                  uncertain: isTaxSmudged,
                })}`}
              >
                <Callout
                  field="total"
                  label={invoice.fields.total.citation}
                  tone={isTotalConflict ? 'red' : isTaxSmudged ? 'amber' : 'dark'}
                />
                <span className="text-[12px] font-bold uppercase tracking-wide text-[#111827]">
                  Total Due
                </span>
                <span
                  className={`num text-[15px] font-bold ${
                    isTotalConflict
                      ? 'text-[#B91C1C]'
                      : isTaxSmudged && !revealSmudge
                        ? 'smudge-region text-[#111827]'
                        : 'text-[#111827]'
                  }`}
                >
                  {invoice.scenario === 'low_confidence_scan'
                    ? '$858.60'
                    : formatMoney(invoice.total)}
                </span>
              </div>
            </div>
          </div>

          {/* Remittance footer */}
          <div className="mt-8 pt-4 border-t border-dashed border-[#D1D5DB] flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#6B7280]">
            <span>Remit ACH · Routing 021000021 · Acct •••• 4819</span>
            <span className="num">Page 1 / 1 · SHA-256 verified</span>
          </div>
        </div>
      </div>

      {/* Bottom caption hint */}
      <div className="px-4 py-1.5 bg-white border-t border-[#E4E7EC] text-[11px] text-[#4B5563] flex items-center justify-between">
        <span>Hover or click any field on the document or right panel to inspect its source citation.</span>
        {activeField && (
          <span className="num text-[11px] font-medium text-[#111827]">
            Source: {invoice.fields[activeField].citation}
          </span>
        )}
      </div>
    </div>
  )
}
