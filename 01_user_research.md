# 01 — User Research & Problem Validation

## 1. Methodology & Sample
- **Approach:** Mixed-method validation conducted Dec 30–31, 2026 combining **15 quantitative survey responses** (Google Forms) and **2 async qualitative interviews** (WhatsApp).
- **Participant Profile (Anonymized, `n = 15` survey + `2` interviews):**
  - Small business / agency / freelance billing: **5 / 15 (33.3%)**
  - Startup / internship / office admin & invoices: **5 / 15 (33.3%)**
  - College club / fest / society budgets & vendor bills: **4 / 15 (26.7%)**
  - Placement / event coordination sheets & approvals: **1 / 15 (6.7%)**
- **Monthly Volume Handled:** `1–5` bills (**5**), `6–15` bills (**4**), `16–40` bills (**4**), `40+` bills (**2**).
- **Research Goal:** Validate *why* reviewers hit the Week-3 AI Trust Cliff — specifically measuring reaction to opaque `"92% confident"` badges, behavior after a single Week-2 error, Day-1 setup tolerance, and auto-approval ceilings.

---

## 2. Quantitative Findings (`n = 15` Survey Responses)

### A. The Checking Paradox — Reaction to `"92% Confident"`
| Reviewer Action on a `"92% Confident"` Bill | Count (`n = 15`) | Share |
| :--- | :---: | :---: |
| **Still open and check the original bill myself** | 8 | **53.3%** |
| **Approve quickly *only if* it highlights the exact source line** | 5 | **33.3%** |
| Click approve right away | 2 | 13.3% |

- **Core Takeaway:** **13 / 15 (86.7%)** refuse to blindly approve on a `"92% confident"` score alone. However, **5 / 15 (33.3%)** said they would approve quickly *only if* the UI highlights the exact line on the source document — directly validating clickable bounding-box citations over percentage meters.

### B. Day-1 Setup Tolerance
| Maximum Day-1 Setup Time Tolerated | Count (`n = 15`) | Share |
| :--- | :---: | :---: |
| `30+ minutes if it saves time later` | 7 | **46.7%** |
| `10–30 minutes` | 4 | **26.7%** |
| `3–10 minutes` | 3 | 20.0% |
| `Under 3 minutes` | 1 | 6.7% |

### C. Auto-Approval Ceiling
| Amount Allowed for AI Auto-Approval | Count (`n = 15`) | Share |
| :--- | :---: | :---: |
| **Never — I always want the final click** | 7 | **46.7%** |
| **Yes, under ₹500–₹1,000 for repeat vendors** | 5 | **33.3%** |
| Yes, under ₹5,000 if it matches a quote/PO | 3 | 20.0% |

- **Core Takeaway:** **12 / 15 (80.0%)** either reject auto-approval outright or restrict it to small repeat-vendor bills (₹500–₹1,000).
- **Currency Note (INR → USD):** Survey respondents operated in INR; prototype thresholds use the brief's `$1,000` USD cap with the same relative policy logic (no blind auto-pay on high-value or first-time vendor bills).

### D. Primary Pain Points & Week-2 Error Reactions (Verbatim Survey Free-Text)
- **Top bottlenecks reported:** Cross-checking amounts against quotes/POs, reading blurry/cropped WhatsApp or PDF bills, and catching duplicate entries or GST/tax mismatches.
- **What respondents do after ONE confident AI error in Week 2:**
  - **Revert to manual double-checking / add human friction:** *"Manually check everything then confirm with ai"* (R9), *"Do it manually"* (R13), *"Check myself"* (R14), *"Ask someone from society to recheck"* (R15), *"Hire someone to verify"* (R11).
  - **Churn or tool-hop:** *"Change the AI tool"* (R5), *"Look for other options that are accurate"* (R10), *"Idk maybe change tool"* (R12), *"Use multiple ai tools"* (R16).
  - **Stay cautiously only under heavy volume or visible learning:** *"I have too much load so will have to rely on ai"* (R7), *"Will give it a try and improve it"* (R3), *"Try to be more careful"* (R8).

---

## 3. Qualitative Interviews (Anonymized WhatsApp Notes)

### P1 — Operations / Expense Reviewer (Async Interview, Dec 30, 2026)
- **Primary Friction:** *"Honestly, the most annoying part is checking expense bills and receipts where small details like dates, amounts, GST, or duplicate entries can easily get missed. Going through everything one by one takes more time than it should."*
- **On `"92% Confident"`:** *"I'd still open the original bill, at least initially. 92% sounds good, but when money and accuracy are involved, I'd want to verify the important details myself before approving."*
- **After One Week-2 Mistake:** *"I'd probably continue using it but be more cautious. One mistake wouldn't make me abandon it completely, but I'd expect the system to learn from errors and become more reliable. I'd manually double-check important amounts."*
- **Day-1 Setup Tolerance:** *"Around 10–15 minutes would be reasonable for the initial setup. If it takes much longer or asks for too many complicated details, I'd probably lose interest."*
- **Engineering Implication:** Missing GST/date/duplicate checks must run in deterministic code, and every human correction must visibly update vendor-level learning so users see the system actually get smarter.

