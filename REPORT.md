# SolarSettle: Automated PM Surya Ghar Rooftop Solar Subsidy & Net-Metering Audit

**Track 1 — Paperwork on Autopilot | Patram Innovision Hackathon (BharatGen)**  
**Author:** Hariharan P (`Hariharan-1808`) · **Model:** BharatGen Patram 1.5 (`playground.bharatgen.com/vision`)

---

## 1. Problem & Real-World Indian Impact

Under India’s flagship **PM Surya Ghar: Muft Bijli Yojana**, state DISCOMs and MNRE portals must manually verify millions of multi-document rooftop solar subsidy applications before disbursing up to **₹78,000** per household via Direct Benefit Transfer (DBT). Manual review stalls payouts for weeks because officers must cross-check three heterogeneous documents:

1. **DISCOM Electricity Bill** (often bilingual Hindi/regional + English; tariff category and sanctioned kW load).
2. **MNRE DCR (Domestic Content Requirement) Certificate + Joint Net-Metering Commissioning Report** (EPC vendor GSTIN, Made-in-India solar cell/module compliance, module serial tables, installed kWp, and DISCOM engineer stamp).
3. **Beneficiary Cancelled Bank Cheque** (11-char IFSC code, account holder name match, and `"CANCELLED"` marking).

**Why SolarSettle:** None of the 18 pre-made Playground templates cover clean-energy subsidies or DCR/net-metering compliance. Automating this packet stops common fraud/leakage vectors—imported non-DCR panels, over-capacity installs exceeding sanctioned load, commercial tariff claims, invalid GSTIN/IFSC payouts, third-party cheques, and missing DISCOM seals—while cutting verification to **~4–7 seconds and 15 credits per packet**.

---

## 2. Workflow Architecture in BharatGen Playground

`SolarSettle - PM Surya Ghar Audit` (`solarsettle-workflow.json`) pairs **Patram 1.5 visual extraction** (`3 × 5 = 15 credits`) with **zero-credit deterministic policy rules and conditional human escalation**:

```text
[d1: DISCOM Bill] ──▶ [e1: Extract 6 fields] ─┐
[d2: 2-pg DCR+Comm] ▶ [e2: Extract 7 fields] ─┼─▶ [c1: 15 Zero-Credit Policy Checks] ─▶ [r1: Officer Review]
[d3: Cancelled Chq] ▶ [e3: Extract 4 fields] ─┘         │                                      │
                                                        └─ if installed_kw >= 4.0 (High) ──────▼
                                                                             [r2: Senior DISCOM Field Audit]
```

* **Patram 1.5 Visual Blocks (`15 credits` total):** `e1` reads DISCOM bill fields (omitting Hindi transliteration noise on English name extraction); `e2` reads the 2-page DCR Certificate + Joint Commissioning Report together (`pages: all`), inspecting Indian cell origin booleans and visual DISCOM seals; `e3` reads bottom-right account holder name, IFSC, account number, and detects stamped or handwritten cursive `"Cancelled"` marks.
* **Zero-Credit Deterministic Guardrails (`c1` — 15 rules):** Uses native Indian validators (`valid: gstin` with mod-36 check digit, `valid: ifsc`), fuzzy Indian `name_match`, exact `same_as` Consumer No. cross-checks, numeric load bounds (`installed_kw <= sanctioned_load_kw`), date ordering (`bill_date < commissioning_date`), and a formula (`audit_tier = if(e2.installed_kw >= 4, "High", "Standard")`) that gates `r2`.

---

## 3. Pre-Declared Benchmark Setup & Calibration Iteration

Before executing any benchmark runs, we locked **20 synthetic Indian test packets (`60` PDFs, `80` pages)** spanning **12 state DISCOMs** (TANGEDCO, MSEDCL, BESCOM, UGVCL, UPPCL, PSPCL, BSES, WBSEDCL, JVVNL, TGSPDCL, KSEB) and **10 Indian banks** in `GROUND_TRUTH_PLAN.md`:
* **8 Approve Cases (`P01`–`P08`):** Clean multi-state installs (`1.5–3.5 kW`), bilingual Hindi+English bills (`P05`), exact `3.0 == 3.0 kW` boundary (`P06`), a 4°-tilted shadowed phone scan (`P07`), and a faded grayscale photocopy with handwritten cursive `"Cancelled"` ink (`P08`).
* **4 Human Review / Escalation Cases (`P09`–`P12`):** Name initial variant (`P09`), missing DISCOM engineer seal (`P10`), unmarked cheque (`P11`), and `4.5 kW` High Audit Tier (`P12` → triggers `r2`).
* **8 Hard Reject Cases (`P13`–`P20`):** Imported Non-DCR cells (`P13`), over-capacity `5.0 > 3.0 kW` (`P14`), commercial tariff (`P15`), corrupted GSTIN check digit (`P16`), invalid IFSC `SBIN1004821` (`P17`), third-party payee mismatch (`P18`), Consumer No. mismatch (`P19`), and an unrelated store tax receipt decoy (`P20`).

