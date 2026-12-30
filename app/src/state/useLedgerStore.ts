import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  INITIAL_AUDIT_LOG,
  INITIAL_INVOICES,
  INITIAL_VENDOR_RULES,
  formatMoney,
} from '../data/seedData'
import {
  AuditEntry,
  FieldKey,
  InvoiceRecord,
  LedgerState,
  ReasonCode,
  VendorRule,
} from '../types/ledger'

const STORAGE_KEY = 'ledgercheck_ops_state_v2'
const ACTOR = 'maya.patel@harborview.io'

function createInitialState(): LedgerState {
  return {
    onboardingComplete: false,
    payoutThreshold: 1000,
    activeView: 'onboarding',
    selectedInvoiceId: 'BRL-2026-3104',
    reviewerBarDismissed: false,
    invoices: structuredClone(INITIAL_INVOICES),
    auditLog: structuredClone(INITIAL_AUDIT_LOG),
    vendorRules: structuredClone(INITIAL_VENDOR_RULES),
    slowSimActive: false,
  }
}

function loadState(): LedgerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialState()
    const parsed = JSON.parse(raw) as Partial<LedgerState>
    if (!parsed.invoices || !Array.isArray(parsed.invoices) || parsed.invoices.length === 0) {
      return createInitialState()
    }
    return {
      ...createInitialState(),
      ...parsed,
      slowSimActive: false,
    }
  } catch {
    return createInitialState()
  }
}

function evtId(): string {
  return `evt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`
}

export interface Notice {
  id: string
  title: string
  detail: string
  tone: 'verified' | 'warn' | 'blocked'
}

