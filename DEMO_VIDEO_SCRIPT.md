# SolarSettle — Under-3-Minute Demo Video Script (~2m 30s)

Record your screen at `1920x1080` using **Windows Snipping Tool (`Win + Shift + S` → Video icon + unmute Mic)** showing **`https://playground.bharatgen.com/vision/studio/build`** with `"SolarSettle - PM Surya Ghar Audit"` open (you already have `670` credits left — running 2 quick live cases during recording costs only `30` credits!).

---

### 0:00 – 0:30 | Problem & Workflow Architecture
* **On screen:** Show the Graph view of `"SolarSettle - PM Surya Ghar Audit"` on BharatGen Playground.
* **Voiceover:** *"Under India’s PM Surya Ghar rooftop solar scheme, DISCOMs verify millions of applications manually across three mismatched documents: a bilingual electricity bill, a two-page DCR certificate and commissioning report, and a cancelled cheque. None of the 18 Playground templates cover clean-energy subsidies. So I built SolarSettle: three Patram 1.5 extraction stages (15 credits per packet) paired with 15 zero-credit Indian validation rules and conditional senior-audit routing."*

### 0:30 – 1:15 | Live Run 1: Clean Bilingual Approval (`P05`)
* **On screen:** Upload the 3 PDFs from `dataset/P05/` (bilingual Hindi + English UPPCL bill, 2-page DCR + Commissioning PDF, PNB cancelled cheque) → click **`Run it live`** → approve `r1` (`Approve and go on`) → open **`View`**.
* **Voiceover:** *"Look at packet P05: a bilingual Hindi-and-English UPPCL electricity bill paired with an MNRE DCR certificate and Punjab National Bank cheque. In ~9 seconds across all 3 stages, Patram extracts the English name, verifies Made-in-India DCR cells, validates the mod-36 GSTIN and IFSC, confirms the DISCOM engineer’s round seal, and clears all 15 checks automatically—skipping Senior Field Audit since capacity is under 4 kW."*

### 1:15 – 2:00 | Live Run 2: Catching Over-Capacity + Senior Audit Escalation (`P14`) or Missing Seal (`P10`)
* **On screen:** Click **`Edit`** → replace the 3 files with `dataset/P14/` (`5.0 kW` installed on a `3.0 kW` sanctioned connection) → click **`Run it live`** → show **`c1` Reject (`5 > 3`)** AND show **`r2: Senior DISCOM Field Audit`** activating automatically because `installed_kw >= 4.0`.
* **Voiceover:** *"Now let’s stress-test SolarSettle on packet P14, where 5 kilowatts were installed on a 3-kilowatt sanctioned connection. Patram catches the over-capacity breach immediately—rejecting the claim before subsidy leakage—while automatically routing the >=4 kW packet into the Senior DISCOM Field Audit branch."*

### 2:00 – 2:35 | 20-Case Evaluation Results & Guardrail Discovery
* **On screen:** Briefly display **`SolarSettle_Project_Report.pdf`** / **`RESULTS_TABLE.md`** (showing `99.12%` field accuracy across 340 fields and `8/8 = 100%` reject recall).
* **Voiceover:** *"I pre-declared a 20-packet synthetic benchmark across 12 Indian DISCOMs and 10 banks before running any tests. Patram 1.5 achieved 99.12% field-level accuracy across 340 extracted fields—including faded photocopies and handwritten cursive 'Cancelled' ink—and 100% reject recall across non-DCR panels, invalid GSTIN/IFSC, third-party cheques, and wrong-document decoys. Even better, our zero-credit IFSC and GSTIN rules caught 100% of 3 lookalike OCR errors (0 vs O and I vs 1) before any bad payout could occur. Thank you!"*
