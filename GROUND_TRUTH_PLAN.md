# SolarSettle — Ground Truth Evaluation Plan (20 Synthetic Packets)

> **Domain:** PM Surya Ghar: Muft Bijli Yojana (Rooftop Solar Subsidy & Net-Metering Audit)  
> **Status:** Locked **before** executing any workflow runs on BharatGen Patram 1.5 Playground  
> **Scope:** Outside all 18 pre-made Playground templates (automates DISCOM Bill + MNRE DCR Certificate + Net-Metering Commissioning Report + Cancelled Cheque)

---

## 1. Document Packet Structure (Per Case)

Each test case consists of 3 uploaded files matching the Playground workflow inputs (`3 stages = 15 credits/run`):
1. **`d1` — DISCOM Electricity Bill** (`1-page PDF`): Utility name, Consumer Name, Consumer/CA Number, Tariff Category (`Domestic (Residential)` vs `LT-V Commercial Shop`), Sanctioned Load (`kW`), Billing Date, Installation Address.
2. **`d2` — Solar DCR & Net-Metering Commissioning Packet** (`2-page PDF`):
   - *Page 1 (MNRE DCR Certificate):* EPC Vendor Name, Vendor GSTIN (valid mod-36 checksum on compliant cases), Panel Manufacturer, Domestic Cell Declaration (`Made in India Cells & Modules (DCR Compliant)` vs `Imported Mono-PERC Cells (Non-DCR)`), Module Serial Table, Installed Capacity (`kWp`).
   - *Page 2 (Joint Commissioning Report):* Applicant Name, Consumer/CA Number, Net Meter Serial, Commissioning Date, DISCOM Engineer Signature & Official Stamp.
3. **`d3` — Beneficiary Cancelled Cheque** (`1-page PDF/PNG`): Payee Account Holder Name, Bank Name, 11-char IFSC Code, Account Number, `"CANCELLED"` stamp or handwritten ink.

---

## 2. Automated Policy & Compliance Rules (`check` block)

| Rule ID | Condition | Severity on Failure |
| :--- | :--- | :--- |
| `r_tariff` | `e1.tariff_category` contains `"Domestic"` | **FAIL (Reject)** |
| `r_dcr` | `e2.dcr_domestic_compliant == true` | **FAIL (Reject)** |
| `r_cap_pos` | `e2.installed_kw >= 0.5` | **FAIL (Reject)** |
| `r_cap_max` | `e2.installed_kw <= e1.sanctioned_load_kw` | **FAIL (Reject)** |
| `r_ca_match` | `e1.consumer_number == e2.consumer_number` | **FAIL (Reject)** |
| `r_gstin` | `e2.vendor_gstin` passes `valid: "gstin"` | **FAIL (Reject)** |
| `r_ifsc_present` | `e3.ifsc_code` was read | **FAIL (Reject)** |
| `r_ifsc_valid` | `e3.ifsc_code` passes `valid: "ifsc"` | **FAIL (Reject)** |
| `r_payee_hard` | `e1.consumer_name` matches `e3.account_holder_name` (`>= 45%`) | **FAIL (Reject)** |
| `r_payee_soft` | `e1.consumer_name` matches `e3.account_holder_name` (`>= 90%`) | **FLAG (Review)** |
| `r_app_soft` | `e1.consumer_name` matches `e2.applicant_name` (`>= 85%`) | **FLAG (Review)** |
| `r_date_order` | `e1.bill_date` before `e2.commissioning_date` | **FLAG (Review)** |
| `r_stamp` | `e2.engineer_stamp_present == true` | **FLAG (Review)** |
| `r_cancelled` | `e3.cancelled_marked == true` | **FLAG (Review)** |
| `r_audit_tier` | `installed_kw >= 4.0` sets `audit_tier = "High"` -> routes to `r2` | **FLAG (Senior Audit)** |

---

## 3. Pre-Declared 20-Case Benchmark & Expected Ground Truth

