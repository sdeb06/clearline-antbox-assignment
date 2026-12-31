# 03 — PRD & Product Strategy (LedgerCheck)

## 1. Focus: Target Segment & Core Job-to-Be-Done

- **Target Segment:** Finance & Operations Managers at **15–150 person SMBs** reviewing **80–400 vendor invoices/month** across email PDFs, WhatsApp scans, spreadsheets, and basic accounting software—with no dedicated AP team.
- **Core Job-to-Be-Done:** *"When weekly vendor bills pile up, let me clear the clean ones in seconds and isolate the risky ones with line-level proof—so I finish AP runs fast without ever wiring money on an overcharge, duplicate bill, or policy violation."*
- **Root-Cause Diagnosis of the Week-3 Trust Cliff (68% Churn):**
  1. **Day-1 setup kills momentum:** Asking an ops manager to wire up ERP OAuth, chart-of-accounts mapping, and multi-tier approval chains before Invoice #1 completes guarantees early abandonment. *(Cross-ref: P2 in 01_user_research.md — "If I have to watch tutorials, map complex fields, or manually connect too many things before seeing it scan a single bill, I'm closing the tab.")*
  2. **Probabilistic models shouldn't do deterministic accounting:** In our live teardown (`02_competitive_teardown.md`), ChatGPT saw `?? boxes x $18.00 = $180.00` on `APX-2026-0842`, quietly back-calculated `10 boxes`, stamped a green `✅` on the subtotal, and declared *"the line items and subtotal check out."* One quiet guess on real money destroys trust permanently.
  3. **The checking paradox ("nobody knows when to check"):** Opaque `"92% confident"` badges and flat chat walls force reviewers to re-read every PDF manually. Once verifying the AI takes as long as doing AP by hand, teams drop the tool by Week 3. *(Cross-ref: 01_user_research.md — 13/15 [86.7%] survey respondents refused blind approval on a "92% confident" badge; P2 noted "92% means roughly 1 in 12 bills could still be wrong... unless it highlights why it's unsure.")*

---

## 2. System Architecture Principle (Why Trust Holds)

LedgerCheck enforces a strict **3-layer boundary** between AI and money:
1. **Layer 1 — Probabilistic Extraction (Vision/Layout OCR):** Extracts raw text, line items, bounding-box coordinates `(x, y, w, h)`, and field-level token confidence. **Never computes totals, never guesses smudged fields, and never approves payouts.**
2. **Layer 2 — Deterministic Verification Engine (`<20ms` code):** Runs pure arithmetic and policy checks on extracted fields: line-item sums, tax percentages, PO rate/cap variance (`>2%`), and duplicate wire hashing (`vendor_id + shipment_ref + amount`).
3. **Layer 3 — Hard Policy Gate & Immutable Audit Log:** Code-enforced locks prevent 1-click approval whenever OCR abstains (`<0.85`), a deterministic check fails, or a payout exceeds the team's dollar threshold (`$1,000` default). Every human override writes a structured telemetry event (`old -> new`, `reason_code`, actor, UTC timestamp).

---

## 3. 4-Week Sprint Scope (1 AI Engineer + 1 Full-Stack Engineer)

With **two engineers for four weeks**, we ship **three tightly coupled features** and nothing else.

### Feature 1: Zero-Setup Day-1 Drop-In (<2 Minutes to First Value)
- Skip ERP OAuth on Day 1. New workspaces configure **one editable guardrail** (default: *"Require manual sign-off above $1,000"*) and drop in an invoice (or load a sample bill like `BRL-2026-3104`) to reach a verified review screen in under 60 seconds.

### Feature 2: Grounded Verification View (Proof Over `%` Scores)
- Replaces abstract confidence percentages with a split-screen ledger: invoice scan on the left, extracted fields + deterministic `PASS / FAIL / SKIPPED` checks on the right.
- Hovering or clicking any extracted field highlights the exact `(x, y, w, h)` bounding box on the invoice scan (`Region B4 · Line Total`) so a reviewer verifies a clean bill in under 5 seconds without scanning the full document.
- Keyboard-first triage (`J`/`K` navigate, `A` approve when unlocked, `H` hold) keeps throughput high on clean bills.

### Feature 3: Exception-First Review, Hard Payout Locks & Auditable Overrides
- **Abstain-first OCR:** Unreadable regions (like `APX-2026-0842` Line 3) stay blank and editable, never back-calculated, and disable approval until confirmed.
- **Structured Conflict Diffs:** Multi-source mismatches (like `NSF-9914` vs. `PO-4910` and prior wire `NSF-9880`) render side-by-side dollar/percentage deltas with `Hold & Flag Vendor` as the default primary action.
- **Hard `$1,000` Cap & Override Feedback Loop:** High-value bills (like `KST-2026-1190`, `$1,850.00`) always require explicit human sign-off even when 4/4 checks pass. Any edit or override captures a 1-click reason chip (`OCR misread`, `Updated rate card`, `Approved one-time fee`, `Wrong PO`, `Non-PO expense`), writes to an immutable Audit Log, and queues vendor-level rules.