export function useLedgerStore() {
  const [state, setState] = useState<LedgerState>(() => loadState())
  const [notice, setNotice] = useState<Notice | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, slowSimActive: false }))
    } catch {
      // ignore storage quota errors
    }
  }, [state])

  const emitNotice = useCallback((n: Omit<Notice, 'id'>) => {
    const id = String(Date.now())
    setNotice({ ...n, id })
    window.setTimeout(() => {
      setNotice((curr) => (curr?.id === id ? null : curr))
    }, 4500)
  }, [])

  const clearNotice = useCallback(() => setNotice(null), [])

  const setActiveView = useCallback((view: LedgerState['activeView']) => {
    setState((prev) => ({
      ...prev,
      activeView: view,
      slowSimActive: view === 'workspace' ? prev.slowSimActive : false,
    }))
  }, [])

  const selectInvoice = useCallback((invoiceId: string) => {
    setState((prev) => ({
      ...prev,
      selectedInvoiceId: invoiceId,
      activeView: 'workspace',
      slowSimActive: false,
    }))
  }, [])

  const setSlowSimActive = useCallback((active: boolean) => {
    setState((prev) => ({
      ...prev,
      activeView: active ? 'workspace' : prev.activeView,
      slowSimActive: active,
    }))
  }, [])

  const setPayoutThreshold = useCallback(
    (amount: number) => {
      const clean = Math.max(100, Math.round(amount))
      setState((prev) => {
        if (prev.payoutThreshold === clean) return prev
        const entry: AuditEntry = {
          id: evtId(),
          timestamp: new Date().toISOString(),
          actor: ACTOR,
          invoiceId: 'workspace-policy',
          invoiceNumber: 'POLICY',
          vendorName: 'All Vendors',
          action: 'POLICY_UPDATED',
          fieldChanged: 'payout_threshold_usd',
          oldValue: formatMoney(prev.payoutThreshold),
          newValue: formatMoney(clean),
          reasonCode: 'policy_config',
          policyRule: 'GATE_PAYOUT_THRESHOLD',
          telemetryPayload: {
            event_name: 'payout_threshold_updated',
            old_threshold_usd: prev.payoutThreshold,
            new_threshold_usd: clean,
            actor: ACTOR,
          },
        }
        return {
          ...prev,
          payoutThreshold: clean,
          auditLog: [entry, ...prev.auditLog],
        }
      })
      emitNotice({
        title: `Payout gate updated to ${formatMoney(clean)}`,
        detail: 'Invoices above this cap enforce manual sign-off.',
        tone: 'warn',
      })
    },
    [emitNotice],
  )

  const completeOnboarding = useCallback(
    (invoiceId: string, threshold: number) => {
      const clean = Math.max(100, Math.round(threshold))
      const now = new Date().toISOString()
      setState((prev) => {
        const logs = [...prev.auditLog]
        if (prev.payoutThreshold !== clean) {
          logs.unshift({
            id: evtId(),
            timestamp: now,
            actor: ACTOR,
            invoiceId: 'workspace-policy',
            invoiceNumber: 'POLICY',
            vendorName: 'All Vendors',
            action: 'POLICY_UPDATED',
            fieldChanged: 'payout_threshold_usd',
            oldValue: formatMoney(prev.payoutThreshold),
            newValue: formatMoney(clean),
            reasonCode: 'day1_setup',
            policyRule: 'GATE_PAYOUT_THRESHOLD',
            telemetryPayload: {
              event_name: 'onboarding_threshold_set',
              new_threshold_usd: clean,
              sample_invoice_id: invoiceId,
            },
          })
        }
        return {
          ...prev,
          onboardingComplete: true,
          payoutThreshold: clean,
          selectedInvoiceId: invoiceId,
          activeView: 'workspace',
          auditLog: logs,
          slowSimActive: false,
        }
      })
      emitNotice({
        title: `Loaded ${invoiceId}`,
        detail: 'Use J/K to triage queue, click any field to inspect its region.',
        tone: 'verified',
      })
    },
    [emitNotice],
  )

  const dismissReviewerBar = useCallback(() => {
    setState((prev) => ({ ...prev, reviewerBarDismissed: true }))
  }, [])

  const restoreReviewerBar = useCallback(() => {
    setState((prev) => ({ ...prev, reviewerBarDismissed: false }))
  }, [])

  const logCitationInspect = useCallback((invoice: InvoiceRecord, fieldKey: FieldKey) => {
    const f = invoice.fields[fieldKey]
    if (!f) return
    setState((prev) => {
      // Avoid spamming duplicate consecutive citation clicks on the same field
      const latest = prev.auditLog[0]
      if (
        latest &&
        latest.telemetryPayload.event_name === 'citation_bbox_clicked' &&
        latest.invoiceId === invoice.id &&
        latest.fieldChanged === fieldKey
      ) {
        return prev
      }
      return {
        ...prev,
        auditLog: [
          {
            id: evtId(),
            timestamp: new Date().toISOString(),
            actor: ACTOR,
            invoiceId: invoice.id,
            invoiceNumber: invoice.invoiceNumber,
            vendorName: invoice.vendorName,
            action: 'EDITED',
            fieldChanged: fieldKey,
            oldValue: 'uninspected',
            newValue: f.regionTag,
            reasonCode: 'citation_check',
            policyRule: 'GROUNDED_SOURCE_PROOF',
            telemetryPayload: {
              event_name: 'citation_bbox_clicked',
              invoice_id: invoice.id,
              field_key: fieldKey,
              region_tag: f.regionTag,
              bbox_coords: f.coords,
            },
          },
          ...prev.auditLog,
        ],
      }
    })
  }, [])

  const logTimeoutFallback = useCallback(
    (invoice: InvoiceRecord, resolution: 'manual_entry' | 'skip_next', elapsedMs: number) => {
      const now = new Date().toISOString()
      setState((prev) => ({
        ...prev,
        auditLog: [
          {
            id: evtId(),
            timestamp: now,
            actor: ACTOR,
            invoiceId: invoice.id,
            invoiceNumber: invoice.invoiceNumber,
            vendorName: invoice.vendorName,
            action: 'EDITED',
            fieldChanged: 'extraction_timeout',
            oldValue: 'deep_ocr_pending',
            newValue: resolution,
            reasonCode: 'timeout_gt_8s',
            policyRule: 'NON_BLOCKING_TIMEOUT_FALLBACK',
            note: `OCR exceeded 8.0s (${(elapsedMs / 1000).toFixed(1)}s); user chose ${resolution}.`,
            telemetryPayload: {
              event_name: 'extraction_timeout_8s',
              invoice_id: invoice.id,
              elapsed_ms: elapsedMs,
              fallback_choice: resolution,
              page_count: 1,
            },
          },
          ...prev.auditLog,
        ],
      }))
    },
    [],
  )

  const updateField = useCallback(
    (
      invoiceId: string,
      fieldKey: FieldKey,
      newValue: string,
      reason: ReasonCode,
      note?: string,
    ) => {
      const now = new Date().toISOString()
      let queuedRule: string | null = null

      setState((prev) => {
        const target = prev.invoices.find((i) => i.id === invoiceId)
        if (!target || !target.fields[fieldKey]) return prev
        const prevField = target.fields[fieldKey]!
        const trimmed = newValue.trim()

        const invoices = prev.invoices.map((inv): InvoiceRecord => {
          if (inv.id !== invoiceId) return inv
          const nextFields = {
            ...inv.fields,
            [fieldKey]: {
              ...prevField,
              value: trimmed,
              uncertain: false,
              abstained: false,
              edited: true,
            },
          }
          let nextItems = inv.lineItems
          let nextChecks = [...inv.checks]
          let nextPo = inv.poNumber
          let nextStatus = inv.status
          let nextHeadline = inv.statusHeadline
          let nextMicrocopy = inv.statusMicrocopy
          let nextLocalTax = inv.localTaxAmount
          let nextTotal = inv.statedTotal
          let nextTaxResolved = inv.taxErrorResolved

          if (fieldKey === 'line3Qty' && inv.scenario === 'low_confidence_tax_error') {
            const parsedQty = Number(trimmed.replace(/[^0-9.]/g, ''))
            if (!Number.isNaN(parsedQty) && parsedQty > 0) {
              const expectedLineAmt = Number((parsedQty * 18).toFixed(2))
              const lineOk = Math.abs(expectedLineAmt - 180) < 0.01
              nextItems = inv.lineItems.map((li) =>
                li.id === 'apx-3'
                  ? {
                      ...li,
                      qty: parsedQty,
                      qtyDisplay: `${parsedQty} (verified)`,
                      smudged: false,
                    }
                  : li,
              )
              nextChecks = nextChecks.map((c) =>
                c.id === 'line_math'
                  ? {
                      ...c,
                      label: lineOk ? 'Line Math Verified' : 'Line Math Variance',
                      detail: lineOk
                        ? `${parsedQty} boxes × $18.00 = $180.00 (matches subtotal $1,200.00)`
                        : `${parsedQty} × $18.00 = ${formatMoney(expectedLineAmt)} vs billed $180.00`,
                      status: lineOk ? 'pass' : 'fail',
                    }
                  : c,
              )
              if (inv.taxErrorResolved) {
                nextStatus = 'pending_review'
                nextHeadline = 'Resolved — Ready for Sign-Off'
                nextMicrocopy = 'Line 3 quantity and tax discrepancy both resolved.'
              } else {
                nextMicrocopy =
                  'Line 3 quantity verified. Still blocked: resolve the +$72.00 Local Tax overcharge before approving.'
              }
            }
          }

          if (fieldKey === 'localTax' && inv.scenario === 'low_confidence_tax_error') {
            const parsedTax = Number(trimmed.replace(/[^0-9.]/g, ''))
            if (!Number.isNaN(parsedTax)) {
              nextLocalTax = parsedTax
              nextTotal = Number((inv.subtotal + (inv.stateTaxAmount ?? 0) + parsedTax).toFixed(2))
              nextTaxResolved = true
              nextFields.total = inv.fields.total
                ? { ...inv.fields.total, value: nextTotal.toFixed(2), edited: true }
                : undefined
              const taxOk = Math.abs(parsedTax - 108) < 0.01
              nextChecks = nextChecks.map((c) => {
                if (c.id === 'tax_rate') {
                  return {
                    ...c,
                    label: taxOk ? 'Tax Verified (9% + 9%)' : 'Local Tax Overridden',
                    detail: taxOk
                      ? 'Adjusted to $108.00 (9.0%) — total now $1,416.00'
                      : `Overridden to ${formatMoney(parsedTax)} (${reason})`,
                    status: taxOk ? 'pass' : 'warn',
                  }
                }
                if (c.id === 'po_match') {
                  const poOk = Math.abs(nextTotal - 1416) < 0.01
                  return {
                    ...c,
                    label: poOk ? 'PO Match' : 'PO Variance (Overridden)',
                    detail: poOk
                      ? 'PO-4821 authorized $1,416.00 (delta $0.00)'
                      : `Adjusted total ${formatMoney(nextTotal)} vs PO $1,416.00`,
                    status: poOk ? 'pass' : 'warn',
                  }
                }
                return c
              })
              const qtyDone = !nextFields.line3Qty?.uncertain
              if (qtyDone) {
                nextStatus = 'pending_review'
                nextHeadline = taxOk
                  ? 'Adjusted — Sign-Off Gate Active'
                  : 'Overridden — Sign-Off Required'
                nextMicrocopy = taxOk
                  ? `Expected total adjusted to ${formatMoney(nextTotal)}. Payout exceeds your ${formatMoney(prev.payoutThreshold)} gate.`
                  : `Local tax overridden to ${formatMoney(parsedTax)} (${reason}).`
              }
            }
          }

          if (fieldKey === 'poNumber' && inv.scenario === 'missing_po') {
            nextPo = trimmed.split(' ')[0]
            nextFields.poNumber = {
              ...prevField,
              value: nextPo,
              uncertain: false,
              edited: true,
            }
            nextStatus = 'pending_review'
            nextHeadline = 'PO Linked — Ready to Approve'
            nextMicrocopy = `Linked ${nextPo}. All 4 checks complete.`
            nextChecks = nextChecks.map((c) =>
              c.id === 'po_match'
                ? {
                    ...c,
                    label: 'PO Match',
                    detail: `${nextPo} linked manually by ${ACTOR}`,
                    status: 'pass',
                  }
                : c,
            )
          }

          return {
            ...inv,
            poNumber: nextPo,
            lineItems: nextItems,
            fields: nextFields,
            checks: nextChecks,
            localTaxAmount: nextLocalTax,
            statedTotal: nextTotal,
            taxErrorResolved: nextTaxResolved,
            taxErrorResolution: fieldKey === 'localTax' ? reason : inv.taxErrorResolution,
            status: nextStatus,
            statusHeadline: nextHeadline,
            statusMicrocopy: nextMicrocopy,
          }
        })

        const newLogs: AuditEntry[] = [
          {
            id: evtId(),
            timestamp: now,
            actor: ACTOR,
            invoiceId: target.id,
            invoiceNumber: target.invoiceNumber,
            vendorName: target.vendorName,
            action: fieldKey === 'poNumber' ? 'PO_LINKED' : 'EDITED',
            fieldChanged: target.fields[fieldKey]!.label,
            oldValue: prevField.value || prevField.aiOriginalValue,
            newValue: trimmed,
            reasonCode: reason,
            policyRule:
              fieldKey === 'line3Qty'
                ? 'HUMAN_VERIFY_OCR_ABSTAIN'
                : fieldKey === 'localTax'
                  ? 'RESOLVE_TAX_VARIANCE'
                  : fieldKey === 'poNumber'
                    ? 'LINK_MISSING_PO'
                    : 'FIELD_OVERRIDE',
            note,
            telemetryPayload: {
              event_name:
                fieldKey === 'line3Qty' && target.scenario === 'low_confidence_tax_error'
                  ? 'ocr_abstain_resolved'
                  : 'invoice_field_overridden',
              invoice_id: target.id,
              field_key: fieldKey,
              ai_value: prevField.aiOriginalValue,
              human_value: trimmed,
              reason_code: reason,
              vendor_id: target.vendorName,
              vendor_rule_queued: reason === 'Updated rate card' || reason === 'OCR misread',
            },
          },
          ...prev.auditLog,
        ]

        const nextRules: VendorRule[] = [...prev.vendorRules]
        if (reason === 'Updated rate card' || reason === 'OCR misread') {
          const ruleText =
            reason === 'OCR misread'
              ? `Require manual qty verify on ${target.vendorName.split(' ')[0]} scanned bills`
              : `Flag ${target.vendorName.split(' ')[0]} rate variances > 2% for dual review`
          if (!nextRules.some((r) => r.ruleText === ruleText)) {
            queuedRule = ruleText
            nextRules.unshift({
              id: `rule-${Date.now().toString(36)}`,
              vendorName: target.vendorName,
              ruleText,
              sourceInvoice: target.invoiceNumber,
              createdAt: now,
              status: 'queued',
            })
            newLogs.unshift({
              id: evtId(),
              timestamp: now,
              actor: 'calibration-engine',
              invoiceId: target.id,
              invoiceNumber: target.invoiceNumber,
              vendorName: target.vendorName,
              action: 'RULE_QUEUED',
              fieldChanged: 'vendor_rule_candidate',
              oldValue: 'none',
              newValue: ruleText,
              reasonCode: reason,
              policyRule: 'FEEDBACK_LOOP_QUEUE',
              telemetryPayload: {
                event_name: 'vendor_rule_queued',
                vendor: target.vendorName,
                source_invoice: target.invoiceNumber,
                reason_code: reason,
                rule_text: ruleText,
              },
            })
          }
        }

        return {
          ...prev,
          invoices,
          auditLog: newLogs,
          vendorRules: nextRules,
        }
      })

      emitNotice({
        title: `Logged change on ${invoiceId}`,
        detail: queuedRule ? `Queued rule: "${queuedRule}"` : `Reason: ${reason}`,
        tone: 'verified',
      })
    },
    [emitNotice],
  )

  const resolveInvoice = useCallback(
    (
      invoiceId: string,
      action: 'approve' | 'override_approve' | 'hold' | 'reject',
      reason?: ReasonCode | string,
      note?: string,
    ) => {
      const now = new Date().toISOString()
      let title = ''
      let detail = ''
      let tone: Notice['tone'] = 'verified'

      setState((prev) => {
        const target = prev.invoices.find((i) => i.id === invoiceId)
        if (!target) return prev

        const isApprove = action === 'approve' || action === 'override_approve'
        const isOverride = action === 'override_approve'
        const newStatus = isApprove ? 'approved' : action === 'hold' ? 'held' : 'rejected'

        const invoices = prev.invoices.map((inv): InvoiceRecord => {
          if (inv.id !== invoiceId) return inv
          return {
            ...inv,
            status: newStatus,
            statusHeadline:
              newStatus === 'approved'
                ? isOverride
                  ? 'Approved with Override'
                  : 'Approved & Wire Queued'
                : newStatus === 'held'
                  ? 'Held & Flagged'
                  : 'Rejected',
            statusMicrocopy:
              newStatus === 'approved'
                ? `${formatMoney(inv.statedTotal)} queued for ACH wire to ${inv.vendorBankRef}.`
                : newStatus === 'held'
                  ? `Blocked from wire batch. ${note ? `Note: ${note}` : 'Vendor notified.'}`
                  : `Invoice declined. ${note ? `Reason: ${note}` : ''}`,
            paymentQueuedAt: isApprove ? now : undefined,
            lastActor: ACTOR,
            lastReason: reason as ReasonCode | undefined,
            lastNote: note,
            approvedAmount: isApprove ? inv.statedTotal : undefined,
          }
        })

        const isFirstOnboardingApproval =
          isApprove &&
          prev.onboardingComplete &&
          !prev.auditLog.some(
            (a) => a.telemetryPayload.event_name === 'onboarding_first_invoice_approved',
          )

        const eventName =
          target.scenario === 'multi_source_conflict'
            ? 'source_conflict_resolved'
            : target.statedTotal > prev.payoutThreshold && isApprove
              ? 'high_value_gate_signed'
              : isFirstOnboardingApproval
                ? 'onboarding_first_invoice_approved'
                : action === 'override_approve'
                  ? 'invoice_field_overridden'
                  : action === 'approve'
                    ? 'invoice_approved'
                    : action === 'hold'
                      ? 'invoice_held_flagged'
                      : 'invoice_rejected'

        const policyRule =
          action === 'override_approve'
            ? target.scenario === 'multi_source_conflict'
              ? 'FINANCE_HEAD_CONFLICT_OVERRIDE'
              : target.scenario === 'missing_po'
                ? 'NON_PO_SPEND_APPROVAL'
                : 'OVERRIDE_WITH_REASON'
            : target.statedTotal > prev.payoutThreshold && isApprove
              ? 'GATE_PAYOUT_THRESHOLD_SIGNOFF'
              : newStatus === 'held'
                ? 'HOLD_VENDOR_FLAG'
                : newStatus === 'rejected'
                  ? 'REJECT_DISPUTED_BILL'
                  : 'AUTO_ELIGIBLE_VERIFIED'

        const newLogs: AuditEntry[] = [
          {
            id: evtId(),
            timestamp: now,
            actor: ACTOR,
            invoiceId: target.id,
            invoiceNumber: target.invoiceNumber,
            vendorName: target.vendorName,
            action:
              action === 'override_approve'
                ? 'OVERRIDDEN'
                : newStatus === 'approved'
                  ? 'APPROVED'
                  : newStatus === 'held'
                    ? 'HELD'
                    : 'REJECTED',
            fieldChanged: 'invoice_status',
            oldValue: target.status,
            newValue: `${newStatus} (${formatMoney(target.statedTotal)})`,
            reasonCode: reason ?? (isApprove ? 'checks_verified' : 'manual_triage'),
            policyRule,
            note,
            telemetryPayload: {
              event_name: eventName,
              invoice_id: target.id,
              vendor: target.vendorName,
              amount_usd: target.statedTotal,
              reason_code: reason ?? null,
              policy_rule: policyRule,
              threshold_usd: prev.payoutThreshold,
              vendor_rule_queued: isOverride && target.scenario === 'multi_source_conflict',
            },
          },
          ...prev.auditLog,
        ]

        const nextRules = [...prev.vendorRules]
        if (isOverride && target.scenario === 'multi_source_conflict') {
          const ruleText = 'Always require Finance Head sign-off on Northstar rush fees'
          if (!nextRules.some((r) => r.ruleText === ruleText)) {
            nextRules.unshift({
              id: `rule-${Date.now().toString(36)}`,
              vendorName: target.vendorName,
              ruleText,
              sourceInvoice: target.invoiceNumber,
              createdAt: now,
              status: 'queued',
            })
            detail = `Rule queued: "${ruleText}"`
          }
        }

        title =
          newStatus === 'approved'
            ? `Wire queued: ${formatMoney(target.statedTotal)} (${target.invoiceNumber})`
            : newStatus === 'held'
              ? `Held & flagged ${target.invoiceNumber}`
              : `Rejected ${target.invoiceNumber}`
        if (!detail) detail = `Event ${eventName} appended to Audit Log.`
        tone = newStatus === 'approved' ? 'verified' : newStatus === 'held' ? 'warn' : 'blocked'

        return {
          ...prev,
          invoices,
          auditLog: newLogs,
          vendorRules: nextRules,
        }
      })

      emitNotice({ title, detail, tone })
    },
    [emitNotice],
  )

  const toggleRuleStatus = useCallback((ruleId: string) => {
    setState((prev) => ({
      ...prev,
      vendorRules: prev.vendorRules.map((r) =>
        r.id === ruleId ? { ...r, status: r.status === 'active' ? 'queued' : 'active' } : r,
      ),
    }))
  }, [])

  const resetDemo = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
    setState(createInitialState())
    emitNotice({
      title: 'Demo state reset',
      detail: 'Restored all 5 bills, policy cap ($1,000.00), and seed audit log.',
      tone: 'warn',
    })
  }, [emitNotice])

  const selectedInvoice = useMemo(
    () => state.invoices.find((i) => i.id === state.selectedInvoiceId) ?? state.invoices[0],
    [state.invoices, state.selectedInvoiceId],
  )

  const metrics = useMemo(() => {
    const total = state.invoices.length
    const cleared = state.invoices.filter((i) =>
      ['approved', 'held', 'rejected'].includes(i.status),
    ).length
    const queuedWireTotal = state.invoices
      .filter((i) => i.status === 'approved')
      .reduce((acc, i) => acc + i.statedTotal, 0)
    const humanOverrides = state.auditLog.filter(
      (a) =>
        a.action === 'OVERRIDDEN' ||
        (a.action === 'EDITED' &&
          a.actor === ACTOR &&
          a.telemetryPayload.event_name !== 'citation_bbox_clicked' &&
          a.telemetryPayload.event_name !== 'extraction_timeout_8s'),
    ).length
    const overrideRate =
      cleared > 0 ? Math.min(100, Math.round((humanOverrides / Math.max(1, cleared)) * 100)) : 0

    return {
      total,
      cleared,
      queuedWireTotal,
      catchRate: 100, // 2/2 seeded discrepancies caught deterministically
      humanOverrides,
      overrideRate,
      queuedRules: state.vendorRules.filter((r) => r.status === 'queued').length,
      activeRules: state.vendorRules.filter((r) => r.status === 'active').length,
    }
  }, [state.invoices, state.auditLog, state.vendorRules])

  return {
    state,
    selectedInvoice,
    metrics,
    notice,
    clearNotice,
    setActiveView,
    selectInvoice,
    setSlowSimActive,
    setPayoutThreshold,
    completeOnboarding,
    dismissReviewerBar,
    restoreReviewerBar,
    logCitationInspect,
    logTimeoutFallback,
    updateField,
    resolveInvoice,
    toggleRuleStatus,
    resetDemo,
  }
}