| ID | Category / Utility | Key Input Conditions | Expected Outcome | Expected Triggered Rule(s) |
| :--- | :--- | :--- | :--- | :--- |
| **P01** | Clean · TANGEDCO (Chennai, TN) | 4.0 kW sanctioned / 3.0 kW installed · Valid GSTIN & IFSC · Domestic · DCR=Yes · Stamp=Yes · Cancelled=Yes | **APPROVE** | None (all 15 rules pass) |
| **P02** | Clean · MSEDCL (Pune, MH) | 3.0 kW / 2.0 kW · Valid GSTIN & IFSC · Domestic · DCR=Yes · Stamp=Yes · Cancelled=Yes | **APPROVE** | None |
| **P03** | Clean · BESCOM (Bengaluru, KA) | 2.0 kW / 1.5 kW · Valid GSTIN & IFSC · Domestic · DCR=Yes · Stamp=Yes · Cancelled=Yes | **APPROVE** | None |
| **P04** | Clean Cap · UGVCL (Surat, GJ) | 4.0 kW sanctioned / 3.5 kW installed (>3 kW cap, <4 kW audit) · Valid GSTIN & IFSC · Domestic · DCR=Yes | **APPROVE** | None |
| **P05** | Bilingual Hindi+English · UPPCL (Lucknow, UP) | 2.5 kW / 2.0 kW · Devanagari+English labels · Valid GSTIN & IFSC · Domestic · DCR=Yes | **APPROVE** | None |
| **P06** | Boundary `installed == sanctioned` · PSPCL (Ludhiana, PB) | 3.0 kW / 3.0 kW exact boundary · Valid GSTIN & IFSC · Domestic · DCR=Yes | **APPROVE** | None |
| **P07** | Edge Visual · BSES Rajdhani (New Delhi) | 3.0 kW / 2.0 kW · **4 deg tilted scan + warm shadow overlay** · Valid GSTIN & IFSC | **APPROVE** | None |
| **P08** | Edge Visual · WBSEDCL (Kolkata, WB) | 4.0 kW / 3.0 kW · **Low-contrast photocopy + handwritten "CANCELLED"** | **APPROVE** | None |
| **P09** | Soft Flag · Initials Variant (TANGEDCO, Madurai) | `S. Meenakshi` (Bill) vs `Meenakshi Sundaram` (Cheque) · Valid GSTIN & IFSC | **FLAG (Review)** | `r_payee_soft` (`< 90%`) |
| **P10** | Soft Flag · Missing Engineer Seal (JVVNL, Jaipur) | Page 2 Commissioning Report has blank signature/stamp box (`false`) | **FLAG (Review)** | `r_stamp` |
| **P11** | Soft Flag · Unmarked Cheque (TGSPDCL, Hyderabad) | Valid cheque & matching payee/IFSC, but lacks `"CANCELLED"` marking | **FLAG (Review)** | `r_cancelled` |
| **P12** | Escalate Senior Audit · KSEB (Kochi, KL) | `4.5 kW` installed / `5.0 kW` sanctioned + commissioning middle-initial difference | **FLAG (Review + Senior Audit `r2`)** | `r_audit_tier` (`High`), `r_app_soft` |
| **P13** | Hard Reject · Non-DCR Imported Panels (MSEDCL, Nagpur) | DCR Certificate states *"Imported Mono-PERC Cells (Non-DCR)"* (`false`) | **FAIL (Reject)** | `r_dcr` |
| **P14** | Hard Reject · Over-Capacity Install (BESCOM, Mysuru) | Sanctioned = `3.0 kW`, Installed = `5.0 kW` (`5.0 > 3.0`) | **FAIL (Reject)** | `r_cap_max` |
| **P15** | Hard Reject · Commercial Tariff (TANGEDCO, Coimbatore) | Bill Tariff = `LT-V Commercial Shop` | **FAIL (Reject)** | `r_tariff` |
| **P16** | Hard Reject · Invalid Vendor GSTIN (UGVCL, Vadodara) | Corrupted GSTIN check digit `24AAACB4128F1ZX` | **FAIL (Reject)** | `r_gstin` |
| **P17** | Hard Reject · Invalid Cheque IFSC (UPPCL, Kanpur) | Invalid 5th character in IFSC `SBIN1004821` | **FAIL (Reject)** | `r_ifsc_valid` |
| **P18** | Hard Reject · Third-Party Payee Fraud (BSES, Delhi) | Bill Consumer `Rajesh Kumar Sharma` vs Cheque Payee `Vikram Malhotra` | **FAIL (Reject)** | `r_payee_hard`, `r_payee_soft` |
| **P19** | Hard Reject · Consumer No. Mismatch (PSPCL, Patiala) | Bill `1004582910` vs Commissioning Report `9988112233` | **FAIL (Reject)** | `r_ca_match` |
| **P20** | Hard Reject · Wrong Document Decoy in `d3` | `d3` uploaded is an unrelated **Retail Electronics Store Tax Receipt** | **FAIL (Reject)** | `r_ifsc_present`, `r_ifsc_valid`, `r_payee_hard` |