### P2 — Finance / Reimbursement Reviewer (Async Interview, Dec 30, 2026)
- **Primary Friction:** *"Matching blurry thermal-paper receipts (like travel, cab, or client meal bills) against bank/UPI statements at the end of the month, especially when GST or tip splits make the final total look different from the base bill."*
- **On `"92% Confident"`:** *"I'd still open the original bill—at least for bigger amounts. 92% means roughly 1 in 12 bills could still be wrong, and when money or tax compliance is involved, blindly clicking approve feels risky unless it highlights why it's unsure."*
- **After One Week-2 Mistake:** *"I wouldn't completely go back to manual right away, but I'd stop trusting its auto-approvals. I'd keep using it to extract/organize the data while manually double-checking the final numbers until it proves reliable again."*
- **Day-1 Setup Tolerance:** *"Honestly, 5 to 10 minutes max. If I have to watch tutorials, map complex fields, or manually connect too many things before seeing it scan a single bill, I'm closing the tab."*
- **Engineering Implication:** P2 literally articulated the math of the Checking Paradox (`92% = ~1 in 12 bills wrong`) and pinpointed the exact fix (`unless it highlights why it's unsure`). Also sharpened our onboarding design: prove value on Bill #1 first, *then* let users invest 10–15 minutes adding deeper rules.

---

## 4. Assumptions Invalidated (Pre-Research Beliefs vs. Real Evidence)

| Pre-Research Assumption | What Real Users Actually Told Us | How It Changed LedgerCheck's Scope & Architecture |
| :--- | :--- | :--- |
| **1. Users quit immediately if Day-1 setup takes >2–3 minutes.** | Only **1 / 15 (6.7%)** required `<3 mins`; **7 / 15 (46.7%)** would spend `30+ mins` *if it saves time later*, and P1 tolerated `10–15 mins`. However, P2 drew a hard line: *"If I have to watch tutorials, map complex fields... before seeing it scan a single bill, I'm closing the tab."* | Shifted from "zero configuration ever" to **progressive onboarding**: get users to their first scanned invoice in `<60s` with 1 guardrail (`$1,000` cap) *before* asking for PO tables or vendor mappings. |
| **2. One confident AI error in Week 2 causes an immediate rage-quit.** | Both P1 and P2 — plus survey respondents (`R8`, `R9`, `R14`) — said they **don't uninstall right away**. Instead, they stop trusting approvals and revert to double-checking everything manually (*"Manually check everything then confirm with ai"*), expecting *"the system to learn from errors"* (P1). | Reframed the Week-3 Trust Cliff as **slow death by double-checking**, not instant uninstall. Prioritized **(a)** explicit abstain-and-block on blurry scans so silent errors never slip through, and **(b)** 1-click override reason chips that visibly queue vendor rules in the Audit Log so users see the system learn. |
| **3. Showing `"92% confident"` helps users skip manual checks on clean bills.** | **13 / 15 (86.7%)** refused blind approval on a `92%` badge; P2 immediately translated it to *"roughly 1 in 12 bills could still be wrong."* Meanwhile, **5 / 15 (33.3%)** said they *would* approve fast if the exact source line is highlighted. | Removed numeric confidence percentages from the verification UI completely. Shipped deterministic `PASS / FAIL / SKIPPED` checks paired with clickable `(x, y, w, h)` bounding-box highlights on the invoice scan. |

---

## 5. Signal-to-System Traceability (Links to `03_prd_and_strategy.md` & `05_metrics_and_experiment.md`)
- **86.7% rejecting `"92% confident"` (plus P2's *"1 in 12 wrong"*)** -> Grounded Verification View with bounding-box citations (`03_prd_and_strategy.md`, Feature 2).
- **80.0% refusing auto-pay or capping at ₹500–₹1,000 repeat vendors** -> Cut Month-1 Auto-Pay into Anti-Roadmap (`03_prd_and_strategy.md`, §4) and gated Stage 3 Selective Auto-Approve behind strict low-cap repeat-vendor criteria (`05_metrics_and_experiment.md`).
- **P1's *"expect the system to learn from errors"* + R9/P2's double-checking spiral** -> Structured override reason chips writing directly to immutable Audit Log + queued vendor rules (`03_prd_and_strategy.md`, Feature 3).