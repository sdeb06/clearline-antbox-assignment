# 02 — Competitive Teardown

> **Status:** `[TODO: TEST 2 REAL TOOLS, CAPTURE SCREENSHOTS IN /assets, AND FILL IN OBSERVATIONS]`  
> *Note: This file is intentionally a structured template. No competitor screenshots or test results have been fabricated.*

---

## 1. Test Protocol

To make the comparison fair and reproducible, test **two real AP / invoice automation tools** on the **exact same two vendor invoice tasks**.

- **Suggested Tools to Pick 2 From:** Ramp Bill Pay, Brex AP, Bill.com, Stampli, Dext, Zoho Books AP, QuickBooks Bill Capture, or Nanonets.
- **Standardized Test Invoices:**
  - **Task A (Clean Invoice):** Clear digital PDF invoice that matches an existing PO under `$1,000` (time to first completed extraction/review + click count).
  - **Task B (Messy / Exception Invoice):** Either a slightly smudged/cropped freight scan OR an invoice whose total exceeds the PO amount by ~15% (how the tool flags uncertainty, prevents blind approval, and records overrides).

---

## 2. Competitor 1: `[TODO: TOOL NAME, e.g., Ramp / Dext / Zoho Books]`

- **URL / Tier Tested:** `[TODO: Free trial / sandbox / demo environment]`
- **Date Tested:** `[TODO: YYYY-MM-DD]`
- **Day-1 Setup Friction (Before First Invoice):** `[TODO: Number of steps, OAuth walls, mandatory fields, minutes elapsed]`

### Task A — Clean Digital Invoice (PO-Matched, < $1,000)
- **Time to First Parsed Result:** `[TODO: mm:ss]`
- **Clicks to Approve:** `[TODO: count]`
- **Did it show exact source location on the PDF?** `[TODO: Yes / No / Partial — describe]`
- **What Worked Well:** `[TODO]`
- **Where It Created Friction:** `[TODO]`

![Competitor 1 — Task A upload and extraction](./assets/comp1_task1_upload.png)
*`[TODO: Save real screenshot as /assets/comp1_task1_upload.png]`*

### Task B — Messy / Exception Invoice (Blurry Field or PO Mismatch)
- **How the Tool Signaled Risk:** `[TODO: Did it show an opaque %, a vague badge, inline box, or nothing?]`
- **Did It Block Blind Approval?** `[TODO: Yes / No — describe]`
- **Override / Audit Experience:** `[TODO: Could you pick a reason? Is the change logged with actor + timestamp?]`
- **Biggest Trust Gap Observed:** `[TODO]`

![Competitor 1 — primary friction moment](./assets/comp1_friction.png)
*`[TODO: Save real screenshot of the exact friction or failure moment as /assets/comp1_friction.png]`*

![Competitor 1 — exception handling](./assets/comp1_task2_exception.png)
*`[TODO: Save real screenshot as /assets/comp1_task2_exception.png]`*

---

## 3. Competitor 2: `[TODO: TOOL NAME]`

- **URL / Tier Tested:** `[TODO]`
- **Date Tested:** `[TODO: YYYY-MM-DD]`
- **Day-1 Setup Friction (Before First Invoice):** `[TODO: Number of steps, OAuth walls, mandatory fields, minutes elapsed]`

### Task A — Clean Digital Invoice (PO-Matched, < $1,000)
- **Time to First Parsed Result:** `[TODO: mm:ss]`
- **Clicks to Approve:** `[TODO: count]`
- **Did it show exact source location on the PDF?** `[TODO: Yes / No / Partial — describe]`
- **What Worked Well:** `[TODO]`
- **Where It Created Friction:** `[TODO]`

![Competitor 2 — Task A upload and extraction](./assets/comp2_task1_upload.png)
*`[TODO: Save real screenshot as /assets/comp2_task1_upload.png]`*

### Task B — Messy / Exception Invoice (Blurry Field or PO Mismatch)
- **How the Tool Signaled Risk:** `[TODO]`
- **Did It Block Blind Approval?** `[TODO: Yes / No — describe]`
- **Override / Audit Experience:** `[TODO]`
- **Biggest Trust Gap Observed:** `[TODO]`

![Competitor 2 — primary friction moment](./assets/comp2_friction.png)
*`[TODO: Save real screenshot as /assets/comp2_friction.png]`*

![Competitor 2 — exception handling](./assets/comp2_task2_exception.png)
*`[TODO: Save real screenshot as /assets/comp2_task2_exception.png]`*

---

## 4. Head-to-Head Summary Matrix

| Dimension | Competitor 1: `[TODO]` | Competitor 2: `[TODO]` | LedgerCheck (Our Bet) |
|---|---|---|---|
| Time from signup to 1st parsed invoice | `[TODO]` | `[TODO]` | < 2 min (no ERP OAuth wall) |
| Confidence display | `[TODO]` | `[TODO]` | Pass/fail checks + clickable bounding boxes |
| Blurry/unreadable field behavior | `[TODO]` | `[TODO]` | Left blank & editable; blocks approve |
| PO / amount conflict UI | `[TODO]` | `[TODO]` | Side-by-side variance diff + structured actions |
| High-value payout gate | `[TODO]` | `[TODO]` | Mandatory sign-off above user-set threshold |
| Override reason -> feedback loop | `[TODO]` | `[TODO]` | Structured reason chip → audit log + vendor rule |

---

## 5. Three Concrete Opportunities to Steal / Avoid

1. **Steal:** `[TODO: One genuinely sharp interaction pattern from Competitor 1 or 2]`
2. **Avoid:** `[TODO: One trust-breaking or slow pattern to explicitly cut]`
3. **Differentiate:** `[TODO: The single workflow wedge LedgerCheck wins for 15–150 person SMB finance teams]`
