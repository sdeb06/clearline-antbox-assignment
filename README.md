# LedgerCheck

AntBox Product Intern Take-Home Assignment. Built around SMB finance & ops managers under the given constraint: 1 AI engineer + 1 full-stack engineer, one 4-week sprint.

**Live prototype:** https://app-bice-eta-k59vexwy1z.vercel.app/  
No login required. The top toolbar jumps directly to each flow, and keyboard triage works with `J` / `K` / `A` / `H` / `Esc` / `?`.

## Why I built it this way

Beta teams try the AI copilot in Week 1, then 68% churn by Week 3. Usually it comes down to three things: one quiet mistake breaks trust, opaque `%` confidence scores force people to re-check every bill anyway, and heavy Day-1 setup stalls first value.

To fix that, I split AP invoice review into three separate layers:

1. **Probabilistic OCR** pulls text and bounding boxes, and leaves a field blank whenever confidence drops below `0.85` instead of guessing.
2. **Deterministic code** handles math, tax %, PO cap variance, and duplicate-wire hashing (`dup_hash`) in under `20ms`. No LLM involved.
3. **Hard policy gates** block 1-click approval in code whenever OCR abstains, a check fails, or a payout crosses the team's cap (`$1,000` default).

## What's in this repo

| # | File | Status | Covers |
|---|---|---|---|
| **01** | [01_user_research.md](./01_user_research.md) | Complete | `n = 15` survey + 2 async interviews (`P1`, `P2`), why 86.7% reject `"92% confident"` badges, and 3 invalidated assumptions |
| **02** | [02_competitive_teardown.md](./02_competitive_teardown.md) | Complete | ChatGPT vs. Notion AI tested on `APX-2026-0842` and `NSF-9914`, with 4 annotated screenshots |
| **03** | [03_prd_and_strategy.md](./03_prd_and_strategy.md) | Complete | Target segment + JTBD, 3-feature 4-week sprint plan, 4 Anti-Roadmap cuts, and 6-row AI Failure Matrix |
| **05** | [05_metrics_and_experiment.md](./05_metrics_and_experiment.md) | Complete | Instrumented event metrics, Shadow Mode ship/kill gate, 3-stage rollout, and sample-size math |
| **App** | [Live Prototype](https://app-bice-eta-k59vexwy1z.vercel.app/) ([`app/`](./app/)) | Live on Vercel | React + Vite + TS prototype using the same 5 bills and failure copy as `02` and `03` |

I skipped optional Part 04 (`04_usability_and_iteration.md`) since I didn't get to run live usability sessions before submitting and didn't want to make up numbers.

## 90-second walkthrough

1. Click **`1. Day-1 Onboarding (<2m)`**, keep the cap at `$1,000` (or change it), and click **`Run Pipeline & Review`** to land on `BRL-2026-3104`.
2. Click **`2. Clean + Citations`**. Hover or click any field on the right side of `BRL-2026-3104` (`$640.00`) to highlight its `(x, y, w, h)` box on the bill. Expand the `Pipeline:` bar to see all three layers, then press **`A`** (or click **`Approve & Queue Wire`**).
3. Open **`3. Exceptions & Gates`** to check the edge cases:
   - `APX-2026-0842` — blurred Line 3 qty left blank + `+$72` Local Tax overcharge
   - `NSF-9914` — `+$1,600` PO conflict + `NSF-9880` duplicate wire
   - `KST-2026-1190` — `$1,850` bill locked behind the manual sign-off gate
   - `VLT-2026-0091` — missing PO fallback
   - `Simulate >8s Slow PDF` — non-blocking amber banner after 8 seconds
4. Click **`4. Audit Log & Telemetry`** and open **`View Event JSON`** on any row to see the logged payload backing `05_metrics_and_experiment.md`. Hit **`Reset Demo`** to reset `localStorage`.

## Bills included in `/app`

These are the same 5 invoices referenced across `02_competitive_teardown.md` and `03_prd_and_strategy.md`:

- `BRL-2026-3104` (Brightline Print Co., `$640.00`, `PO-4790`) — clean 4/4 pass with region highlights
- `APX-2026-0842` (Apex Packaging Supplies Pvt Ltd, `$1,488.00` stated vs `$1,416.00` expected) — smudged Line 3 qty left blank + `+$72.00` Local Tax error
- `NSF-9914` (Northstar Freight & Logistics, `$5,300.00`, `PO-4910`) — `+$1,600.00 (+43.2%)` PO variance, duplicate wire `NSF-9880`, unindexed `$1,400.00` rush fee
- `KST-2026-1190` (Kestrel Cloud Infrastructure, `$1,850.00`, `PO-4885`) — 4/4 pass, still locked behind the `$1,000.00` manual sign-off gate
- `VLT-2026-0091` (Veltro Office Catering, `$420.00`, No PO) — `Unmatched Context` state with PO link dropdown or Non-PO approval

A few smaller details in the prototype:
- Collapsible 3-layer pipeline trace drawer (`Layout OCR`, `Deterministic Rules`, `Policy Gate`)
- Progressive `>8s` slow-PDF mode (`0ms` PDF render, `1.2s` header checks, `8s` manual 3-field fallback)
- Audit Log with raw `View Event JSON` toggles persisted in `localStorage`
- Keyboard shortcuts: `J`/`K` next/prev, `A` approve (shakes when blocked), `H` hold, `Esc` close, `?` shortcuts legend

## Running locally

```bash
cd app
npm install
npm run dev
```

For a production build check:

```bash
cd app
npm run build
npm run preview
```

### Deployment (Vercel)

- Root Directory: `app`
- Framework Preset: `Vite`
- Build Command: `npm run build`
- Output Directory: `dist`
- SPA rewrites are in [app/vercel.json](./app/vercel.json)
