# SolarSettle — PM Surya Ghar Rooftop Solar Subsidy & Net-Metering Audit

**Track 1 (`Paperwork on autopilot`) Submission — Patram Innovision Hackathon (BharatGen)**

SolarSettle automates end-to-end verification for India's **PM Surya Ghar: Muft Bijli Yojana** rooftop solar subsidy packets inside **BharatGen Vision Playground (`Patram 1.5`)**—a high-impact public-sector workflow completely outside the 18 pre-made Playground templates.

---

## Deliverables Included

| Deliverable | File | Description |
| :--- | :--- | :--- |
| **1. Exported Workflow JSON** | [`solarsettle-workflow.json`](./solarsettle-workflow.json) | Import directly into `playground.bharatgen.com/vision/studio` (3 extract blocks + 15 zero-credit checks + 2 conditional review stages; `15 credits/run`) |
| **2. Ground-Truth Test Plan** | [`GROUND_TRUTH_PLAN.md`](./GROUND_TRUTH_PLAN.md) | Pre-declared expectations for all 20 synthetic test packets (`P01`–`P20`) written prior to execution |
| **3. 20-Case Synthetic Dataset** | [`dataset/`](./dataset) + [`scripts/generate-dataset.mjs`](./scripts/generate-dataset.mjs) | 60 realistic Indian PDFs (DISCOM bills, 2-page MNRE DCR + Commissioning packets, Cancelled Cheques + decoy receipt) |
| **4. Quantitative Results Table** | [`RESULTS_TABLE.md`](./RESULTS_TABLE.md) + [`results_raw.json`](./results_raw.json) | Observed outcomes, field accuracy (`99.12%`), fraud reject recall (`100%`), latencies, and error analysis |
| **5. 2-Page Project Report** | [`SolarSettle_Project_Report.pdf`](./SolarSettle_Project_Report.pdf) ([Markdown](./REPORT.md)) | Track 1 summary report (strictly 2 pages) |
| **6. Demo Video Script** | [`DEMO_VIDEO_SCRIPT.md`](./DEMO_VIDEO_SCRIPT.md) | Under-3-minute HackerEarth walkthrough script |

---

## Reproducing the Dataset & Report Locally

```bash
npm install
npm run generate            # Regenerates all 20 synthetic packets (60 PDFs) in dataset/
node scripts/render-report.mjs  # Rebuilds the 2-page SolarSettle_Project_Report.pdf
```
