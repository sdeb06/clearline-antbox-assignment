# 05 — Metrics, Experimentation & Staged Rollout

**Product:** LedgerCheck (3-layer AP verification copilot)  
**Brief Baseline:** **68% Week-3 churn** (**32% active retention**).  
**Measurement Philosophy:** Every product metric maps directly to an instrumented client/server event emitted in `/app` (`AuditLogView` -> `View Event JSON`). No uninstrumented vanity metrics.

---

## 1. Instrumented Metrics Table

> *Note:* **32% Week-3/4 retention** is grounded directly in the assignment brief. Baselines marked `[Beta Assumption]` should be verified against production logs before experiment launch.

| Category | Metric | Instrumented Event(s) | Exact Definition | Baseline | Target | Healthy Band / Hard Ceiling | Window |
|---|---|---|---|---|---|---|---|
| **North Star** | **Weekly Verified Invoices Cleared Without Full Re-Audit / Active Team** | `invoice_approved` minus bills where reviewer triggered `> 3` manual field edits or `citation_bbox_clicked` on all lines | Weekly count of bills cleared via LedgerCheck where the reviewer relied on deterministic checks without re-auditing every summary field manually. | `18 / team / wk` `[Beta Assumption]` | **`45+ / team / wk`** (≥ 2.5×) | Must stay paired with `Silent Error Rate < 0.5%` (speed without blind clicks). | Rolling 7-day average, Weeks 2–4. |
| **Activation** | **Day-1 First Verified Invoice Approval Rate** | `onboarding_first_invoice_approved` ÷ `workspace_created` | % of new workspaces that set a payout cap (`GATE_PAYOUT_THRESHOLD`), run the 3-layer pipeline on a sample or real PDF, and approve/hold 1 bill within 15 minutes. | `25%` `[Beta Assumption — ERP setup wall]` | **`≥ 55%`** | Alert if median TTFV exceeds `2m 30s` or `citation_bbox_clicked` rate on first bill is `< 20%`. | First 15 min post-signup; reviewed weekly. |
| **Retention** | **Week-4 Active Team Retention** | `invoice_approved` / `invoice_held_flagged` grouped by `workspace_id` | % of activated teams processing **≥ 10 invoices** in calendar Week 4 after signup. | **`32%`** *(brief: 68% churn)* | **`≥ 52%`** *(stretch: 60%+)* | Flag if Week-2 → Week-3 retention drop exceeds `10 pp`. | Day 0 → Day 28 cohort window. |
| **AI Guardrail #1** | **Human Override Rate** | `invoice_field_overridden` ÷ total processed invoices | % of invoices where a human reviewer edits an OCR-extracted field or overrides a deterministic/policy flag. | `28%` `[Beta Assumption]` | **`4% – 12%`** | **Healthy band: `4% – 12%`.** Floor `< 2%` signals blind rubber-stamping. Ceiling **`> 18%`** triggers extraction/rule audit. | Daily rolling 7-day window, segmented by vendor & scan quality. |
| **AI Guardrail #2** | **Silent Error Rate** | `post_approval_reconciliation_mismatch` ÷ `invoice_approved` | % of approved bills with a material error (`> $1.00` total, wrong vendor, wrong PO, or duplicate wire) caught *after* payout with zero pre-approval flag. | `1.8%` `[Beta Assumption]` | **`< 0.2%`** | **Hard ceiling: `< 0.5%`.** Any unflagged duplicate wire or `≥ 2` material errors in 500 bills halts rollout immediately. | Continuous + 10% random weekly audit + month-end close. |

---

## 2. Ship-or-Kill Rule: Shadow Mode → Assisted Review

Before exposing green `4/4 Pass` shortcuts to real AP teams, LedgerCheck runs silently in **Shadow Mode**.

- **Exposure:** Layer 1 (OCR), Layer 2 (Deterministic Rules), and Layer 3 (Policy Gates) run behind the scenes on live/historical invoices. Reviewers keep their existing manual check process and see zero LedgerCheck shortcuts.
- **Volume & Window:** **`≥ 500` invoices** across **`≥ 10` SMB workspaces** over **14 calendar days** (two weekly AP cycles), including at least 100 scanned/low-quality PDFs and 50 PO-bearing invoices.

### Exact Pass / Pause / Kill Gate

