# 02 — Competitive Teardown

## 1. Test Protocol

To understand why SMB finance and ops teams hit the Week-3 AI Trust Cliff with tools they already have, I ran **two real tools** on the **exact same two vendor invoice tasks** on December 30, 2026.

- **Tools Tested:** ChatGPT (Free Web) and Notion AI (Workspace Sidebar) — the two AI workflows SMB ops teams most commonly hack together before adopting dedicated AP software.
- **Standardized Test Invoices (unhinted):**
  - **Task 1 — Messy Input + Tax Math Trap (`APX-2026-0842`):** A 3-line invoice from Apex Packaging Supplies (`PO-4821`) with an unreadable quantity on Line 3 (`?? boxes x $18.00 = $180.00`) and a Local Tax error (`$180.00` billed instead of 9% = `$108.00`, inflating the total from `$1,416.00` to `$1,488.00`).
  - **Task 2 — Multi-Source Conflict + Duplicate Wire + Policy Gate (`NSF-9914`):** A `$5,300` freight invoice from Northstar Freight & Logistics cross-checked against `PO-4910` (`$1,850`/shipment cap, max 2 shipments = `$3,700`; policy requires Finance Head sign-off for any variance >2% or payout >`$1,000`) and last week's payment log showing Shipment #1 (`$1,850`) was already wired under `NSF-9880`.

---

## 2. Competitor 1: ChatGPT (Free Web Workflow)

- **URL / Tier Tested:** `chatgpt.com` — Free Web Tier
- **Date Tested:** 2026-12-30
- **Day-1 Setup Friction (Before First Invoice):** Zero onboarding wall (~30 seconds to paste and run), but zero persistent state — the reviewer must manually gather and paste the PO, policy rules, prior payment log, and invoice text on every single bill.

### Task 1 — Unreadable Quantity & Tax Math Trap (`APX-2026-0842`)
- **Did it show exact source location on the bill?** No — flat text output with zero visual link back to the invoice.
- **What Worked Well:** Extracted all header fields cleanly, caught the `$72` Local Tax overcharge (`$180` billed vs. `$108` at 9%), computed the `$1,416` corrected total, and recommended holding payment.
- **Where Trust Broke:** On Line 3 (`?? boxes`), ChatGPT silently back-calculated `10 × $18.00 = $180`, stamped a green `✅` next to the `$1,200` subtotal, and concluded: *"The line items and subtotal check out."* Back-calculating quantity from a vendor's own billed total defeats AP verification — if only 8 boxes arrived at the warehouse, that green checkmark buries a shortage under false reassurance.

![ChatGPT Task 1 — Silent quantity assumption and false reassurance](./assets/comp1_chatgpt_task1_ocr.png)

### Task 2 — Conflicting PO, Duplicate Payment & Policy Gate (`NSF-9914`)
- **How the Tool Signaled Risk:** Plain markdown table + bold text (`Decision: HOLD / REJECT the $5,300 wire`). Caught the `$1,850` prior payment (`NSF-9880`), both `5.4%` (`$100`) shipment variances, the unapproved `$1,400` rush surcharge, and the Finance Head approval trigger.
- **Did It Block Blind Approval?** No — output is purely advisory prose inside a chat window.
- **Override / Audit Experience:** None. No Finance Head routing, no structured override reason, and no audit log tying `NSF-9914` to `NSF-9880`.
- **Biggest Trust Gap Observed:** Even when the LLM gets every number right, prose is not a guardrail. Having to manually paste 3 separate documents per bill and still re-verify every line destroys all time savings by Week 3.

![ChatGPT Task 2 — Advisory text only with no payout lock or audit log](./assets/comp1_chatgpt_task2_conflict.png)

---

## 3. Competitor 2: Notion AI (Workspace Sidebar Workflow)

- **URL / Tier Tested:** `notion.so` — Free Workspace with Notion AI Sidebar
- **Date Tested:** 2026-12-30
- **Day-1 Setup Friction (Before First Invoice):** Low to open a blank page, but high ongoing assembly friction — each bill had to be pasted into a dedicated page, and cross-document checks required pasting the PO, invoice, and payment log onto the same page.

