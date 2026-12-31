# LedgerCheck — Solving the Week-3 AI Trust Cliff

> **AntBox Product Intern Take-Home Assignment** · Target Persona: SMB Finance & Ops Managers · Constraint: 1 AI Engineer + 1 Full-Stack Engineer × 1 four-week sprint

**Live Prototype:** https://app-bice-eta-k59vexwy1z.vercel.app/  
*(No login required. Top toolbar jumps straight to every flow; keyboard triage uses `J`/`K`/`A`/`H`/`Esc`/`?`.)*

---

## Summary

Beta teams adopt our AI workflow copilot in Week 1, then **68% churn by Week 3** because one quiet mistake breaks trust, opaque `%` scores force manual rechecking, and Day-1 setup stalls value. **LedgerCheck** fixes this by splitting AP invoice review into three strict layers: probabilistic OCR (bounding boxes, abstains below `0.85`), deterministic code (math, tax %, PO cap variance, and `dup_hash` in `<20ms`), and hard code-enforced policy gates.

---

## Table of Contents

| # | Deliverable | Status | What It Proves |
|---|---|---|---|
| **01** | [01_user_research.md](./01_user_research.md) | Complete | `n = 15` survey + 2 async interviews (`P1`, `P2`) proving why 86.7% reject `"92% confident"` badges and 3 invalidated assumptions |
| **02** | [02_competitive_teardown.md](./02_competitive_teardown.md) | Complete | ChatGPT vs. Notion AI tested on `APX-2026-0842` & `NSF-9914` with 4 valid annotated screenshots |
| **03** | [03_prd_and_strategy.md](./03_prd_and_strategy.md) | Complete | Segment + JTBD, 3-feature 4-week sprint plan (1 AI + 1 FS eng), 4 Anti-Roadmap cuts, and 6-row AI Failure Matrix |
| **05** | [05_metrics_and_experiment.md](./05_metrics_and_experiment.md) | Complete | Instrumented event metrics, Shadow Mode ship-or-kill gate, 3-stage rollout, and exact sample-size math |
| **App** | [Live Prototype](https://app-bice-eta-k59vexwy1z.vercel.app/) ([`app/`](./app/)) | Live on Vercel | Clickable React + Vite + TS prototype synced word-for-word to `02` and `03` |

*(Part 04 `04_usability_and_iteration.md` is an optional Stretch item and was intentionally omitted rather than fabricated.)*

---

## 90-Second Reviewer Walkthrough

1. **Click `1. Day-1 Onboarding (<2m)`** → Leave cap at `$1,000` (or edit it) and click **`Run Pipeline & Review`** to watch the 3-layer trace land on `BRL-2026-3104`.
2. **Click `2. Clean + Citations`** → Hover or click any right-pane field on `BRL-2026-3104` (`$640.00`) to highlight its exact `(x, y, w, h)` region on the bill, expand the `Pipeline:` trace bar, then press **`A`** (or click **`Approve & Queue Wire`**).
3. **Open `3. Exceptions & Gates`** → Check `APX-2026-0842` (blank smudged Line 3 qty + `+$72` Local Tax error), `NSF-9914` (`+$1,600` PO conflict + `NSF-9880` duplicate wire), `KST-2026-1190` (`$1,850` policy gate), `VLT-2026-0091` (missing PO fallback), and `Simulate >8s Slow PDF`.
4. **Click `4. Audit Log & Telemetry`** → Click **`View Event JSON`** on any row to inspect the live telemetry payload powering `05_metrics_and_experiment.md`, then click **`Reset Demo`** to verify clean `localStorage` reset.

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