### Realistic 4-Week Engineering Plan

| Week | AI Engineer (1) | Full-Stack Engineer (1) |
| :--- | :--- | :--- |
| **Week 1** | Layout OCR pipeline returning text + `(x, y, w, h)` bounding boxes + `<0.85` abstain threshold | Core schema (`invoices`, `purchase_orders`, `audit_events`), `<2m` Day-1 onboarding, split-screen document viewer |
| **Week 2** | Deterministic rule engine (`<20ms` line/tax math, PO variance, duplicate wire hash) | Click/hover bounding-box overlay, keyboard triage (`J/K/A/H`), collapsible pipeline trace UI |
| **Week 3** | Override telemetry -> vendor rule queue + progressive streaming for `>8s` PDF fallback | Exception UI (blank OCR blocker, PO variance diff, `$1,000` policy gate, missing-PO fallback) + Audit Log with raw JSON view |
| **Week 4** | Shadow-mode eval harness across 500 historical bills, golden-set regression suite, latency p95 tuning | End-to-end edge-case QA, event instrumentation for Part E guardrails, production deployment |

---

## 4. Anti-Roadmap (4 Tempting Features Cut From Sprint 1)

| Cut Feature | Why It's Tempting | Why We Cut It (Effort / Evidence / Risk) |
| :--- | :--- | :--- |
| **1. Two-Way ERP Sync (QuickBooks / NetSuite / Tally)** | Finance teams eventually want approved bills auto-posted to their accounting ledger. | **Effort + Day-1 Friction:** Brittle OAuth and chart-of-accounts mapping would eat 3+ weeks of our single Full-Stack Engineer and recreate the exact Day-1 setup wall driving early churn. CSV export covers Sprint 1. |
| **2. Autonomous Auto-Pay in Month 1** | "Zero-touch AP" is an easy headline. | **Risk + User Evidence:** Our teardown showed how fast one quiet mistake breaks trust, and operators refuse blind payouts before trust is earned (12/15 [80.0%] in 01_user_research.md either refused auto-approval outright [46.7%] or capped it at ₹500–₹1,000 for repeat vendors [33.3%]; P2 warned one miss kills trust in auto-approvals immediately.). Selective auto-approve is gated behind Stage 3 in `05_metrics_and_experiment.md`. |
| **3. Conversational "Ask AI" Chat Sidebar** | Fast to bolt on and popular in AI demos. | **Competitive Evidence (Part B):** Running ChatGPT and Notion AI proved free-form chat forces line-by-line re-reading, fails to lock wires, and burns `8s` on 10 plain-text lines. Structured diffs and clickable bounding boxes beat prose. |
| **4. Custom No-Code Approval Workflow Builder** | Mid-market buyers ask for multi-branch rules (*"if dept = Ops AND amount > X..."*). | **Effort vs. Impact:** A drag-and-drop rule builder blows up our 4-week budget. One editable dollar threshold (`$1,000`) plus a `2%` PO variance rule covers the highest-stakes risk for 15–150 person SMBs. |

---

## 5. AI Failure Matrix (4 Mandatory + 2 Stretch Cases)

Exact microcopy and invoice examples below mirror our live prototype (`LedgerCheck`) word-for-word.

