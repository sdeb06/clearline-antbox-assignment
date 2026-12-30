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
  ReasonChip,
  VendorRule,
} from '../types/ledger'

const STORAGE_KEY = 'ledgercheck_demo_state_v1'
const DEFAULT_ACTOR = 'Maya Patel (Ops Mgr)'

function createInitialState(): LedgerState {
  return {
    onboardingComplete: false,
    payoutThreshold: 1000,
    activeView: 'onboarding',
    selectedInvoiceId: 'inv-clean-4821',
    reviewerBarDismissed: false,
    invoices: structuredClone(INITIAL_INVOICES),
    auditLog: structuredClone(INITIAL_AUDIT_LOG),
    vendorRules: structuredClone(INITIAL_VENDOR_RULES),
    sampleRunsCompleted: 0,
    slowFallbackActive: false,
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
      slowFallbackActive: false,
    }
  } catch {
    return createInitialState()
  }
}

function makeAuditId(): string {
  return `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
}

export interface ToastNotice {
  id: string
  title: string
  detail: string
  tone: 'verified' | 'review' | 'conflict'
}

export function useLedgerStore() {
  const [state, setState] = useState<LedgerState>(() => loadState())
  const [toast, setToast] = useState<ToastNotice | null>(null)

  useEffect(() => {
    try {
      const toPersist: LedgerState = { ...state, slowFallbackActive: false }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toPersist))
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [state])

  const pushToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    const id = String(Date.now())
    setToast({ ...notice, id })
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr))
    }, 4500)
  }, [])

  const clearToast = useCallback(() => setToast(null), [])

  const setActiveView = useCallback((view: LedgerState['activeView']) => {
    setState((prev) => ({
      ...prev,
      activeView: view,
      slowFallbackActive: view === 'workspace' ? prev.slowFallbackActive : false,
    }))
  }, [])

  const selectInvoice = useCallback((invoiceId: string) => {
    setState((prev) => ({
      ...prev,
      selectedInvoiceId: invoiceId,
      activeView: 'workspace',
      slowFallbackActive: false,
    }))
  }, [])

  const setPayoutThreshold = useCallback(
    (amount: number) => {
      const clean = Math.max(100, Math.round(amount))
      setState((prev) => {
        if (prev.payoutThreshold === clean) return prev
        const entry: AuditEntry = {
          id: makeAuditId(),
          timestamp: new Date().toISOString(),
          actor: DEFAULT_ACTOR,
          invoiceId: 'workspace-policy',
          invoiceNumber: 'POLICY',
          vendorName: 'All Vendors',
          action: 'POLICY_UPDATED',
          fieldChanged: 'Payout sign-off threshold',
          oldValue: formatMoney(prev.payoutThreshold),
          newValue: formatMoney(clean),
          reasonTag: 'Workspace guard rail',
          policyRule: 'RULE_HIGH_STAKES_THRESHOLD',
        }
        return {
          ...prev,
          payoutThreshold: clean,
          auditLog: [entry, ...prev.auditLog],
        }
      })
      pushToast({
        title: `Guard rail updated to ${formatMoney(clean)}`,
        detail: 'Invoices above this amount require explicit human sign-off.',
        tone: 'review',
      })
    },
    [pushToast],
  )

  const completeOnboarding = useCallback(
    (invoiceId: string, threshold: number) => {
      const clean = Math.max(100, Math.round(threshold))
      setState((prev) => {
        const thresholdChanged = prev.payoutThreshold !== clean
        const newAudit = [...prev.auditLog]
        if (thresholdChanged) {
          newAudit.unshift({
            id: makeAuditId(),
            timestamp: new Date().toISOString(),
            actor: DEFAULT_ACTOR,
            invoiceId: 'workspace-policy',
            invoiceNumber: 'POLICY',
            vendorName: 'All Vendors',
            action: 'POLICY_UPDATED',
            fieldChanged: 'Payout sign-off threshold',
            oldValue: formatMoney(prev.payoutThreshold),
            newValue: formatMoney(clean),
            reasonTag: 'Day-1 setup',
            policyRule: 'RULE_HIGH_STAKES_THRESHOLD',
          })
        }
        return {
          ...prev,
          onboardingComplete: true,
          payoutThreshold: clean,
          selectedInvoiceId: invoiceId,
          activeView: 'workspace',
          sampleRunsCompleted: prev.sampleRunsCompleted + 1,
          auditLog: newAudit,
          slowFallbackActive: false,
        }
      })
      pushToast({
        title: 'First invoice ready in < 30s',
        detail: 'Click any field on the right to inspect its source box on the scan.',
        tone: 'verified',
      })
    },
    [pushToast],
  )

  const dismissReviewerBar = useCallback(() => {
    setState((prev) => ({ ...prev, reviewerBarDismissed: true }))
  }, [])

  const restoreReviewerBar = useCallback(() => {
    setState((prev) => ({ ...prev, reviewerBarDismissed: false }))
  }, [])

  const setSlowFallback = useCallback((active: boolean) => {
    setState((prev) => ({ ...prev, slowFallbackActive: active }))
  }, [])

  const updateInvoiceField = useCallback(
    (invoiceId: string, fieldKey: FieldKey, newValue: string, reason: ReasonChip, note?: string) => {
      const now = new Date().toISOString()
      let ruleQueuedText: string | null = null

      setState((prev) => {
        const invoices = prev.invoices.map((inv): InvoiceRecord => {
          if (inv.id !== invoiceId) return inv
          const prevField = inv.fields[fieldKey]
          const trimmed = newValue.trim()
          const updatedFields = {
            ...inv.fields,
            [fieldKey]: {
              ...prevField,
              value: trimmed,
              uncertain: trimmed.length === 0,
              edited: trimmed !== prevField.aiOriginalValue,
            },
          }

          let updatedSubtotal = inv.subtotal
          let updatedTax = inv.taxAmount
          let updatedTotal = inv.total
          let updatedPo = inv.poNumber
          let updatedChecks = [...inv.checks]
          let updatedStatus = inv.status
          let updatedHeadline = inv.statusHeadline
          let updatedSummary = inv.statusSummary

          if (fieldKey === 'tax') {
            const parsedTax = Number(trimmed.replace(/[^0-9.-]/g, ''))
            if (!Number.isNaN(parsedTax) && trimmed.length > 0) {
              updatedTax = parsedTax
              updatedTotal = Number((updatedSubtotal + parsedTax).toFixed(2))
              updatedFields.total = {
                ...updatedFields.total,
                value: updatedTotal.toFixed(2),
                uncertain: false,
                edited: true,
              }
              const mathOk = Math.abs(updatedSubtotal + updatedTax - updatedTotal) < 0.01
              updatedChecks = updatedChecks.map((c) => {
                if (c.id === 'math') {
                  return {
                    ...c,
                    label: mathOk ? 'Math verified' : 'Math mismatch',
                    detail: `${formatMoney(updatedSubtotal)} + ${formatMoney(updatedTax)} = ${formatMoney(updatedTotal)}`,
                    status: mathOk ? 'pass' : 'fail',
                  }
                }
                if (c.id === 'po_match' && inv.scenario === 'low_confidence_scan') {
                  const poMatches = Math.abs(updatedTotal - 858.6) < 0.01
                  return {
                    ...c,
                    label: poMatches ? 'PO #4894 matched' : 'PO #4894 variance',
                    detail: poMatches
                      ? 'Authorized $858.60 · Variance $0.00'
                      : `Entered ${formatMoney(updatedTotal)} vs PO $858.60`,
                    status: poMatches ? 'pass' : 'warn',
                  }
                }
                return c
              })
              if (inv.status === 'needs_input') {
                updatedStatus = 'pending_review'
                updatedHeadline = 'Confirmed — Ready to approve'
                updatedSummary = `Tax line verified manually as ${formatMoney(parsedTax)}. Math recomputed to ${formatMoney(updatedTotal)}.`
              }
            }
          }

          if (fieldKey === 'total') {
            const parsedTotal = Number(trimmed.replace(/[^0-9.-]/g, ''))
            if (!Number.isNaN(parsedTotal) && trimmed.length > 0) {
              updatedTotal = parsedTotal
              const mathOk = Math.abs(updatedSubtotal + updatedTax - updatedTotal) < 0.02
              updatedChecks = updatedChecks.map((c) =>
                c.id === 'math'
                  ? {
                      ...c,
                      label: mathOk ? 'Math verified' : 'Math mismatch',
                      detail: `${formatMoney(updatedSubtotal)} + ${formatMoney(updatedTax)} vs ${formatMoney(updatedTotal)}`,
                      status: mathOk ? 'pass' : 'warn',
                    }
                  : c,
              )
            }
          }

          if (fieldKey === 'subtotal') {
            const parsedSub = Number(trimmed.replace(/[^0-9.-]/g, ''))
            if (!Number.isNaN(parsedSub) && trimmed.length > 0) {
              updatedSubtotal = parsedSub
            }
          }

          if (fieldKey === 'poNumber' && trimmed.length > 0) {
            updatedPo = trimmed.toUpperCase().startsWith('PO') ? trimmed : `PO #${trimmed}`
            updatedFields.poNumber = {
              ...updatedFields.poNumber,
              value: updatedPo,
              uncertain: false,
              edited: true,
            }
            updatedChecks = updatedChecks.map((c) =>
              c.id === 'po_match'
                ? {
                    ...c,
                    label: `${updatedPo} linked manually`,
                    detail: 'Linked by reviewer — verify line pricing',
                    status: 'pass',
                  }
                : c,
            )
            if (inv.scenario === 'missing_po') {
              updatedHeadline = 'PO linked — Ready to approve'
              updatedSummary = `Manually linked ${updatedPo}. Extraction & math verified.`
            }
          }

          return {
            ...inv,
            subtotal: updatedSubtotal,
            taxAmount: updatedTax,
            total: updatedTotal,
            poNumber: updatedPo,
            fields: updatedFields,
            checks: updatedChecks,
            status: updatedStatus,
            statusHeadline: updatedHeadline,
            statusSummary: updatedSummary,
            lastActor: DEFAULT_ACTOR,
            lastReason: reason,
            lastNote: note,
          }
        })

        const targetInv = prev.invoices.find((i) => i.id === invoiceId)
        if (!targetInv) return prev
        const oldVal = targetInv.fields[fieldKey].value || targetInv.fields[fieldKey].aiOriginalValue
        const newAudit: AuditEntry[] = [
          {
            id: makeAuditId(),
            timestamp: now,
            actor: DEFAULT_ACTOR,
            invoiceId: targetInv.id,
            invoiceNumber: targetInv.invoiceNumber,
            vendorName: targetInv.vendorName,
            action: fieldKey === 'poNumber' ? 'PO_LINKED' : 'EDITED',
            fieldChanged: targetInv.fields[fieldKey].label,
            oldValue: oldVal,
            newValue: newValue.trim(),
            reasonTag: reason,
            policyRule:
              fieldKey === 'tax' && targetInv.scenario === 'low_confidence_scan'
                ? 'RULE_HUMAN_CONFIRM_BLUR'
                : fieldKey === 'poNumber'
                  ? 'RULE_MISSING_PO_LINK'
                  : 'RULE_FIELD_OVERRIDE_LOG',
            note,
          },
          ...prev.auditLog,
        ]

        const newRules: VendorRule[] = [...prev.vendorRules]
        if (reason === 'Updated rate card' || reason === 'OCR misread') {
          const text =
            reason === 'Updated rate card'
              ? `Flag ${targetInv.vendorName.split(' ')[0]} variances > 2% for rate check`
              : `Double-check ${targetInv.fields[fieldKey].label.toLowerCase()} box on ${targetInv.vendorName.split(' ')[0]} PDFs`
          if (!newRules.some((r) => r.ruleText === text)) {
            newRules.unshift({
              id: `rule-${Date.now()}`,
              vendorName: targetInv.vendorName,
              ruleText: text,
              sourceInvoice: targetInv.invoiceNumber,
              createdAt: now,
              status: 'queued',
            })
            ruleQueuedText = text
            newAudit.unshift({
              id: makeAuditId(),
              timestamp: now,
              actor: 'Calibration Engine',
              invoiceId: targetInv.id,
              invoiceNumber: targetInv.invoiceNumber,
              vendorName: targetInv.vendorName,
              action: 'RULE_QUEUED',
              fieldChanged: 'Vendor rule suggestion',
              oldValue: 'None',
              newValue: text,
              reasonTag: reason,
              policyRule: 'RULE_FEEDBACK_QUEUE',
            })
          }
        }

        return {
          ...prev,
          invoices,
          auditLog: newAudit,
          vendorRules: newRules,
        }
      })

      pushToast({
        title: `Saved ${fieldKey} change · Logged to Audit Log`,
        detail: ruleQueuedText ? `Rule queued: "${ruleQueuedText}"` : `Tagged as "${reason}".`,
        tone: 'verified',
      })
    },
    [pushToast],
  )

  const resolveInvoice = useCallback(
    (
      invoiceId: string,
      action: 'approve' | 'override_approve' | 'hold' | 'reject',
      reason?: ReasonChip,
      note?: string,
    ) => {
      const now = new Date().toISOString()
      let toastTitle = ''
      let toastDetail = ''
      let toastTone: ToastNotice['tone'] = 'verified'

      setState((prev) => {
        const targetInv = prev.invoices.find((i) => i.id === invoiceId)
        if (!targetInv) return prev

        const isOverride = action === 'override_approve'
        const newStatus =
          action === 'approve' || action === 'override_approve'
            ? 'approved'
            : action === 'hold'
              ? 'held'
              : 'rejected'

        const statusHeadline =
          newStatus === 'approved'
            ? isOverride
              ? 'Approved with override note'
              : 'Approved & queued for payment'
            : newStatus === 'held'
              ? 'Held — Flagged for follow-up'
              : 'Rejected — Returned to vendor'

        const statusSummary =
          newStatus === 'approved'
            ? `Queued ${formatMoney(targetInv.total)} for next ACH batch. Signed off by ${DEFAULT_ACTOR}.`
            : newStatus === 'held'
              ? `Removed from payout batch. ${note ? `Note: "${note}"` : 'Waiting on vendor / requester response.'}`
              : `Invoice declined and blocked from payment. ${note ? `Reason: "${note}"` : ''}`

        const invoices = prev.invoices.map((inv): InvoiceRecord => {
          if (inv.id !== invoiceId) return inv
          return {
            ...inv,
            status: newStatus,
            statusHeadline,
            statusSummary,
            paymentQueuedAt: newStatus === 'approved' ? now : undefined,
            lastActor: DEFAULT_ACTOR,
            lastReason: reason,
            lastNote: note,
            approvedAmount: newStatus === 'approved' ? inv.total : undefined,
          }
        })

        const isHighStakes = targetInv.total > prev.payoutThreshold
        const policyRule =
          action === 'override_approve'
            ? targetInv.scenario === 'source_conflict'
              ? 'RULE_OVERRIDE_PO_CONFLICT'
              : targetInv.scenario === 'missing_po'
                ? 'RULE_NON_PO_APPROVAL'
                : 'RULE_HIGH_STAKES_OVERRIDE'
            : isHighStakes && newStatus === 'approved'
              ? 'RULE_HIGH_STAKES_SIGNOFF'
              : newStatus === 'held'
                ? 'RULE_HOLD_VENDOR_FLAG'
                : newStatus === 'rejected'
                  ? 'RULE_REJECT_INVOICE'
                  : 'RULE_STANDARD_APPROVE'

        const auditAction: AuditEntry['action'] =
          action === 'override_approve'
            ? 'OVERRIDDEN'
            : newStatus === 'approved'
              ? 'APPROVED'
              : newStatus === 'held'
                ? 'HELD'
                : 'REJECTED'

        const newAudit: AuditEntry[] = [
          {
            id: makeAuditId(),
            timestamp: now,
            actor: DEFAULT_ACTOR,
            invoiceId: targetInv.id,
            invoiceNumber: targetInv.invoiceNumber,
            vendorName: targetInv.vendorName,
            action: auditAction,
            fieldChanged: 'Invoice Status',
            oldValue: targetInv.status.replace('_', ' '),
            newValue: `${newStatus} (${formatMoney(targetInv.total)})`,
            reasonTag: reason ?? (newStatus === 'approved' ? 'Verified checks passed' : 'Manual review'),
            policyRule,
            note,
          },
          ...prev.auditLog,
        ]

        const newRules = [...prev.vendorRules]
        if (isOverride && targetInv.scenario === 'source_conflict') {
          const ruleText = 'Flag Apex Packaging variances > 2% for dual review'
          if (!newRules.some((r) => r.ruleText === ruleText)) {
            newRules.unshift({
              id: `rule-${Date.now()}`,
              vendorName: targetInv.vendorName,
              ruleText,
              sourceInvoice: targetInv.invoiceNumber,
              createdAt: now,
              status: 'queued',
            })
            newAudit.unshift({
              id: makeAuditId(),
              timestamp: now,
              actor: 'Calibration Engine',
              invoiceId: targetInv.id,
              invoiceNumber: targetInv.invoiceNumber,
              vendorName: targetInv.vendorName,
              action: 'RULE_QUEUED',
              fieldChanged: 'Vendor rule suggestion',
              oldValue: 'None',
              newValue: ruleText,
              reasonTag: reason ?? 'Variance override',
              policyRule: 'RULE_FEEDBACK_QUEUE',
            })
          }
          toastDetail = `Rule queued: "${ruleText}"`
        } else {
          toastDetail = `${targetInv.invoiceNumber} logged to immutable Audit Log.`
        }

        toastTitle =
          newStatus === 'approved'
            ? `Approved ${formatMoney(targetInv.total)} for ${targetInv.vendorName}`
            : newStatus === 'held'
              ? `Held ${targetInv.invoiceNumber} · Removed from payout batch`
              : `Rejected ${targetInv.invoiceNumber}`
        toastTone = newStatus === 'approved' ? 'verified' : newStatus === 'held' ? 'review' : 'conflict'

        return {
          ...prev,
          invoices,
          auditLog: newAudit,
          vendorRules: newRules,
        }
      })

      pushToast({ title: toastTitle, detail: toastDetail, tone: toastTone })
    },
    [pushToast],
  )

  const promoteVendorRule = useCallback(
    (ruleId: string) => {
      setState((prev) => ({
        ...prev,
        vendorRules: prev.vendorRules.map((r) =>
          r.id === ruleId ? { ...r, status: r.status === 'active' ? 'queued' : 'active' } : r,
        ),
      }))
    },
    [],
  )

  const resetDemoState = useCallback(() => {
    const fresh = createInitialState()
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
    setState(fresh)
    pushToast({
      title: 'Demo state reset',
      detail: 'All invoices, thresholds, vendor rules, and audit logs restored.',
      tone: 'review',
    })
  }, [pushToast])

  const selectedInvoice = useMemo(
    () => state.invoices.find((i) => i.id === state.selectedInvoiceId) ?? state.invoices[0],
    [state.invoices, state.selectedInvoiceId],
  )

  const metrics = useMemo(() => {
    const totalInvoices = state.invoices.length
    const reviewedInvoices = state.invoices.filter((i) =>
      ['approved', 'held', 'rejected'].includes(i.status),
    ).length
    const approvedCount = state.invoices.filter((i) => i.status === 'approved').length
    const cleanPassed = state.invoices.filter(
      (i) => i.checks.filter((c) => c.status === 'pass').length === 3,
    ).length
    const overrideCount = state.auditLog.filter(
      (a) => a.action === 'OVERRIDDEN' || (a.action === 'EDITED' && a.actor !== 'System Guardrail'),
    ).length
    const highStakesGated = state.invoices.filter((i) => i.total > state.payoutThreshold).length
    const totalQueuedAmount = state.invoices
      .filter((i) => i.status === 'approved')
      .reduce((acc, i) => acc + i.total, 0)

    const cleanRate = Math.round((cleanPassed / Math.max(1, totalInvoices)) * 100)
    const overrideRate =
      reviewedInvoices > 0
        ? Math.min(100, Math.round((overrideCount / Math.max(1, reviewedInvoices)) * 100))
        : 0

    return {
      totalInvoices,
      reviewedInvoices,
      approvedCount,
      cleanPassed,
      cleanRate,
      overrideCount,
      overrideRate,
      highStakesGated,
      totalQueuedAmount,
      guardrailsActive: 4, // Blur abstention, PO conflict blocker, high-stakes gate, duplicate check
    }
  }, [state.invoices, state.auditLog, state.payoutThreshold])

  return {
    state,
    selectedInvoice,
    metrics,
    toast,
    clearToast,
    setActiveView,
    selectInvoice,
    setPayoutThreshold,
    completeOnboarding,
    dismissReviewerBar,
    restoreReviewerBar,
    setSlowFallback,
    updateInvoiceField,
    resolveInvoice,
    promoteVendorRule,
    resetDemoState,
  }
}