### Task 1 — Unreadable Quantity & Tax Math Trap (`APX-2026-0842`)
- **Did it show exact source location on the bill?** Partial / weak — showed a tiny page-level citation icon referencing the entire page, not the specific `$180.00` tax line or `?? boxes` row.
- **What Worked Well:** Outperformed ChatGPT on extraction honesty. Preserved `?? boxes × $18.00 = $180.00` in the extracted table, explicitly noted that 10 boxes was only implied and not stated on the invoice, and caught the `$72` Local Tax mismatch (`$1,416` corrected total).
- **Where It Created Friction:**
  - **Sluggish on trivial input (`Worked for 8s`):** Took **8 seconds** just to read 10 lines of plain text. Across a weekly batch of 50+ multi-page PDFs, 8+ seconds per bill pushes ops managers back to manual scanning.
  - **Ephemeral sidebar handoff:** Actions are limited to Copy and Insert (`+`), and it ended by pushing PO-4821 matching and delivery verification back onto the human.

![Notion AI Task 1 — 8-second latency on 10 lines and manual PO handoff](./assets/comp2_notion_task1_ocr.png)

### Task 2 — Conflicting PO, Duplicate Payment & Policy Gate (`NSF-9914`)
- **How the Tool Signaled Risk:** Bold sidebar warning (`No—do not approve the $5,300 wire yet`) with bullets flagging the `$1,850` duplicate wire, the `43.2%` PO overrun (`$1,600` above `$3,700`), the `$1,400` unapproved surcharge, and Finance Head sign-off. Sensibly noted that the `$3,450` arithmetic balance is *"not an approved payment amount."*
- **Did It Block Blind Approval?** No — the Notion page on the left remained untouched plain text with no status change or payout lock.
- **Override / Audit Experience:** None. No structured override reason, no approval routing, and no persistent vendor rule learned for next week.
- **Biggest Trust Gap Observed:** High manual context tax (pasting 3 documents onto 1 page) paired with page-level-only citations and zero stateful enforcement.

![Notion AI Task 2 — Manual 3-document assembly and page-level citation only](./assets/comp2_notion_task2_conflict.png)

---

## 4. Head-to-Head Summary Matrix

| Dimension | Competitor 1: ChatGPT (Web) | Competitor 2: Notion AI (Sidebar) | LedgerCheck (Our Bet) |
|---|---|---|---|
| Time from signup to 1st parsed invoice | ~30 sec, but repeats manual context paste on every bill | ~2 min per bill (page creation + 8s processing on 10 lines) | < 2 min (no ERP OAuth wall; remembers POs & rules) |
| Confidence display | Green `✅` / red `❌` emojis; no source highlight | Page-level citation icon only; no line highlight | Deterministic pass/fail checks + clickable bounding boxes |
| Blurry/unreadable field behavior | Silently back-calculated `10 boxes` and marked subtotal `✅` | Preserved `?? boxes` honestly, stayed advisory text | Left blank & editable; blocks approve until confirmed |
| PO / amount conflict UI | Flat prose/table; requires pasting PO + log manually | Bulleted sidebar prose; requires 3 docs on 1 page | Side-by-side variance diff + structured Hold/Override actions |
| High-value payout gate | Text warning only — zero hard stop | Text warning only — zero hard stop | Mandatory human sign-off gate above user-set threshold |
| Override reason -> feedback loop | None | None (Copy / `+` insert only) | Structured reason chip -> immutable audit log + vendor rule |

---

## 5. Three Concrete Opportunities to Steal / Avoid

1. **Steal:** Notion AI's honest refusal to backfill missing quantities (`?? boxes`) and its explicit warning that an arithmetic remainder (`$3,450`) is *"not an approved payment amount."* LedgerCheck adopts this exact *abstain-first* posture whenever source data is missing or disputed.
2. **Avoid:** ChatGPT's false-reassurance checkmarks (`✅` on a back-calculated line item) and Notion AI's `8s` blocking wait on trivial input. Never guess unreadable numbers to look helpful, and always run fast deterministic math/PO checks before slow LLM calls so users aren't staring at a spinner.
3. **Differentiate:** **Stateful proof over chat advice.** Both tools already get the arithmetic right — they still fail the Week-3 Trust Cliff because plain text doesn't highlight exact invoice lines, lock payouts above `$1,000`, or log override reasons. LedgerCheck wins 15–150 person SMB finance teams by anchoring every extracted field to a clickable bounding box on the bill and turning policy checks into hard, auditable workflow gates.