| Gate Metric | **SHIP** (Enable Assisted Review) | **PAUSE & FIX** (+7 days) | **KILL / ROLLBACK** |
|---|---|---|---|
| **Silent Error Rate** (`post_approval_reconciliation_mismatch`) | **`< 0.5%`** (and **0** unflagged duplicate wires) | `0.5% – 0.99%` | **`≥ 1.0%` OR any unflagged duplicate wire** |
| **Deterministic Discrepancy Catch Rate** *(tax math, PO variance `> 2%`, `dup_hash`)* | **`≥ 98.0%`** | `94.0% – 97.9%` | `< 94.0%` |
| **OCR Abstention Discipline** *(blurry fields `< 0.85` left blank)* | **`≥ 95.0%`** | `88.0% – 94.9%` | `< 88.0%` (model guesses on blur) |
| **P95 Extraction Latency** | **`< 4.0s`** *(non-blocking fallback fires at `8.0s`)* | `4.0s – 7.9s` | `≥ 8.0s` on `> 10%` of single-page bills |

**One-line Ship-or-Kill Decision:**
> *Promote Shadow Mode → Assisted Review on Day 15 **only if** across ≥ 500 invoices over 14 days, Silent Error Rate is `< 0.5%` (zero unflagged duplicate wires), Deterministic Discrepancy Catch Rate is `≥ 98%`, abstention discipline is `≥ 95%`, and p95 latency is `< 4s`. Failing any Kill metric freezes promotion until the root failure is fixed and the 14-day clock resets.*

---

## 3. Staged Rollout Plan (3 Stages)

```text
Stage 1: Shadow Mode           Stage 2: Assisted Review            Stage 3: Selective Auto-Approve
(14d, >=500 invoices)          (6w enroll + 4w read, A/B)          (Opt-in, repeat vendors <$500)
Silent L1/L2/L3 logging;       Citations, hard gates & keyboard    Zero-touch clear ONLY when all
no UI shortcuts exposed.       triage live; human clicks Approve.  5 safety invariants hold.
```

### Stage 1 — Shadow Mode
- **Falsifiable Hypothesis:** *Our deterministic Layer 2 engine plus `< 0.85` abstention catches `≥ 98%` of tax, PO-cap, and duplicate errors while holding Silent Error Rate `< 0.5%` before any operator trusts a verified badge.*
- **Exit Gate:** All 4 `SHIP` thresholds in Section 2.

### Stage 2 — Assisted Review (Core 4-Week Sprint Release)
- **Falsifiable Hypothesis:** *Replacing opaque `%` scores and chat warnings with clickable bounding-box citations (`citation_bbox_clicked`), Day-1 setup (`onboarding_first_invoice_approved`), and hard payout gates lifts Week-4 team retention from **32% to ≥ 52%** (`+20 pp`) without pushing `Silent Error Rate` above `0.5%` or `Human Override Rate` above `18%`.*
- **Randomization Unit:** **Workspace (`workspace_id`)** — never per invoice, because mixing two review UIs inside one finance team contaminates trust and creates vendor-level correlation.
- **Safety Rollback:** Automatic flag revert for any cohort tripping Silent Error Rate `≥ 0.5%`, override rate `> 18%` for 5 consecutive days, or p95 latency `> 8s` on `> 10%` of bills.

### Stage 3 — Selective Auto-Approve (Opt-In, `< $500` Cap)
- **Strict Eligibility (ALL 5 must hold):**
  1. Workspace opted in after completing `≥ 60` clean Stage 2 approvals.
  2. Repeat vendor with `≥ 5` consecutive clean bills and `0` overrides in the last 90 days.
  3. Exact PO match (`$0.00` variance) + tax math pass + unique `dup_hash`.
  4. Total strictly **`< $500.00`** (half the default `$1,000` human sign-off cap).
  5. Zero OCR abstentions across all extracted fields.
- **Falsifiable Hypothesis:** *Auto-clearing repeat `< $500` PO-matched bills cuts weekly AP review time by `≥ 35%` while holding audited Silent Error Rate `< 0.5%` (verified via mandatory 10% random audit sampling + daily digest with 1-click undo before ACH cutoff).*
- **Circuit Breaker:** A single `invoice_field_overridden` or `post_approval_reconciliation_mismatch` on an auto-approved vendor immediately revokes auto-approve for that vendor and reverts it to Stage 2.

---

## 4. Statistical Power & Sample-Size Math

### A. Team-Level Retention & Activation (Two-Proportion z-test)
Two-sided test at **α = 0.05** (`z = 1.960`), **power = 0.80** (`z = 0.842`):

$$n = \frac{\left(z_{1-\alpha/2}\sqrt{2\bar{p}(1-\bar{p})} + z_{1-\beta}\sqrt{p_1(1-p_1)+p_2(1-p_2)}\right)^2}{(p_2 - p_1)^2}, \quad \bar{p}=\frac{p_1+p_2}{2}$$

*Plain-English intuition:* To reliably tell a real jump from 32% to 52% retention apart from random luck (80% chance of catching the real effect, under 5% false-alarm risk), you need roughly **95 teams per arm** (`190` total).

