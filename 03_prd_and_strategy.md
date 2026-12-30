# 03 — PRD & Product Strategy: LedgerCheck

**Author:** `[TODO: Your Name]`  
**Date:** December 2026  
**Sprint Constraint:** 1 AI Engineer + 1 Full-Stack Engineer × 4 weeks (1 sprint)

---

## 1. The Diagnosis: Why Users Churn at Week 3

In our current beta, 68% of accounts go quiet by Week 3. The product is not failing at OCR accuracy alone. It fails at **calibration** — users cannot tell which outputs deserve 5 seconds of trust and which deserve 5 minutes of scrutiny.

Once one confident mistake slips through (a misread freight total or a duplicate invoice queued for payment), the operator reverts to checking *every* field manually. Now the copilot adds clicks instead of removing them. Pair that with a slow Day-1 setup requiring ERP credentials before parsing a single PDF, and most finance managers quit before the tool proves itself.

**My core thesis:** In B2B finance ops, trust comes from *verifiability and hard boundaries*, not higher self-reported confidence scores. Ship fewer features, prove every number inline, and block bad payouts by default.

---

## 2. Target Segment & Core Job to Be Done

- **Target Segment:** Finance & Operations Managers at mid-sized SMBs (15–150 employees, 80–400 vendor invoices/month). Typically a team of 1–3 handling AP alongside payroll, vendor contracts, and month-end close.
- **Why this segment:** High enough invoice volume to feel weekly AP pain, small enough that they do *not* have a dedicated procurement team or custom NetSuite automation.
- **Primary JTBD:** *When my weekly vendor invoice batch arrives, I want to clear clean invoices in seconds and isolate only the risky ones with clear proof, so I finish AP runs fast without ever paying a wrong amount, duplicate bill, or unapproved overcharge.*
- **Non-goals for this segment right now:** Enterprise multi-entity consolidation, 3-way warehouse receiving automation, or consumer expense cards.

---

## 3. Four-Week Sprint Scope (Exactly 3 Features)

With 2 engineers and 20 working days, I cut everything that does not directly fix Week-1 activation or Week-3 trust.

### Feature 1 — Zero-Setup Day-1 Drop-In Workspace
*Fixes Root Cause #3: Value comes too slowly.*
- On first visit, ask for **one** editable policy rule (default: *"Require human approval for invoices above $1,000"*).
- Let the user drop a PDF or click one of two realistic sample invoices immediately. No ERP OAuth wall, no chart-of-accounts mapping, no 10-step wizard.
- Show a fast staged extraction trace (`Reading PDF layout → Matching PO → Checking duplicate history → Verifying tax math`) and land directly in a parsed review screen in under 2 minutes.

### Feature 2 — Grounded Verification View
*Fixes Root Cause #2: Nobody knows when to check.*
- Split-screen workspace: rendered invoice document on the left, structured extracted fields and pass/fail checks on the right.
- Remove standalone opaque badges like `"94% confident"`. Replace them with concrete verification checks:
  - PO match (`PO #4821 matched — $640.00`)
  - Duplicate check (`No prior invoice with same vendor + invoice #`)
  - Math check (`Subtotal + tax = total`)
- Every extracted field links to a bounding box on the invoice scan. Hovering or clicking a field highlights the exact line on the left with a short citation label (`Line 3, Unit total`).

### Feature 3 — Exception-First Override Flow, Hard Payout Gates & Audit Log
*Fixes Root Cause #1: Trust collapses after one mistake.*
- **Unreadable scans** stay blank/editable on the uncertain field and block approval until a human confirms the value.
- **Conflicting sources** (e.g., invoice vs. PO variance) render a side-by-side diff showing the exact dollar delta and three explicit actions: *Override & Approve with Note*, *Hold & Flag Vendor*, or *Reject*.
- **High-stakes payouts** above the user's threshold force mandatory human sign-off even when all extraction checks pass.
- Every edit, override, hold, rejection, or approval records a **structured reason chip** (`OCR misread`, `Updated rate card`, `One-time exception`, `Wrong PO`) into an immutable timestamped Audit Log and queues a vendor-level rule for future runs.

---

### Week-by-Week Engineering Split (1 AI Eng + 1 Full-Stack Eng)

