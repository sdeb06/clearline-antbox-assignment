import { useState } from 'react'
import { AuditLogView } from './components/AuditLogView'
import { InspectionPanel } from './components/InspectionPanel'
import { InvoiceDocument } from './components/InvoiceDocument'
import { InvoiceQueue } from './components/InvoiceQueue'
import { OnboardingFlow } from './components/OnboardingFlow'
import { ReviewerFlowBar } from './components/ReviewerFlowBar'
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
  } = useLedgerStore()

  const [activeField, setActiveField] = useState<FieldKey | null>(null)

  const openPendingCount = state.invoices.filter(
    (i) => !['approved', 'held', 'rejected'].includes(i.status),
  ).length

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#111827]">
      {!state.reviewerBarDismissed && (
        <ReviewerFlowBar
          activeView={state.activeView}
          selectedInvoiceId={state.selectedInvoiceId}
          slowFallbackActive={state.slowFallbackActive}
          onJumpFlow1={() => {
            setSlowFallback(false)
            setActiveView('onboarding')
          }}
          onJumpFlow2={() => {
            setActiveField(null)
            selectInvoice('inv-clean-4821')
          }}
          onJumpFlow3={(id) => {
            setActiveField(null)
            selectInvoice(id)
          }}
          onJumpFlow4={() => {
            setSlowFallback(false)
            setActiveView('audit')
          }}
          onToggleSlowFallback={() => {
            if (state.activeView !== 'workspace') {
              setActiveView('workspace')
            }
            setSlowFallback(!state.slowFallbackActive)
          }}
          onReset={() => {
            setActiveField(null)
            resetDemoState()
          }}
          onDismiss={dismissReviewerBar}
        />
      )}

      {state.activeView === 'onboarding' ? (
        <OnboardingFlow
          initialThreshold={state.payoutThreshold}
          onComplete={completeOnboarding}
          onSkipToWorkspace={() => setActiveView('workspace')}
        />
      ) : (
        <div className="flex-1 flex min-h-0 overflow-hidden" style={{ height: state.reviewerBarDismissed ? '100vh' : 'calc(100vh - 34px)' }}>
          <SidebarNav
            activeView={state.activeView}
            pendingCount={openPendingCount}
            auditCount={state.auditLog.length}
            payoutThreshold={state.payoutThreshold}
            rulesCount={state.vendorRules.length}
            reviewerBarDismissed={state.reviewerBarDismissed}
            onSelectView={(v) => {
              setActiveField(null)
              setActiveView(v)
            }}
            onRestoreReviewerBar={restoreReviewerBar}
          />

          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <TopMetricsBar
              reviewedInvoices={metrics.reviewedInvoices}
              totalInvoices={metrics.totalInvoices}
              cleanRate={metrics.cleanRate}
              overrideRate={metrics.overrideRate}
              overrideCount={metrics.overrideCount}
              guardrailsActive={metrics.guardrailsActive}
              totalQueuedAmount={metrics.totalQueuedAmount}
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
                  slowFallbackActive={state.slowFallbackActive}
                  onSelectField={setActiveField}
                  onUpdateField={updateInvoiceField}
                  onResolve={resolveInvoice}
                  onExitSlowFallback={() => setSlowFallback(false)}
                  onOpenAuditLog={() => setActiveView('audit')}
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
                reviewedInvoices={metrics.reviewedInvoices}
                totalInvoices={metrics.totalInvoices}
                cleanRate={metrics.cleanRate}
                overrideRate={metrics.overrideRate}
                overrideCount={metrics.overrideCount}
                vendorRules={state.vendorRules}
                onUpdateThreshold={setPayoutThreshold}
                onPromoteRule={promoteVendorRule}
              />
            )}
          </div>
        </div>
      )}

      <ToastBanner toast={toast} onClose={clearToast} />
    </div>
  )
}
