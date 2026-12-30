# LedgerCheck — Solving the Week-3 AI Trust Cliff

> **AntBox Product Intern Take-Home Assignment** · Target Persona: SMB Finance & Ops Managers · Constraint: 1 AI Engineer + 1 Full-Stack Engineer × 1 four-week sprint

**Live Prototype:** `[TODO: PASTE VERCEL DEPLOYMENT URL HERE]`  
*(Zero login required. Includes a dismissible Reviewer Flow Bar at the top to jump directly across all four required flows.)*

---

## The Problem

Beta users adopt our AI workflow copilot in Week 1, then **68% churn by Week 3**. Three failures drive the cliff:

1. **One confident mistake destroys trust.** A wrong invoice total or duplicate payout burns hours of cleanup and political capital.
2. **Nobody knows when to check.** Opaque confidence percentages tell operators nothing, so they re-audit every invoice and lose the time savings.
3. **Day-1 setup stalls value.** Too much manual ERP configuration stands between signup and the first real completed invoice.

**LedgerCheck** narrows the product to one high-stakes loop — reviewing and approving vendor invoices — with grounded bounding-box citations, deterministic PO/tax/duplicate checks, explicit override reasons, and hard payout gates.

---

## Table of Contents

| # | Deliverable | Status | Summary |
|---|---|---|---|
| **01** | [01_user_research.md](./01_user_research.md) | Template ready (`[TODO]` for real interviews) | Structured interview notes, verbatim quotes, pain points, and Assumptions Invalidated table |
| **02** | [02_competitive_teardown.md](./02_competitive_teardown.md) | Template ready (`[TODO]` for real screenshots) | 2 tools × 2 real invoice tasks with friction logs and `/assets` screenshot embeds |
| **03** | [03_prd_and_strategy.md](./03_prd_and_strategy.md) | Draft complete | Target segment, JTBD, 4-week sprint scope & eng split, Anti-Roadmap, 6-row AI Failure Matrix |
| **04** | [app/](./app/) (Live Prototype) | Built & ready for Vercel | Clickable React + Vite + TypeScript + Tailwind prototype covering all 4 flows + localStorage audit log |
| **05** | [05_metrics_and_experiment.md](./05_metrics_and_experiment.md) | Draft complete | North Star, activation, retention, AI guardrails, ship-or-kill rule, staged rollout & sample-size math |

---

## Repository Structure

```text
.
├── README.md
├── 01_user_research.md          # Interview & survey template (no invented data)
├── 02_competitive_teardown.md   # Teardown template (no invented screenshots)
├── 03_prd_and_strategy.md       # PRD, 4-week sprint scope, Anti-Roadmap, Failure Matrix
├── 05_metrics_and_experiment.md # Metrics, ship-or-kill criteria, staged rollout math
├── assets/                      # Place real competitor screenshots here
│   └── .gitkeep
└── app/                         # Clickable LedgerCheck prototype (Vercel-ready)
    ├── index.html
    ├── package.json
    ├── vercel.json
    └── src/
```

---

## Running the Prototype Locally

Requires Node.js 18+ and npm.

```bash
cd app
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

To verify the production build:

```bash
cd app
npm run build
npm run preview
```

### Deploying to Vercel

1. Import this repository in Vercel.
2. Set **Root Directory** to `app`.
3. Keep defaults: Framework Preset = **Vite**, Build Command = `npm run build`, Output Directory = `dist`.
4. `app/vercel.json` handles SPA routing automatically. No environment variables or login configuration needed.

---

## What's Inside the Prototype (`/app`)

- **Flow 1 — Day-1 Onboarding (< 2 min to first value):** Set one editable payout guard rail (default `$1,000`), pick a realistic sample invoice (or simulate a file drop), watch a 1.5s staged extraction trace, and land straight on a grounded review workspace.
- **Flow 2 — High-Confidence Review with Inline Evidence:** Split-screen scanned invoice + extracted fields. Clicking or hovering any field highlights its exact bounding box on the invoice document with a citation callout. One-click approval updates live trust stats.
- **Flow 3 — Exceptions & Hard Gates:**
  - *Low-confidence scan:* Smudged freight bill total stays blank and editable; approval is blocked until confirmed.
  - *Source conflict:* Invoice bills `$2,450` vs PO #4910 `$2,100` (`+$350` variance) with side-by-side diff and structured actions.
  - *High-stakes payout:* Clean invoice above the `$1,000` threshold still requires explicit human sign-off and reason.
  - *Missing PO fallback:* Toggleable/queued case showing graceful degradation when no PO exists in records.
- **Flow 4 — Override Loop & Immutable Audit Log:** Every edit, override (with structured reason chips), hold, rejection, or approval appends a timestamped audit entry, updates live calibration metrics, queues vendor rules, and persists across reloads in `localStorage`.