| Situation | Trigger & Live Example | UX Pattern | Exact Microcopy | Fallback Behavior | Feedback Signal Captured |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Low Confidence / Unreadable Scan** | OCR token confidence `< 0.85` on a numeric field (e.g., `APX-2026-0842` Line 3: smudged `?? boxes` + `$72` Local Tax error). | Blur/amber-highlight the unreadable patch on the left scan; leave extracted field **blank and editable** (never silently derived as `10`); disable `Approve` CTA until confirmed. | *"Couldn't read this field cleanly on the scan. Check the highlighted area and enter the value to continue."* | Blocks blind approval; forces human entry or 1-click `Hold for Corrected Invoice` to vendor. | `ocr_abstain_resolved`: bounding-box crop, manual value entered, vendor template ID -> OCR retraining set. |
| **2. Conflicting Sources** | Invoice rate, total, or shipment disagrees with PO or prior payment log (e.g., `NSF-9914`: `$5,300` vs. `PO-4910` `$3,700` cap `+43.2%`, duplicate `$1,850` wire `NSF-9880`, unindexed `$1,400` surcharge). | Red side-by-side structured diff comparing **Invoice vs. PO / Payment Log** with exact `$` and `%` delta; promotes `Hold & Flag Vendor` as default primary button. | *"Conflict detected: $5,300.00 exceeds PO-4910 cap ($3,700.00, +43.2%) and matches prior wire NSF-9880 ($1,850.00). Hold for vendor or record an override with Finance sign-off."* | Hard-blocks 1-click approval; secondary `Override & Approve` requires both a structured reason chip and Finance Head confirmation. | `source_conflict_resolved`: conflict type (`po_variance`, `duplicate_wire`, `unindexed_fee`), `$` delta, resolution choice, note. |
| **3. User Overrides AI Suggestion** | Reviewer edits any extracted field or overrides an AI hold (e.g., vendor raised rates before PO was updated). | Inline popover requiring 1 click on a structured reason chip (`OCR misread`, `Updated rate card`, `Approved one-time fee`, `Wrong PO`) before saving; live toast confirms audit log write. | *"Updating field value. Pick a quick reason for the audit log: [OCR misread] [Updated rate card] [Approved one-time fee] [Wrong PO]"* | Human value immediately becomes ground truth; writes immutable `old -> new` diff + actor + UTC timestamp to Audit Log. | `invoice_field_overridden`: `(field, ai_value, human_value, reason_code, vendor_id)` -> live **Human Override Rate** guardrail & vendor rule queue. |
| **4. Irreversible High-Stakes Action** | Any invoice exceeding the workspace payout threshold (`> $1,000` default), even when 4/4 checks pass (e.g., `KST-2026-1190`, `$1,850.00` against `PO-4885`). | Sticky amber policy banner above CTA + mandatory verification checkbox (`Verified vendor bank ref & PO-4885 match`) gating the final wire queue. | *"High-value payout ($1,850.00 exceeds your $1,000.00 cap). All 4 checks passed, but payouts over $1,000 always require manual sign-off."* | Hard code-level block preventing auto-approve or bulk-approve; logs explicit Finance sign-off in immutable Audit Log. | `high_value_gate_signed`: review dwell time, citation click count prior to sign-off, approve vs. hold ratio above cap. |
| **5. [Stretch] Slow Response (`> 8s`)** | Large multi-page PDF or OCR queue exceeds `8.0s` (directly addressing Notion AI's `Worked for 8s` drag on 10 lines in Part B). | Render PDF immediately at `0ms`; surface deterministic header checks at `~1.2s`; at `>8s`, dismiss blocking spinner and show non-blocking amber fallback banner. | *"Deep line-item extraction is taking longer than usual (>8s). You can enter the 3 required totals manually now or keep reviewing the next bill."* | Never traps reviewer on a spinner; offers working `Manual 3-Field Entry` or `Skip to Next Bill` while extraction completes in background. | `extraction_timeout_8s`: PDF page count, byte size, elapsed ms, and % choosing manual fallback vs. skip vs. abandon. |
| **6. [Stretch] Missing Data** | Invoice arrives with no PO number or an unindexed vendor (e.g., `VLT-2026-0091`, `$420.00`, Veltro Office Catering). | Neutral slate/amber `Unmatched Context` badge separating checks that passed (`Math`, `Tax`, `Duplicate`) from checks that could not run (`PO Match: Skipped`). | *"No matching PO found for this vendor. Math and tax checks passed, but rate verification was skipped—verify manually or link an existing PO."* | Never fakes a green "All Checks Passed" badge; disables auto-approval; offers 1-click `Link Existing PO` or `Approve as Non-PO Expense` with mandatory note. | `missing_po_encountered`: workspace non-PO rate, PO-link vs. non-PO split, repeat unindexed vendor count. |

---

## 6. Core Product Trade-Offs (Live Defense Summary)

1. **Speed on clean bills, intentional friction on risky bills:** Clean invoices under `$1,000` (`BRL-2026-3104`) take 1 click or pressing `A`. Extra clicks (blank field entry, reason chips, sign-off checkboxes) fire *only* when risk is provable.
2. **Code enforces trust; AI assists extraction:** Keeping arithmetic, duplicate hashing, and `$1,000` payout caps in deterministic TypeScript/backend code prevents LLM hallucinations from ever reaching a wire transfer.
3. **Earn automation instead of assuming it:** Shipping Assisted Review first sacrifices "zero-touch" marketing copy on Day 1, but directly fixes the 68% Week-3 churn by proving accuracy transparently before selective auto-approve turns on in Stage 3 (`05_metrics_and_experiment.md`). *(Currency note: Indian survey respondents gave thresholds in INR; the prototype uses the brief's `$1,000` USD cap under the same policy logic.)*