| Test | Baseline (`p₁`) | Target / MDE (`p₂`) | Required Sample Size | Notes |
|---|---|---|---|---|
| **Week-4 Active Team Retention** | `32%` *(brief)* | `52%` (`+20 pp` MDE) | **`95 teams / arm`** (`190 total`) | Primary Stage 2 readout. |
| **Week-4 Retention (Stretch Read)** | `32%` | `60%` (`+28 pp`) | **`49 teams / arm`** (`98 total`) | Earlier directional signal only. |
| **Day-1 Activation (15 min)** | `25%` | `55%` (`+30 pp`) | **`41 teams / arm`** (`82 total`) | Reads out in Weeks 1–2. |
| **Human Override Rate** | `28%` | `10%` (`−18 pp`) | **`74 invoices / arm`** *(inflate 3× for clustering → `≥ 225 / arm`)* | Clustered standard errors by `workspace_id`. |

### B. Invoice-Level Silent Error Precision Bound (`< 0.5%` Ceiling)
Before enabling Stage 3 broadly, the upper bound of the confidence interval for `post_approval_reconciliation_mismatch` must fall strictly at or below **`0.5%`**:

- **Zero observed errors (`k = 0`):** Using the exact **Clopper-Pearson** upper bound (`1 - (α/2)^(1/n)` at two-sided 95% / one-sided 97.5% confidence):
  - **`n = 740` zero-error audited invoices** → upper bound = **`0.50%`**.
  - *(At one-sided 95% confidence, `n = 600` zero-error invoices gives `0.50%`.)*
- **Non-zero low observed error rate (`k ≤ 2`):** Using the one-sided 95% **Wilson** upper bound:
  - `k = 1` error in **`n = 1,200`** invoices (`0.08%` observed) → upper bound = **`0.37%`** (`< 0.5%` PASS).
  - `k = 2` errors in **`n = 1,250`** invoices (`0.16%` observed) → upper bound = **`0.48%`** (`< 0.5%` PASS).

Operational takeaway: Stage 1 (`≥ 500` invoices) is sized to catch catastrophic failure modes fast (`≥ 1.5%` error rate); Stage 3 requires at least **`≥ 740` clean invoices** (zero errors) or **`≥ 1,200` invoices** (`≤ 0.15%` observed error rate) before auto-clearing real money.

---

## 5. Failure-Matrix Event Taxonomy (Matches `03_prd_and_strategy.md` & `/app` JSON Toggle)

Every event below is emitted verbatim by `/app` inside the Audit Log `View Event JSON` payload:

| Event Name | Trigger | Key Payload Fields |
|---|---|---|
| `onboarding_first_invoice_approved` | First bill approved post-onboarding | `invoice_id`, `amount_usd`, `threshold_usd` |
| `citation_bbox_clicked` | Reviewer clicks an extracted field to highlight its PDF region | `invoice_id`, `field_key`, `region_tag`, `bbox_coords` |
| `ocr_abstain_resolved` | Reviewer fills an unreadable OCR cell (`APX-2026-0842` Line 3) | `invoice_id`, `field_key`, `ai_value`, `human_value`, `reason_code` |
| `source_conflict_resolved` | Reviewer holds, rejects, or overrides `NSF-9914` | `invoice_id`, `conflict_type`, `variance_pct`, `duplicate_wire_ref` |
| `invoice_field_overridden` | Any extracted field or tax line edited with reason code | `invoice_id`, `field_key`, `ai_value`, `human_value`, `reason_code`, `vendor_rule_queued` |
| `high_value_gate_signed` | Manual sign-off above payout cap (`KST-2026-1190`) | `invoice_id`, `amount_usd`, `threshold_usd`, `policy_rule` |
| `extraction_timeout_8s` | `> 8s` fallback triggered (`manual_entry` or `skip_next`) | `invoice_id`, `elapsed_ms`, `fallback_choice`, `page_count` |
| `missing_po_encountered` | Invoice lacks a matching PO (`VLT-2026-0091`) | `invoice_id`, `vendor`, `amount_usd`, `po_check_status` |
| `post_approval_reconciliation_mismatch` | External reconciliation/audit event feeding Silent Error Rate | `invoice_id`, `delta_usd`, `mismatch_type`, `days_post_approval` |

```json
{
  "event_id": "evt-m4k9x-2b1",
  "timestamp_utc": "2026-12-30T08:42:05Z",
  "actor": "soumyadeb@harborview.io",
  "event_name": "invoice_field_overridden",
  "invoice_id": "APX-2026-0842",
  "field_key": "localTax",
  "ai_value": "180.00",
  "human_value": "108.00",
  "reason_code": "OCR misread",
  "policy_rule": "RESOLVE_TAX_VARIANCE",
  "vendor_rule_queued": true
}
```