**Calibration Finding (`P01 v0 → v1`):** On our initial 15-credit calibration run, naming `e3`'s name field `payee_name` caused Patram 1.5 to read text on the cheque’s `PAY` line rather than the `ACCOUNT HOLDER NAME` block. Renaming the schema key to `account_holder_name` with explicit positional hints and keeping the `PAY` line blank (matching real Indian cancelled cheques) immediately achieved **15/15 checks passed** on `P01`.

---

## 4. Quantitative Benchmark Results (`P01`–`P20`)

All **20 packets** were executed sequentially live on `playground.bharatgen.com/vision/studio/build` (`970 → 670` credits = **300 credits total**):

| Metric | Result | Notes |
| :--- | :--- | :--- |
| **Field Extraction Accuracy** | **337 / 340 (`99.12%`)** | Only 3 single-character OCR homoglyph errors across 20 full packets |
| **Hard-Ineligible Reject Recall (`P13`–`P20`)** | **8 / 8 (`100.0%`)** | Zero subsidy leakage across non-DCR, over-kW, tariff, GSTIN, IFSC, fraud, decoy |
| **Senior Audit (`>= 4 kW`) Routing** | **2 / 2 (`100.0%`)** | Both `P12` (`4.5 kW`) & `P14` (`5.0 kW`) triggered `r2: Senior DISCOM Field Audit` |
| **OCR Homoglyph Guardrail Catch Rate** | **3 / 3 (`100.0%`)** | All 3 VLM `0↔O` / `I↔1` misreads caught by `valid: ifsc` & `valid: gstin` |
| **Visual Stress Tests (`P05`, `P06`, `P08`)** | **Passed `15 / 15`** | Handled Devanagari/English bills, boundary math, grayscale photocopy + pen ink |
| **Mean Model Step Latencies** | **`2.41s / 2.77s / 1.95s`** | `e1` Bill / `e2` 2-page DCR+Commissioning / `e3` Cheque (`~4–7s` per packet) |

---

## 5. Failure Modes, Limitations & Next Steps

### Observed Failure Modes & Honest Limitations
1. **Alphanumeric Homoglyphs (`0 ↔ O`, `I ↔ 1`) under Mixed Letter/Digit Contexts (`P04`, `P07`, `P12`):**  
   In all 3 non-perfect extraction runs, Patram 1.5 misread a single character inside an ID where digits bordered letters—reading Bank of Baroda’s `BARB0SATELL` as `BARBOSATELL` (`P04`), Federal Bank’s `FDRL0001048` as `FDRLO001048` (`P12`), and skewed GSTIN `07AAACI6021H1ZX` as `07AAAC16021H1ZX` (`P07`). Crucially, **100% (`3/3`) of these silent VLM errors were blocked from approval** by our zero-credit deterministic `IFSC` and `GSTIN` validators.
2. **Initials Normalization Tolerance (`P09`):**  
   BharatGen Playground’s `name_match` rule treated `"S. Meenakshi"` and `"Meenakshi Sundaram"` as a valid South Indian name match (`Approve`), whereas strict KYC teams may prefer manual review when an initial expands to an unverified surname.
3. **Playground Synthetic Boundary:**  
   Testing used synthetic Indian forms rather than real PII documents (per Playground policy), and external registry checks (MNRE ALMM serial database, live DISCOM CA API, NPCI penny-drop) remain outside-system steps (`real` list in workflow JSON).

### Production Next Steps
* Add a deterministic **pre-validator character normalizer** on positional slots (e.g., enforcing `0` at index 4 of 11-char IFSC codes and letters at indices 2–6 of 15-char GSTINs) to eliminate `0↔O` false rejections while keeping checksum safety.
* Connect the workflow’s `real` integration hooks to the **PM Surya Ghar National Portal API**, **MNRE ALMM serial registry**, and **NPCI Aadhaar-Bridge penny-drop**.
