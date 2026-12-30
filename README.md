# LedgerCheck — Solving the Week-3 AI Trust Cliff

> **AntBox Product Intern Take-Home Assignment** · Target Persona: SMB Finance & Ops Managers · Constraint: 1 AI Engineer + 1 Full-Stack Engineer × 1 four-week sprint

**Live Prototype:** https://app-bice-eta-k59vexwy1z.vercel.app/  
*(Zero login required. Includes a slim Eval Flows bar at the top for 90-second review across all four flows, plus keyboard triage shortcuts `J`/`K`/`A`/`H`/`Esc`/`?`.)*

---

## The Problem

Beta users adopt our AI workflow copilot in Week 1, then **68% churn by Week 3**. Three root causes drive the cliff:

1. **Trust collapses after one confident mistake** (wrong tax amount, guessed quantity, or duplicate wire).
2. **Nobody knows when to check** — opaque `%` scores and chatty advice push operators to re-audit every line manually.
3. **Day-1 setup stalls value** — ERP OAuth walls block the first real invoice.

**LedgerCheck** isolates AP invoice review into a 3-layer pipeline: **Probabilistic OCR** (extracts tokens + bounding boxes, abstains `< 0.85`), **Deterministic Code** (recomputes line math, tax %, PO cap variance, and `dup_hash` in `< 20ms`), and **Hard Policy Gates** (code-enforced blocks and sign-offs).

---

## Table of Contents

| # | Deliverable | Status | Summary |
|---|---|---|---|
| **01** | [01_user_research.md](./01_user_research.md) | Template ready (`[TODO]` for real interviews) | Structured interview notes, verbatim quotes, pain points, and Assumptions Invalidated table |
| **02** | [02_competitive_teardown.md](./02_competitive_teardown.md) | Complete | ChatGPT vs. Notion AI tested on `APX-2026-0842` & `NSF-9914` with real `/assets` screenshots |
| **03** | [03_prd_and_strategy.md](./03_prd_and_strategy.md) | Complete | Target segment, JTBD, 4-week sprint scope & eng split, Anti-Roadmap, exact 6-row Failure Matrix |
| **04** | [Live Prototype](https://app-bice-eta-k59vexwy1z.vercel.app/) ([`app/`](./app/)) | Live on Vercel | High-craft editorial ledger React + Vite + TS prototype synced to Part B bills |
| **05** | [05_metrics_and_experiment.md](./05_metrics_and_experiment.md) | Complete | Instrumented event metrics, Shadow Mode ship-or-kill gate, 3-stage rollout & exact power math |

---

## Prototype Highlights (`/app`)

- **Unified with Part B Teardown:** Contains the exact 5 bills referenced in `02_competitive_teardown.md` and `03_prd_and_strategy.md`:
  - `BRL-2026-3104` — *Brightline Print Co.* (`$640.00`, PO-4790) · 4/4 pass + region coordinate highlights
  - `APX-2026-0842` — *Apex Packaging Supplies Pvt Ltd* (`$1,488.00` stated vs `$1,416.00` expected) · smudged Line 3 qty left **blank** + `+$72.00` Local Tax overcharge
  - `NSF-9914` — *Northstar Freight & Logistics* (`$5,300.00`, PO-4910) · `+$1,600.00 (+43.2%)` PO variance, duplicate wire collision `NSF-9880`, unindexed `$1,400.00` rush fee
  - `KST-2026-1190` — *Kestrel Cloud Infrastructure* (`$1,850.00`, PO-4885) · 4/4 pass, locked behind `$1,000.00` manual sign-off gate
  - `VLT-2026-0091` — *Veltro Office Catering* (`$420.00`, No PO) · `Unmatched Context` fallback with 1-click PO dropdown or Non-PO approval
- **Product-Engineer Touches:**
  - Collapsible 3-layer **Pipeline Trace Drawer** (`Layout OCR · Deterministic Rules · Policy Gate`)
  - Progressive **`>8s Slow PDF` Simulation** (`0ms` PDF render → `1.2s` headers → `8s` non-blocking manual 3-field fallback)
  - Immutable **Audit Log with `View Event JSON` toggle** showing exact telemetry payloads persisted in `localStorage`
  - **Keyboard-first triage:** `J`/`K` next/prev, `A` approve (shakes when blocked), `H` hold, `Esc` close, `?` shortcuts legend

---

## Local Run Instructions

```bash
cd app
npm install
npm run dev
```

To verify the production build:

```bash
cd app
npm run build
npm run preview
```

### Vercel Deployment

- **Root Directory:** `app`
- **Framework Preset:** `Vite`
- **Build Command:** `npm run build` · **Output Directory:** `dist`
- SPA rewrites configured in [app/vercel.json](./app/vercel.json).
