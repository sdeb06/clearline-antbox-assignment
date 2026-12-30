# 05 — Metrics, Ship-or-Kill Criteria & Staged Rollout

**Product:** LedgerCheck (Vendor Invoice Review & Approval Copilot)  
**Context:** Beta baseline shows **68% churn by Week 3** (32% active retention). Every metric below is paired with an explicit baseline, target, ceiling/floor, measurement window, and decision rule.

---

## 1. Core Metrics Table

> **Note on baselines:** The **32% Week-3/4 retention** baseline comes directly from the brief (68% churn by Week 3). All other baselines marked `[Assumed Beta Baseline]` should be verified against actual beta telemetry before launch.

| Category | Metric | Exact Definition | Baseline | Target | Healthy Band / Hard Guardrail | Measurement Window |
|---|---|---|---|---|---|---|
| **North Star** | **Weekly Verified Invoices Cleared Without Full Re-Audit (per Active Team)** | Count of invoices approved in a week where the operator did *not* manually open/edit every extracted field (only spot-checked flagged items or used one-click approve on 3/3-verified bills). | `18 / team / wk` `[Assumed Beta Baseline]` | `45+ / team / wk` (≥ 2.5× lift) | Track alongside Silent Error Rate so speed never comes from blind clicks. | Rolling 7-day average, measured in Weeks 2–4 post-signup. |
| **Activation** | **15-Minute First Verified Approval Rate** | % of newly created workspaces that pick 1 guard rail, parse a real or sample invoice, inspect evidence, and record 1 approval or hold within 15 minutes of signup. | `25%` `[Assumed Beta Baseline — ERP setup wall]` | `≥ 55%` (stretch: `65%`) | Alert if median time-to-first-value exceeds `3 min` or sample-drop abandonment > `30%`. | First 15 minutes after workspace creation; reviewed weekly. |
| **Retention** | **Week-4 Active Team Retention** | % of activated teams that process **≥ 10 vendor invoices** during calendar Week 4 after signup. | `32%` *(from brief: 68% churn)* | `≥ 60%` *(powered to detect ≥ +20 pp shift to 52%)* | Investigate immediately if Week-2→Week-3 drop exceeds `15 pp`. | Cohort tracked Day 0 → Day 28 (full 4-week window). |
| **AI Guardrail #1** | **Human Override Rate** | % of AI-extracted summary fields (or proposed statuses) edited or overridden by a human reviewer before approval. | `35%` `[Assumed Beta Baseline]` | `8% – 18%` | **Healthy band: `5%–20%`.** Floor alert `< 2%` (signals rubber-stamping / blind trust). Ceiling kill-switch `> 25%` (signals weak extraction or noisy conflict rules). | Daily rolling 7-day window; segmented by vendor & scan quality. |
| **AI Guardrail #2** | **Silent Error Rate** | % of approved invoices where a material error (wrong total `> $1`, wrong vendor, wrong PO, or duplicate payout) slipped past AI checks *without* a warning flag and was caught later in month-end reconciliation, vendor dispute, or random audit. | `1.8%` `[Assumed Beta Baseline]` | `< 0.3%` | **Hard ceiling: `< 0.5%`.** Immediate freeze/rollback to human-only review if **any** duplicate payout or `≥ 2` material errors occur in a 500-invoice window. | Continuous + mandatory 10% random audit sample + month-end reconciliation close. |

### Why two-sided guardrails on Override Rate?
An override rate of **0%** in B2B finance is usually a *bad* sign — it means operators stopped paying attention and started clicking Approve blindly. A healthy `5%–20%` band confirms the AI catches most routine fields cleanly while humans actively step in on genuine edge cases.

---

## 2. Ship-or-Kill Rule: Shadow Mode → Assisted Review

Before letting real SMB teams rely on LedgerCheck checks to approve weekly AP batches, we run a **14-day Shadow Mode** gate.

- **Setup:** The AI pipeline parses invoices, flags unreadable regions, checks PO/math/duplicates, and logs proposed decisions *in the background*. Reviewers still complete their existing AP workflow (or full-verification checklist) without seeing AI "Verified" shortcuts.
- **Decision Window:** **14 calendar days** (covers 2 weekly AP runs per beta team).
- **Minimum Sample Volume:** **≥ 500 invoices** across at least **10 distinct SMB accounts** (with at least 100 messy/scanned PDFs and 50 PO-bearing invoices to stress-test edge cases).

