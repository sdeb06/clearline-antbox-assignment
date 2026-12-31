import { useEffect, useState } from 'react'
import { AuditLogView } from './components/AuditLogView'
import { InspectionPanel } from './components/InspectionPanel'
import { InvoiceDocument } from './components/InvoiceDocument'
import { InvoiceQueue } from './components/InvoiceQueue'
import { OnboardingFlow } from './components/OnboardingFlow'
import { ReviewerFlowBar } from './components/ReviewerFlowBar'
import { ShortcutsModal } from './components/ShortcutsModal'
import { SidebarNav } from './components/SidebarNav'
import { ToastBanner } from './components/ToastBanner'
import { TopMetricsBar } from './components/TopMetricsBar'
import { TrustCalibrationView } from './components/TrustCalibrationView'
import { useLedgerStore } from './state/useLedgerStore'
import { FieldKey } from './types/ledger'

export default function App() {
  const {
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
  } = useLedgerStore()

  const [activeField, setActiveField] = useState<FieldKey | null>(null)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [shortcutTrigger, setShortcutTrigger] = useState<{
    type: 'approve' | 'hold' | 'close'
    nonce: number
  } | null>(null)

  const goNextInvoice = (dir: 1 | -1) => {
    const idx = state.invoices.findIndex((i) => i.id === selectedInvoice.id)
    const nextIdx = (idx + dir + state.invoices.length) % state.invoices.length
    setActiveField(null)
    selectInvoice(state.invoices[nextIdx].id)
  }

  // Global keyboard-first triage shortcuts (J/K/A/H/Esc/?)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)

      if (e.key === 'Escape') {
        setShowShortcuts(false)
        setShortcutTrigger({ type: 'close', nonce: Date.now() })
        return
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return

      if (e.key === '?') {
        e.preventDefault()
        setShowShortcuts((v) => !v)
        return
      }

      if (state.activeView !== 'workspace') return

      const lower = e.key.toLowerCase()
      if (lower === 'j') {
        e.preventDefault()
        goNextInvoice(1)
      } else if (lower === 'k') {
        e.preventDefault()
        goNextInvoice(-1)
      } else if (lower === 'a') {
        e.preventDefault()
        setShortcutTrigger({ type: 'approve', nonce: Date.now() })
      } else if (lower === 'h') {
        e.preventDefault()
        setShortcutTrigger({ type: 'hold', nonce: Date.now() })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const openCount = state.invoices.filter(
    (i) => !['approved', 'held', 'rejected'].includes(i.status),
  ).length

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F9] text-[#111827]">
      {!state.reviewerBarDismissed && (
        <ReviewerFlowBar
          activeView={state.activeView}
          selectedInvoiceId={state.selectedInvoiceId}
          slowSimActive={state.slowSimActive}
          onJumpOnboarding={() => {
            setSlowSimActive(false)
            setActiveView('onboarding')
          }}
          onJumpClean={() => {
            setActiveField(null)
            selectInvoice('BRL-2026-3104')
          }}
          onJumpException={(id) => {
            setActiveField(null)
            selectInvoice(id)
          }}
          onSimulateSlow={() => {
            setActiveField(null)
            setSlowSimActive(true)
          }}
          onJumpAudit={() => {
            setSlowSimActive(false)
            setActiveView('audit')
          }}
          onReset={() => {
            setActiveField(null)
            setShowShortcuts(false)
            resetDemo()
          }}
          onDismiss={dismissReviewerBar}
        />
      )}

      {state.activeView === 'onboarding' ? (
        <OnboardingFlow
          initialThreshold={state.payoutThreshold}
          onComplete={completeOnboarding}
          onSkipToQueue={() => setActiveView('workspace')}
        />
      ) : (
        <div
          className="flex-1 flex min-h-0 overflow-hidden"
          style={{
            height: state.reviewerBarDismissed ? '100vh' : 'calc(100vh - 33px)',
          }}
        >
          <SidebarNav
            activeView={state.activeView}
            openCount={openCount}
            auditCount={state.auditLog.length}
            rulesCount={state.vendorRules.length}
            payoutThreshold={state.payoutThreshold}
            reviewerBarDismissed={state.reviewerBarDismissed}
            onSelectView={(v) => {
              setActiveField(null)
              setActiveView(v)
            }}
            onRestoreReviewerBar={restoreReviewerBar}
            onOpenShortcuts={() => setShowShortcuts(true)}
          />

          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <TopMetricsBar
              cleared={metrics.cleared}
              total={metrics.total}
              queuedWireTotal={metrics.queuedWireTotal}
              catchRate={metrics.catchRate}
              overrideRate={metrics.overrideRate}
              humanOverrides={metrics.humanOverrides}
              queuedRules={metrics.queuedRules}
              activeRules={metrics.activeRules}
              onOpenCalibration={() => setActiveView('calibration')}
            />

            {state.activeView === 'workspace' && (
              <div className="flex-1 flex min-h-0 overflow-hidden">
                <InvoiceQueue
                  invoices={state.invoices}
                  selectedId={selectedInvoice.id}
                  payoutThreshold={state.payoutThreshold}
                  onSelect={(id) => {
                    setActiveField(null)
                    selectInvoice(id)
                  }}
                />
                <InvoiceDocument
                  invoice={selectedInvoice}
                  activeField={activeField}
                  onSelectField={setActiveField}
                />
                <InspectionPanel
                  invoice={selectedInvoice}
                  payoutThreshold={state.payoutThreshold}
                  activeField={activeField}
                  slowSimActive={state.slowSimActive}
                  triggerAction={shortcutTrigger}
                  onSelectField={setActiveField}
                  onInspectField={logCitationInspect}
                  onLogTimeout={logTimeoutFallback}
                  onUpdateField={updateField}
                  onResolve={resolveInvoice}
                  onExitSlowSim={() => setSlowSimActive(false)}
                  onSkipToNext={() => {
                    setSlowSimActive(false)
                    goNextInvoice(1)
                  }}
                  onOpenAudit={() => setActiveView('audit')}
                />
              </div>
            )}

            {state.activeView === 'audit' && (
              <AuditLogView
                entries={state.auditLog}
                onInspectInvoice={(id) => {
                  setActiveField(null)
                  selectInvoice(id)
                }}
              />
            )}

            {state.activeView === 'calibration' && (
              <TrustCalibrationView
                payoutThreshold={state.payoutThreshold}
                cleared={metrics.cleared}
                total={metrics.total}
                catchRate={metrics.catchRate}
                overrideRate={metrics.overrideRate}
                humanOverrides={metrics.humanOverrides}
                vendorRules={state.vendorRules}
                onUpdateThreshold={setPayoutThreshold}
                onToggleRule={toggleRuleStatus}
              />
            )}
          </div>
        </div>
      )}

      {showShortcuts && <ShortcutsModal onClose={() => setShowShortcuts(false)} />}
      <ToastBanner notice={notice} onClose={clearNotice} />
    </div>
  )
}