| Week | AI Engineer | Full-Stack Engineer | Milestone / Exit Check |
|---|---|---|---|
| **Week 1** | Extraction pipeline returning field values **plus** bounding-box coordinates (`x, y, w, h`) and OCR quality flags per field. Benchmark on 100 real-style SMB invoices. | Onboarding screen (single guard rail + PDF/sample drop), queue shell, Postgres schema for invoices, PO CSV upload, and immutable `audit_events` table. | Drop any PDF → get parsed JSON + coordinates stored in < 8s. |
| **Week 2** | Deterministic verifier module: exact math check, fuzzy duplicate detector (vendor + invoice # + total + date window), and PO line-item matcher returning explicit variance objects. | Split-screen review workspace (`InvoiceDocument` + `InspectionPanel`), interactive bounding-box hover/click sync, and staged extraction progress state. | Clean invoice flow works end-to-end with clickable inline citations. |
| **Week 3** | Exception triage rules: unreadable-field abstention threshold (blank instead of guess), missing-PO fallback state, and latency timeout handler (> 8s fallback). | Conflict diff card, hard payout threshold gate modal, structured override reason chips, live Audit Log view, and export-ready CSV payout batch. | All 6 Failure Matrix states trigger reliably with zero silent guesses. |
| **Week 4** | Shadow-mode logging & eval harness: compare AI extraction vs. human final values, compute Silent Error Rate and Override Rate, tune vendor-rule suggestion triggers. | Trust & Calibration header panel, `Reset` / rollback guardrails, telemetry events for activation & retention funnels, bug bash, and beta rollout behind feature flag. | Ready for 14-day Shadow Mode launch (see `05_metrics_and_experiment.md`). |

**Scope trade-off rule:** If Week 2 OCR coordinate accuracy lags on messy scans, we cut multi-page line-item diffing first — *not* bounding boxes on the summary fields (Vendor, Invoice #, PO #, Subtotal, Tax, Total).

---

## 4. Anti-Roadmap (What I Explicitly Cut)

These four ideas looked attractive in brainstorming. Shipping any of them in this sprint would break scope or increase Week-3 churn risk.

| Cut Feature | Why We Are Saying No Right Now | Primary Reason |
|---|---|---|
| **Full 2-way ERP sync (NetSuite, Tally, QuickBooks)** | Building and maintaining bidirectional OAuth, tax-code mapping, and sync conflict recovery takes 3–4 weeks alone and recreates the Day-1 setup wall. CSV export + lightweight PO upload gives 85% of the value in Week 1. | **Effort & Activation** |
| **Autonomous auto-pay in Month 1** | Moving real money automatically before a team sees 50+ accurate runs violates the exact trust problem we are trying to solve. One silent error destroys the account permanently. Auto-approve only unlocks in Stage 3 after strict Shadow Mode proof. | **Risk** |
| **Conversational AI chat sidebar ("Ask your invoices")** | Operators clearing 40 invoices on a Friday afternoon want pass/fail checks and one-click evidence — not a blank prompt box they have to interrogate. Chat also invites hallucinated summaries without citations. | **User Evidence & Trust** |
| **No-code custom workflow / approval-chain builder** | Multi-step conditional routing adds schema complexity, onboarding fatigue, and edge cases. One editable dollar threshold (`>$1,000`) covers the core SMB gate in 10 seconds. | **Effort & Scope** |

---

## 5. AI Failure Matrix (6 Required Cases)

Every non-happy path has an intentional UI response, exact wording, fallback behavior, and captured signal. No silent guesses.

| Situation | Trigger & Example | UX Pattern | Exact Microcopy | Fallback Behavior | Feedback Signal Captured |
|---|---|---|---|---|---|
| **1. Low confidence / unreadable scan** | OCR region quality fails threshold (e.g., smudged/cropped tax or total line on *Northstar Freight* bill `#NF-8821`). | Highlight blurred region in amber on left scan. Leave the uncertain field **blank and editable** — never pre-fill a guess. Disable primary Approve button until confirmed. | `"Couldn't read tax line cleanly — verify against scan before approving."` | User enters/confirms value directly from scan (or holds invoice). Re-runs math check live before enabling Approve. | `field_abstained`, `field_id`, `manual_entered_value`, `scan_quality_score`, `time_to_verify_ms`. |
| **2. Conflicting sources** | Invoice total or quantity disagrees with PO or rate card (e.g., *Apex Packaging* bills `$2,450.00` for 50 units vs. `PO #4910` at `$2,100.00` for 45 units). | Side-by-side variance diff card showing both values, exact delta (`+$350.00`), and source labels. Offer 3 explicit buttons: *Override & Approve with Note*, *Hold & Flag Vendor*, *Reject*. | `"Amount conflict: Invoice bills $2,450.00, but PO #4910 authorizes $2,100.00 (+$350.00 variance). Resolve before queueing payment."` | Cannot one-click approve. Override requires a structured reason chip + short note; Hold moves bill out of payout queue with vendor flag. | `conflict_resolved`, `resolution_action` (`override`/`hold`/`reject`), `variance_amount`, `reason_chip`, `note_text`. |
| **3. User overrides AI suggestion** | Operator edits an extracted field or approves past a warning (e.g., changes invoice total from `$1,180.00` to `$1,140.00` due to updated freight tariff). | Inline edit state with required structured reason chips (`OCR misread`, `Updated rate card`, `One-time exception`, `Wrong PO`). Immediate toast confirming audit record and queued vendor rule when repeated. | `"Saved change ($1,180.00 → $1,140.00). Logged to Audit Log. Tag reason to improve checks for this vendor."` | Original AI value is preserved immutably alongside final human value (`old → new`). Vendor rule is *suggested/queued*, never silently enforced on past records. | `override_recorded`, `vendor_id`, `field_id`, `ai_value`, `human_value`, `reason_chip`, `rule_candidate_queued`. |
| **4. Irreversible high-stakes action (> $1,000 payout)** | Verified payout exceeds workspace threshold (e.g., *Kestrel Cloud Infrastructure* invoice for `$1,840.00` with 3/3 checks passed, policy cap `$1,000.00`). | Mandatory human sign-off banner + confirmation modal showing exact bank payout amount, vendor name, and due date. Auto-approve is disabled regardless of check status. | `"Irreversible payout > $1,000.00 threshold. All 3 checks passed, but manual sign-off is required before queueing payment."` | User must explicitly tick/confirm amount & bank action (plus reason if any warning exists). Cancel returns invoice to `Pending Review` untouched. | `high_stakes_gate_shown`, `policy_threshold`, `signoff_actor`, `confirmed_amount`, `override_warning_reason`. |
| **5. [Stretch] Slow response (> 8 seconds)** | PDF extraction or PO lookup exceeds 8s (e.g., multi-page scanned attachment during peak load). | Replace spinner with calm elapsed status, keep queue interactive, and offer immediate manual entry option so the operator is never blocked waiting. | `"Still reading this scan (taking longer than usual). Keep waiting, or fill the 4 key fields manually to finish now."` | At 15s timeout, gracefully degrade to side-by-side PDF viewer with blank editable form (`Vendor`, `Invoice #`, `Due Date`, `Total`) + automatic background retry option. | `extraction_timeout`, `elapsed_ms`, `user_chose_manual_fallback` (`true`/`false`), `page_count`. |
| **6. [Stretch] Missing data (no PO or vendor record)** | Invoice arrives with no matching PO in uploaded records or from an unrecognized vendor (e.g., *Brightline Print Co.* ad-hoc rush order, `PO #N/A`). | Amber info banner separating *extraction health* from *missing context*. Show `"PO check skipped — no matching PO found"` instead of a scary red failure or false green pass. | `"No matching PO found for Brightline Print Co. Verify unit pricing manually, attach a PO, or hold for requester confirmation."` | Route to manual-approval path (never auto-approve). Offer actions to *Link PO Manually*, *Approve as Non-PO Expense*, or *Hold for Requester*. | `missing_source_flag`, `missing_type` (`po`/`vendor_master`), `resolution_path`, `non_po_approver_id`. |

---

## 6. Key Risks & Open Questions

1. **False-positive fatigue on vendor conflicts:** If PO data uploaded by SMBs is stale, conflict banners may fire too often and mimic the "recheck everything" problem. *Mitigation:* Allow a per-vendor tolerance rule (e.g., ignore variances `< 2%`) explicitly approved by the operator.
2. **Coordinate drift on skewed phone photos:** Vendors occasionally send tilted WhatsApp photos of printed bills. *Mitigation:* In Week 1, test coordinate reliability on skewed scans; fall back to field-level region crop previews if full-page boxes drift.
3. **Real-world override honesty:** If selecting a reason chip feels tedious, users might click the first chip (`OCR misread`) every time. *Mitigation:* Limit to 4 plain-language chips, single click, and track chip distribution weekly in Shadow Mode.
4. **Open question to resolve from `01_user_research.md`:** What median payout threshold triggers mandatory owner sign-off in 15–150 person companies (`$500`, `$1,000`, or `₹50,000`)? Confirm before locking the default.