### Explicit Pass / Pause / Kill Thresholds

| Metric | **SHIP** (Advance to Assisted Review) | **PAUSE & FIX** (Hold 1 more week) | **KILL / ROLLBACK** (Do not expose to users) |
|---|---|---|---|
| **Silent Error Rate** *(material error with no warning flag)* | `≤ 0.4%` (0–2 errors in 500, *zero* undetected duplicates) | `0.41% – 1.0%` | **`> 1.0%` OR any undetected duplicate payout** |
| **Field Extraction Recall on Summary Fields** *(Vendor, Inv #, Total, Tax)* | `≥ 96.0%` exact match (when *not* abstained) | `92.0% – 95.9%` | `< 92.0%` |
| **Abstention Discipline on Blurry Scans** | `≥ 95%` of unreadable totals left blank rather than guessed | `85% – 94.9%` | `< 85%` (system guesses on unreadable totals) |
| **PO Conflict Catch Rate** | `100%` of variances `> $1.00` flagged in diff view | `95% – 99%` | `< 95%` |
| **P95 Latency** | `< 8.0 seconds` (manual fallback fires at 8s) | `8.0s – 12.0s` | `> 12.0s` on `> 10%` of single-page invoices |

**One-line Ship-or-Kill Rule:**
> *Ship from Shadow Mode to Assisted Review on Day 15 **only if** across ≥ 500 invoices (≥ 10 teams) Silent Error Rate is ≤ 0.4%, zero duplicate payouts slip through unflagged, abstention discipline on unreadable scans is ≥ 95%, and P95 latency is < 8.0s. If any kill criterion trips, halt promotion and fix the root failure mode before re-running the 14-day clock.*

---

## 3. Staged Rollout Plan (3 Stages)

```text
Stage 1: Shadow Mode          Stage 2: Assisted Review          Stage 3: Selective Auto-Approve
(Days 1–14, >=500 invoices)   (Weeks 3–8, A/B vs baseline)      (Weeks 9+, opt-in, narrow cap)
AI runs silently; no UI       Bounding boxes + checks live;     Only clean, repeat-vendor, PO-
shortcuts shown to users.     human clicks every approval.      matched invoices <= $250 auto-clear.
```

### Stage 1 — Shadow Mode (Calibration Without User Risk)
- **Hypothesis:** *Our deterministic checks + abstention rules will catch ≥ 95% of planted/real errors and keep Silent Error Rate ≤ 0.4% before any user trusts a green badge.*
- **Exposure:** Internal shadow logging only; zero impact on user AP workflows.
- **Sample Requirement:** `≥ 500` invoices across `≥ 10` beta teams (see power note in Section 4).
- **Exit Gate:** Must meet every **SHIP** row in Section 2.

### Stage 2 — Assisted Review (Core 4-Week Sprint Product)
- **Hypothesis:** *Replacing opaque % badges with clickable bounding-box evidence, zero-setup onboarding, and hard payout gates will raise Week-4 active team retention from **32% to ≥ 52%** (target 60%+) and Activation from **25% to ≥ 50%** without pushing Silent Error Rate above `0.5%`.*
- **Exposure:** Controlled A/B test at the **workspace (team) level** (50% Control: legacy beta UX; 50% Treatment: LedgerCheck). All payouts still require explicit human approval.
- **Duration:** 6 weeks of enrollment + 4 weeks of follow-up per cohort (minimum 2 weeks for initial read on Activation and Override Rate; full 4-week window for Retention).
- **Guardrail Rollback:** Any workspace cohort showing Silent Error Rate `> 0.5%`, override spike `> 25%` for 5 straight days, or median approval time *slower* than control triggers automatic rollback and triage.

### Stage 3 — Selective Auto-Approve (Opt-In, Narrow Lane Only)
- **Eligible Invoices (ALL conditions must hold):**
  1. Workspace explicitly opts in after ≥ 60 approved invoices in Stage 2.
  2. Repeat vendor with **≥ 5 prior clean invoices** and **0 overrides** in last 90 days.
  3. Exact PO match (`$0.00` variance) + tax math verified + no duplicate.
  4. Total amount **≤ `$250`** (strictly below the team's `$1,000` high-stakes threshold).
  5. OCR quality clean on all 6 summary fields.
- **Hypothesis:** *Auto-clearing eligible repeat low-value invoices saves ≥ 35% of weekly review minutes while holding Silent Error Rate under `0.5%` (verified via mandatory 10% random audit sampling).*
- **Safety Net:** Daily summary digest ("4 invoices auto-cleared, $612.40 total — 1-click undo before payout batch closes") + automatic pause of auto-approve for any vendor the moment a single override or dispute occurs.

---

## 4. Sample Size & Statistical Power Math

All calculations use standard **two-sided z-tests** with significance level **α = 0.05** (`z = 1.960`) and statistical power **1 − β = 0.80** (`z = 0.842`), unless noted as one-sided for safety bounds.

Formula for two-proportion comparison per arm:

$$n = \frac{\left(z_{1-\alpha/2}\sqrt{2\bar{p}(1-\bar{p})} + z_{1-\beta}\sqrt{p_1(1-p_1) + p_2(1-p_2)}\right)^2}{(p_2 - p_1)^2}, \quad \bar{p} = \frac{p_1 + p_2}{2}$$

### Summary of Required Sample Sizes

| Experiment / Check | Metric & Baseline (`p₁`) | MDE / Target (`p₂`) | Test Type | Minimum Sample Required | Practical Feasibility |
|---|---|---|---|---|---|
| **Stage 2 Retention Read** | Week-4 Active Team Retention (`32%`) | `52%` (+20 pp MDE) | Two-sided, α=0.05, power=0.80 | **95 teams / arm** (**190 teams total**) | Standard for post-beta growth cohort. |
| **Stage 2 Retention (High-Lift Check)** | Week-4 Active Team Retention (`32%`) | `60%` (+28 pp target) | Two-sided, α=0.05, power=0.80 | **49 teams / arm** (**98 teams total**) | Achievable inside a focused SMB launch cohort. |
| **Stage 2 Activation Read** | 15-Min First Verified Approval (`25%`) | `50%` (+25 pp MDE) | Two-sided, α=0.05, power=0.80 | **58 teams / arm** (**116 teams total**) | Reads out within 1–2 weeks of enrollment. |
| **Stage 2 Override Rate Check** | Human Override Rate (`35%`) | `20%` (−15 pp) | Two-sided, α=0.05, power=0.80 | **138 invoices / arm** (**276 total**) | *Note:* Inflate by design effect (~2–3×) for team-level clustering → plan **≥ 400–800 invoices / arm**. |
| **Stage 1 Catastrophic Error Screen** | Rule out Silent Error Rate `≥ 1.5%` | True rate `0.3%` | One-sided, α=0.05, power=0.80 | **421 invoices** *(set floor at **500**)* | Hit in 14 days by 10 SMB teams × ~25–50 invoices/team. |
| **Stage 3 Strict `< 0.5%` Safety Proof** | Rule out Silent Error Rate `≥ 0.5%` | True rate `0.1%` | One-sided, α=0.05, power=0.80 | **1,272 audited invoices** *(Poisson bound: 0 errors in 600 = 0.50% upper bound; ≤ 2 errors in 1,300 = 0.48% upper bound)* | Run before enabling Stage 3 broadly. |

### Clustering Caveat (Why Team-Level Randomization Matters)
We randomize **by team (workspace)**, never by individual invoice. Two invoices from the same vendor or operator are correlated — mixing legacy and new UI inside one workspace also contaminates trust metrics. For invoice-level metrics (Override Rate, Silent Error Rate), report **cluster-robust confidence intervals** grouped by `workspace_id`.

---

## 5. Weekly Operating Ritual (How We Act on the Data)

1. **Every Monday (15 min):** Review Silent Error log, any high-stakes override notes, and top 3 vendors triggering conflicts.
2. **Audit Sampling:** Pull 10% random sample of clean auto-passed/one-click approvals each week for silent-error verification (especially crucial in Stage 3).
3. **Rule Promotion Review:** Only promote a queued vendor tolerance rule (e.g., *"Flag Apex Packaging variances > 2%"*) after **the operator confirms it** — never silently mutate historical policy.
