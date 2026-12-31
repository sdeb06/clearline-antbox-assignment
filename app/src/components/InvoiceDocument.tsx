import { useState } from 'react'
import { Eye } from 'lucide-react'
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
  const [inspectZoom, setInspectZoom] = useState(false)

  const boxCls = (
    field: FieldKey,
    tone: 'default' | 'warn' | 'fail' = 'default',
  ) => {
    const active = activeField === field
    if (tone === 'fail') {
      return active
        ? 'ring-2 ring-[#B91C1C] bg-[#FEF2F2] rounded-[2px] relative'
        : 'ring-1 ring-[#FECACA] bg-[#FEF2F2]/50 hover:ring-[#B91C1C] rounded-[2px] relative'
    }
    if (tone === 'warn') {
      return active
        ? 'ring-2 ring-[#B45309] bg-[#FFFBEB] rounded-[2px] relative'
        : 'ring-1 ring-dashed ring-[#D97706] bg-[#FFFBEB]/60 hover:ring-[#B45309] rounded-[2px] relative'
    }
    return active
      ? 'ring-2 ring-[#111827] bg-[#F3F4F6] rounded-[2px] relative'
      : 'ring-1 ring-transparent hover:ring-[#9CA3AF] hover:bg-[#F7F8F9] rounded-[2px] relative'
  }

  const Tag = ({
    field,
    tone = 'default',
  }: {
    field: FieldKey
    tone?: 'default' | 'warn' | 'fail'
  }) => {
    if (activeField !== field || !invoice.fields[field]) return null
    const f = invoice.fields[field]!
    const bg =
      tone === 'fail'
        ? 'bg-[#B91C1C]'
        : tone === 'warn'
          ? 'bg-[#B45309]'
          : 'bg-[#111827]'
    return (
      <span
        className={`num absolute -top-5 right-0 z-20 whitespace-nowrap ${bg} text-white text-[9px] font-medium px-1.5 py-0.5 rounded-[2px] pointer-events-none`}
      >
        {f.regionTag}
      </span>
    )
  }

  const isLocalTaxError =
    invoice.scenario === 'low_confidence_tax_error' && !invoice.taxErrorResolved
  const isQtySmudged =
    invoice.scenario === 'low_confidence_tax_error' &&
    Boolean(invoice.fields.line3Qty?.uncertain)
  const isMissingPo = invoice.scenario === 'missing_po' && !invoice.poNumber
  const isConflict = invoice.status === 'conflict'

  if (invoice.scenario === 'uploaded_preview' && invoice.uploadedFile) {
    const isImage = invoice.uploadedFile.mimeType.startsWith('image/')
    return (
      <div className="flex-1 min-w-0 bg-[#F1F2F4] border-r border-[#E5E7EB] flex flex-col overflow-hidden">
        <div className="px-4 py-1.5 bg-white border-b border-[#E5E7EB] flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="num font-medium text-[#111827] truncate">
              {invoice.uploadedFile.name}
            </span>
            <span className="text-[#D1D5DB]">|</span>
            <span className="num text-[#6B7280] shrink-0">
              {invoice.uploadedFile.sizeKb} KB · Local preview
            </span>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-4 flex items-center justify-center">
          {!invoice.uploadedFile.url ? (
            <div className="max-w-sm bg-white border border-[#E5E7EB] rounded-[4px] p-5 text-center space-y-1.5">
              <div className="text-[12px] font-semibold text-[#111827]">
                File preview expired on reload
              </div>
              <p className="text-[11px] text-[#6B7280] leading-snug">
                Browser <span className="num">blob:</span> URLs clear on refresh. Re-upload{' '}
                <span className="num text-[#111827]">{invoice.uploadedFile.name}</span> from Day-1 Setup to preview it again.
              </p>
            </div>
          ) : isImage ? (
            <img
              src={invoice.uploadedFile.url}
              alt={invoice.uploadedFile.name}
              className="max-w-full max-h-full border border-[#D1D5DB] bg-white shadow-sm rounded-[2px]"
            />
          ) : (
            <iframe
              src={invoice.uploadedFile.url}
              title={invoice.uploadedFile.name}
              className="w-full h-full min-h-[540px] border border-[#D1D5DB] bg-white rounded-[2px]"
            />
          )}
        </div>
        <div className="px-4 py-1 bg-white border-t border-[#E5E7EB] text-[10px] text-[#6B7280]">
          Previewing your real uploaded file client-side. No live OCR backend attached.
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 min-w-0 bg-[#F1F2F4] border-r border-[#E5E7EB] flex flex-col overflow-hidden">
      {/* Slim doc toolbar */}
      <div className="px-4 py-1.5 bg-white border-b border-[#E5E7EB] flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="num font-medium text-[#111827] truncate">
            {invoice.invoiceNumber}.pdf
          </span>
          <span className="text-[#D1D5DB]">|</span>
          <span className="text-[#6B7280] truncate">{invoice.scanRefNote}</span>
        </div>
        {invoice.scenario === 'low_confidence_tax_error' && (
          <button
            type="button"
            onClick={() => setInspectZoom((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] font-medium text-[10px] cursor-pointer shrink-0"
          >
            <Eye className="w-3 h-3" />
            <span>{inspectZoom ? 'Hide crease view' : 'Inspect scan crease'}</span>
          </button>
        )}
      </div>

      {/* Rendered ledger sheet */}
      <div className="flex-1 overflow-y-auto p-4 xl:p-6 flex justify-center">
        <div className="invoice-sheet w-full max-w-[590px] border border-[#D1D5DB] rounded-[2px] p-5 xl:p-7 text-[#111827] self-start relative">
          {invoice.status === 'approved' && (
            <div className="num absolute top-5 right-32 border border-[#15803D] bg-[#F0FDF4] text-[#15803D] text-[10px] font-semibold uppercase tracking-widest px-2 py-0.5 rounded-[2px] -rotate-3 pointer-events-none">
              Wire Queued
            </div>
          )}
          {invoice.status === 'held' && (
            <div className="num absolute top-5 right-32 border border-[#B45309] bg-[#FFFBEB] text-[#B45309] text-[10px] font-semibold uppercase tracking-widest px-2 py-0.5 rounded-[2px] -rotate-3 pointer-events-none">
              Held
            </div>
          )}
          {invoice.status === 'rejected' && (
            <div className="num absolute top-5 right-32 border border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C] text-[10px] font-semibold uppercase tracking-widest px-2 py-0.5 rounded-[2px] -rotate-3 pointer-events-none">
              Rejected
            </div>
          )}

          {/* Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
            <div
              onMouseEnter={() => onSelectField('vendor')}
              onMouseLeave={() => onSelectField(null)}
              onClick={() => onSelectField('vendor')}
              className={`p-1 -m-1 cursor-pointer ${boxCls('vendor')}`}
            >
              <Tag field="vendor" />
              <div className="text-[15px] font-semibold tracking-tight text-[#111827]">
                {invoice.vendorName}
              </div>
              <div className="text-[11px] text-[#6B7280] mt-0.5 max-w-[260px] leading-snug">
                {invoice.vendorAddress}
              </div>
              <div className="num text-[10px] text-[#6B7280] mt-0.5">
                {invoice.vendorTaxId} · {invoice.vendorEmail}
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-[11px] font-semibold uppercase tracking-widest text-[#6B7280]">
                Vendor Invoice
              </div>
              <div
                onMouseEnter={() => onSelectField('invoiceNumber')}
                onMouseLeave={() => onSelectField(null)}
                onClick={() => onSelectField('invoiceNumber')}
                className={`mt-1 inline-block px-1.5 py-0.5 cursor-pointer ${boxCls('invoiceNumber')}`}
              >
                <Tag field="invoiceNumber" />
                <span className="num text-[13px] font-semibold text-[#111827]">
                  {invoice.invoiceNumber}
                </span>
              </div>
              <div className="num text-[10px] text-[#6B7280] mt-0.5 px-1.5">
                Issued {invoice.invoiceDate}
              </div>
            </div>
          </div>

          {/* Bill-to & Meta */}
          <div className="grid grid-cols-2 gap-4 py-3.5 border-b border-[#E5E7EB] text-[11px]">
            <div>
              <div className="text-[9px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Bill To
              </div>
              <div className="text-[#111827] font-medium mt-0.5">{invoice.billTo}</div>
              <div className="num text-[10px] text-[#6B7280] mt-0.5">
                Bank: {invoice.vendorBankRef}
              </div>
            </div>

            <div className="text-right space-y-1">
              <div
                onMouseEnter={() => onSelectField('poNumber')}
                onMouseLeave={() => onSelectField(null)}
                onClick={() => onSelectField('poNumber')}
                className={`inline-flex items-center gap-2 px-1.5 py-0.5 cursor-pointer ${boxCls(
                  'poNumber',
                  isMissingPo ? 'warn' : 'default',
                )}`}
              >
                <Tag field="poNumber" tone={isMissingPo ? 'warn' : 'default'} />
                <span className="text-[#6B7280] text-[10px]">PO</span>
                <span
                  className={`num font-semibold ${isMissingPo ? 'text-[#B45309] italic' : 'text-[#111827]'}`}
                >
                  {invoice.poNumber ?? 'NONE'}
                </span>
              </div>
              {invoice.fields.dueDate && (
                <div>
                  <div
                    onMouseEnter={() => onSelectField('dueDate')}
                    onMouseLeave={() => onSelectField(null)}
                    onClick={() => onSelectField('dueDate')}
                    className={`inline-flex items-center gap-2 px-1.5 py-0.5 cursor-pointer ${boxCls('dueDate')}`}
                  >
                    <Tag field="dueDate" />
                    <span className="text-[#6B7280] text-[10px]">Due</span>
                    <span className="num text-[#111827]">{invoice.dueDate}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Line items */}
          <div className="py-3.5">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#111827] text-[9px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  <th className="py-1.5 pr-2">Item / Description</th>
                  <th className="py-1.5 px-2 text-right w-20">Qty</th>
                  <th className="py-1.5 px-2 text-right w-20">Rate</th>
                  <th className="py-1.5 pl-2 text-right w-24">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-[11px]">
                {invoice.lineItems.map((li) => {
                  const rowHighlight =
                    li.duplicateRef || li.unindexed ? 'bg-[#FEF2F2]/50' : ''
                  const smudgedCell = li.smudged && isQtySmudged
                  return (
                    <tr key={li.id} className={rowHighlight}>
                      <td className="py-2.5 pr-2">
                        <div className="flex items-baseline gap-1.5">
                          <span className="num text-[9px] text-[#6B7280]">{li.code}</span>
                          <span className="text-[#111827] font-medium">{li.description}</span>
                        </div>
                        {li.duplicateRef && (
                          <div className="num text-[10px] text-[#B91C1C] mt-0.5">
                            DUP_HASH: {li.duplicateRef}
                          </div>
                        )}
                        {li.poVarianceNote && (
                          <div className="num text-[10px] text-[#B45309] mt-0.5">
                            {li.poVarianceNote}
                          </div>
                        )}
                        {li.unindexed && (
                          <div className="num text-[10px] text-[#B45309] mt-0.5">
                            UNINDEXED: No matching line on PO-4910
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 px-2 text-right align-top">
                        {li.smudged ? (
                          <div
                            onMouseEnter={() => onSelectField('line3Qty')}
                            onMouseLeave={() => onSelectField(null)}
                            onClick={() => onSelectField('line3Qty')}
                            className={`inline-block px-1 py-0.5 cursor-pointer ${boxCls(
                              'line3Qty',
                              smudgedCell ? 'warn' : 'default',
                            )}`}
                          >
                            <Tag field="line3Qty" tone={smudgedCell ? 'warn' : 'default'} />
                            {smudgedCell ? (
                              <span
                                className={
                                  inspectZoom
                                    ? 'num text-[11px] font-semibold text-[#B45309]'
                                    : 'ocr-smudge num text-[11px]'
                                }
                              >
                                {inspectZoom ? '?? boxes' : '██ boxes'}
                              </span>
                            ) : (
                              <span className="num text-[#111827] font-semibold">
                                {li.qty}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="num text-[#374151]">{li.qtyDisplay}</span>
                        )}
                      </td>

                      <td className="py-2.5 px-2 text-right align-top num text-[#374151]">
                        {formatMoney(li.unitPrice)}
                      </td>

                      <td className="py-2.5 pl-2 text-right align-top num font-medium text-[#111827]">
                        {formatMoney(li.amount)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Totals block */}
          <div className="pt-2 border-t border-[#E5E7EB] flex justify-end">
            <div className="w-72 space-y-1 text-[11px]">
              <div
                onMouseEnter={() => onSelectField('subtotal')}
                onMouseLeave={() => onSelectField(null)}
                onClick={() => onSelectField('subtotal')}
                className={`flex items-center justify-between px-2 py-1 cursor-pointer ${boxCls('subtotal')}`}
              >
                <Tag field="subtotal" />
                <span className="text-[#6B7280]">Subtotal</span>
                <span className="num text-[#111827]">{formatMoney(invoice.subtotal)}</span>
              </div>

              {invoice.stateTaxLabel && invoice.stateTaxAmount !== undefined && (
                <div
                  onMouseEnter={() => onSelectField('stateTax')}
                  onMouseLeave={() => onSelectField(null)}
                  onClick={() => onSelectField('stateTax')}
                  className={`flex items-center justify-between px-2 py-1 cursor-pointer ${boxCls('stateTax')}`}
                >
                  <Tag field="stateTax" />
                  <span className="text-[#6B7280]">{invoice.stateTaxLabel}</span>
                  <span className="num text-[#111827]">{formatMoney(invoice.stateTaxAmount)}</span>
                </div>
              )}

              {invoice.localTaxLabel && invoice.localTaxAmount !== undefined && (
                <div
                  onMouseEnter={() => onSelectField('localTax')}
                  onMouseLeave={() => onSelectField(null)}
                  onClick={() => onSelectField('localTax')}
                  className={`flex items-center justify-between px-2 py-1 cursor-pointer ${boxCls(
                    'localTax',
                    isLocalTaxError ? 'fail' : 'default',
                  )}`}
                >
                  <Tag field="localTax" tone={isLocalTaxError ? 'fail' : 'default'} />
                  <span className={isLocalTaxError ? 'text-[#B91C1C] font-medium' : 'text-[#6B7280]'}>
                    {isLocalTaxError
                      ? 'Local Tax (9% — $180 billed)'
                      : 'Local Tax (9.0%)'}
                  </span>
                  <span
                    className={`num font-medium ${isLocalTaxError ? 'text-[#B91C1C]' : 'text-[#111827]'}`}
                  >
                    {formatMoney(invoice.localTaxAmount)}
                  </span>
                </div>
              )}

              {invoice.singleTaxLabel && invoice.singleTaxAmount !== undefined && (
                <div
                  onMouseEnter={() => onSelectField('localTax')}
                  onMouseLeave={() => onSelectField(null)}
                  onClick={() => onSelectField('localTax')}
                  className={`flex items-center justify-between px-2 py-1 cursor-pointer ${boxCls('localTax')}`}
                >
                  <Tag field="localTax" />
                  <span className="text-[#6B7280]">{invoice.singleTaxLabel}</span>
                  <span className="num text-[#111827]">{formatMoney(invoice.singleTaxAmount)}</span>
                </div>
              )}

              <div
                onMouseEnter={() => onSelectField('total')}
                onMouseLeave={() => onSelectField(null)}
                onClick={() => onSelectField('total')}
                className={`flex items-center justify-between px-2 py-2 border-t border-[#111827] cursor-pointer ${boxCls(
                  'total',
                  isConflict || isLocalTaxError ? 'fail' : 'default',
                )}`}
              >
                <Tag
                  field="total"
                  tone={isConflict || isLocalTaxError ? 'fail' : 'default'}
                />
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#111827]">
                  Total Due
                </span>
                <span
                  className={`num text-[14px] font-bold ${
                    isConflict || isLocalTaxError ? 'text-[#B91C1C]' : 'text-[#111827]'
                  }`}
                >
                  {formatMoney(invoice.statedTotal)}
                </span>
              </div>

              {isLocalTaxError && (
                <div className="num text-[10px] text-[#B91C1C] text-right pt-0.5 pr-1">
                  Expected at 9%+9% tax: {formatMoney(invoice.expectedTotal)} (+$72.00 delta)
                </div>
              )}
            </div>
          </div>

          <div className="mt-7 pt-3 border-t border-dashed border-[#E5E7EB] flex items-center justify-between num text-[10px] text-[#6B7280]">
            <span>{invoice.vendorBankRef}</span>
            <span>Page 1/1 · Proof &gt; vibes</span>
          </div>
        </div>
      </div>

      {/* Bottom coordinate status bar */}
      <div className="px-4 py-1 bg-white border-t border-[#E5E7EB] flex items-center justify-between text-[10px] text-[#6B7280]">
        <span>Hover or click any field to inspect its bounding box region.</span>
        {activeField && invoice.fields[activeField] && (
          <span className="num text-[#111827] font-medium">
            {invoice.fields[activeField]!.regionTag} · {invoice.fields[activeField]!.coords}
          </span>
        )}
      </div>
    </div>
  )
}
