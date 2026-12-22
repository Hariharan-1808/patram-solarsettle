import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { PDFDocument } from 'pdf-lib';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();

const BROWSER_PATHS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];

async function findBrowser() {
  for (const p of BROWSER_PATHS) {
    try {
      await fs.access(p);
      return p;
    } catch {}
  }
  throw new Error('No Chromium/Edge executable found.');
}

const REPORT_HTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page { size: A4; margin: 11mm 13mm; }
  * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
  body { margin: 0; color: #0f172a; font-size: 9.8pt; line-height: 1.38; }
  .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2.5px solid #0f766e; padding-bottom: 8px; margin-bottom: 10px; }
  h1 { margin: 0; font-size: 16pt; color: #0f172a; letter-spacing: -0.2px; }
  .subtitle { font-size: 9.2pt; color: #0f766e; font-weight: 700; margin-top: 2px; }
  .meta { text-align: right; font-size: 8.5pt; color: #475569; }
  h2 { font-size: 11pt; color: #0f766e; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; margin: 10px 0 6px 0; }
  p { margin: 0 0 6px 0; }
  ul { margin: 4px 0 8px 16px; padding: 0; }
  li { margin-bottom: 3px; }
  .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 8px 0 10px 0; }
  .kpi { border: 1px solid #cbd5e1; border-top: 3px solid #0f766e; border-radius: 4px; padding: 6px 8px; background: #f8fafc; }
  .kpi-val { font-size: 13pt; font-weight: 800; color: #0f172a; }
  .kpi-lbl { font-size: 7.8pt; color: #475569; margin-top: 1px; }
  .arch { font-family: Consolas, monospace; font-size: 8.2pt; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 4px; padding: 7px 10px; white-space: pre; line-height: 1.32; margin: 6px 0 8px 0; }
  table { width: 100%; border-collapse: collapse; margin: 6px 0 8px 0; font-size: 8.3pt; }
  th, td { border: 1px solid #cbd5e1; padding: 4px 6px; text-align: left; }
  th { background: #f0fdfa; color: #0f172a; font-weight: 700; }
  .callout { border-left: 3.5px solid #d97706; background: #fffbeb; padding: 6px 10px; font-size: 8.8pt; margin: 6px 0; }
  .page-break { page-break-before: always; break-before: page; }
  .badge-pass { color: #166534; font-weight: 700; }
  .badge-flag { color: #b45309; font-weight: 700; }
  .badge-fail { color: #991b1b; font-weight: 700; }
</style>
</head>
<body>

  <!-- PAGE 1 -->
  <div class="header">
    <div>
      <h1>SolarSettle: PM Surya Ghar Subsidy &amp; Net-Metering Audit</h1>
      <div class="subtitle">Track 1: Paperwork on Autopilot &middot; Patram Innovision Hackathon (BharatGen)</div>
    </div>
    <div class="meta">
      <strong>Author:</strong> Hariharan P (Hariharan-1808)<br/>
      <strong>Engine:</strong> BharatGen Patram 1.5 Playground
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi"><div class="kpi-val">99.12%</div><div class="kpi-lbl">Field Accuracy (337/340)</div></div>
    <div class="kpi"><div class="kpi-val">100.0%</div><div class="kpi-lbl">Reject Recall (8/8 Hard Fails)</div></div>
    <div class="kpi"><div class="kpi-val">15 cr / pkt</div><div class="kpi-lbl">3 AI Steps + Free Checks</div></div>
    <div class="kpi"><div class="kpi-val">~2.38s</div><div class="kpi-lbl">Avg Per-Stage Latency</div></div>
  </div>

  <h2>1. Problem &amp; Indian Public-Sector Impact</h2>
  <p>Under India&rsquo;s flagship <strong>PM Surya Ghar: Muft Bijli Yojana</strong>, state DISCOMs must verify millions of rooftop solar subsidy claims (up to Rs. 78,000 DBT per home) before payout. None of the 18 pre-made Playground templates address clean-energy subsidies. Today, human officers manually cross-check 3 inconsistent paper/PDF artifacts: (1) a <strong>DISCOM Electricity Bill</strong> (often bilingual Hindi/English), (2) a 2-page <strong>MNRE DCR Certificate + Joint Net-Metering Commissioning Report</strong>, and (3) a <strong>Cancelled Bank Cheque</strong>.</p>
  <p>Manual audits delay residential payouts for weeks while allowing costly errors: non-DCR imported solar cells, installations exceeding DISCOM sanctioned kW load, commercial tariffs, third-party bank cheques, or invalid GSTIN/IFSC payouts.</p>

  <h2>2. Architecture &amp; Use of Patram 1.5</h2>
  <p><code>SolarSettle - PM Surya Ghar Audit</code> (<code>solarsettle-workflow.json</code>) separates semantic visual reading (<strong>Patram 1.5</strong>, 5 credits/step) from zero-credit deterministic rules (<code>Check</code>) and conditional human escalation (<code>Review</code>):</p>
  <div class="arch">[d1: DISCOM Bill (1p)]      --&gt; [e1: Extract 6 fields] --+
[d2: DCR + Comm Packet (2p)] --&gt; [e2: Extract 7 fields] --+--&gt; [c1: 15 Zero-Credit Policy Checks] --&gt; [r1: Officer Review]
[d3: Cancelled Cheque (1p)]  --&gt; [e3: Extract 4 fields] --+           |                                       |
                                                                      +-- if installed_kw &gt;= 4.0 (High) ------+--&gt; [r2: Senior DISCOM Field Audit]</div>
  <ul>
    <li><strong>Multi-Document Visual Extraction (15 credits total):</strong> <code>e1</code> extracts consumer details cleanly from bilingual Devanagari/English bills; <code>e2</code> reads the 2-page DCR + Commissioning PDF together (<code>pages: all</code>), inspecting Indian cell compliance booleans and visual DISCOM round seals; <code>e3</code> reads IFSC, account numbers, and detects stamped or handwritten cursive <em>&ldquo;Cancelled&rdquo;</em> marks.</li>
    <li><strong>15 Zero-Credit Deterministic Rules (<code>c1</code>):</strong> Runs native Indian validators (mod-36 <code>valid: gstin</code>, <code>valid: ifsc</code>), fuzzy Indian <code>name_match</code>, Consumer No. cross-matching, load cap verification (<code>installed_kw &lt;= sanctioned_load_kw</code>), date sequence checks, and computes <code>audit_tier</code> to conditionally route installs &ge; 4 kW through <code>r2</code>.</li>
  </ul>

  <h2>3. Pre-Declared Benchmark Design &amp; Calibration Iteration</h2>
  <p>Before running any inference, we authored <strong>20 synthetic Indian rooftop solar packets (60 PDFs, 80 pages)</strong> across <strong>12 Indian DISCOMs</strong> (TANGEDCO, MSEDCL, BESCOM, UGVCL, UPPCL, PSPCL, BSES, WBSEDCL, JVVNL, TGSPDCL, KSEB) and <strong>10 Indian banks</strong> with expected outcomes locked in <code>GROUND_TRUTH_PLAN.md</code>: 8 clean/degraded Approve cases (bilingual Hindi+English, exact boundary math, 4&deg; tilted shadowed photo, grayscale photocopy with cursive pen ink), 4 human-review/escalation flags, and 8 hard-fail fraud/ineligibility cases.</p>
  <div class="callout"><strong>Calibration Iteration (P01 v0 &rarr; v1):</strong> Initial P01 testing returned blank for <code>payee_name</code> because Patram 1.5 looked at the cheque&rsquo;s <code>PAY</code> line rather than the bottom-right holder label. Renaming the key to <code>account_holder_name</code> with explicit positional hints and keeping the <code>PAY</code> line blank immediately yielded <strong>15/15 checks passed</strong>.</div>

  <!-- PAGE 2 -->
  <div class="page-break"></div>

  <h2>4. Observed Benchmark Results Across All 20 Packets (300 Credits Total)</h2>
  <table>
    <thead>
      <tr><th>ID</th><th>Scenario / Utility</th><th>Expected</th><th>Observed</th><th>Pass / Flag / Fail</th><th>Stage Latencies</th><th>Audit Tier &amp; Key Finding</th></tr>
    </thead>
    <tbody>
      <tr><td><strong>P01</strong></td><td>Clean &middot; TANGEDCO (TN)</td><td>Approve</td><td class="badge-pass">Approve</td><td>15 / 0 / 0</td><td>2.9s / 2.6s / 1.4s</td><td>Standard &middot; Full 3-doc match</td></tr>
      <tr><td><strong>P02</strong></td><td>Clean &middot; MSEDCL (MH)</td><td>Approve</td><td class="badge-pass">Approve</td><td>15 / 0 / 0</td><td>2.3s / 2.8s / 2.2s</td><td>Standard &middot; 2.0 &le; 3.0 kW pass</td></tr>
      <tr><td><strong>P03</strong></td><td>Clean &middot; BESCOM (KA)</td><td>Approve</td><td class="badge-pass">Approve</td><td>15 / 0 / 0</td><td>2.8s / 2.8s / 2.3s</td><td>Standard &middot; Fractional 1.5 kW pass</td></tr>
      <tr><td><strong>P04</strong></td><td>Clean &middot; UGVCL (GJ)</td><td>Approve</td><td class="badge-fail">Reject*</td><td>14 / 0 / 1</td><td>2.8s / 2.7s / 1.5s</td><td>IFSC <code>BARB0</code>&rarr;<code>BARBO</code> caught by <code>valid:ifsc</code></td></tr>
      <tr><td><strong>P05</strong></td><td>Bilingual Hindi+Eng &middot; UPPCL</td><td>Approve</td><td class="badge-pass">Approve</td><td>15 / 0 / 0</td><td>3.3s / 3.3s / 3.0s</td><td>Standard &middot; Clean Hindi+Eng parse</td></tr>
      <tr><td><strong>P06</strong></td><td>Boundary 3.0==3.0 &middot; PSPCL</td><td>Approve</td><td class="badge-pass">Approve</td><td>15 / 0 / 0</td><td>2.5s / 2.9s / 2.9s</td><td>Standard &middot; Exact boundary pass</td></tr>
      <tr><td><strong>P07</strong></td><td>4&deg; Tilt + Shadow &middot; BSES (DL)</td><td>Approve</td><td class="badge-fail">Reject*</td><td>14 / 0 / 1</td><td>1.8s / 2.4s / 1.4s</td><td>GSTIN <code>I</code>&rarr;<code>1</code> skew read caught by <code>valid:gstin</code></td></tr>
      <tr><td><strong>P08</strong></td><td>Photocopy + Pen Ink &middot; WBSEDCL</td><td>Approve</td><td class="badge-pass">Approve</td><td>15 / 0 / 0</td><td>2.3s / 3.2s / 2.2s</td><td>Standard &middot; Passed faded scan + cursive ink</td></tr>
      <tr><td><strong>P09</strong></td><td>Initial Variant &middot; Madurai</td><td>Flag</td><td class="badge-pass">Approve</td><td>15 / 0 / 0</td><td>2.1s / 2.4s / 1.4s</td><td><code>name_match</code> expanded <code>S. Meenakshi</code></td></tr>
      <tr><td><strong>P10</strong></td><td>No DISCOM Seal &middot; JVVNL</td><td>Flag</td><td class="badge-flag">Review</td><td>14 / 1 / 0</td><td>2.6s / 3.6s / 3.0s</td><td>Flagged <code>engineer_stamp_present=no</code></td></tr>
      <tr><td><strong>P11</strong></td><td>Unmarked Cheque &middot; TGSPDCL</td><td>Flag</td><td class="badge-flag">Review</td><td>14 / 1 / 0</td><td>1.8s / 2.4s / 1.2s</td><td>Flagged <code>cancelled_marked=no</code></td></tr>
      <tr><td><strong>P12</strong></td><td>4.5 kW + Diff &middot; KSEB</td><td>Flag (r2)</td><td class="badge-fail">Reject*</td><td>13 / 1 / 1</td><td>2.2s / 2.9s / 1.5s</td><td><strong>High &rarr; r2 Done</strong> + <code>FDRL0</code>&rarr;<code>FDRLO</code> caught</td></tr>
      <tr><td><strong>P13</strong></td><td>Imported Non-DCR &middot; MSEDCL</td><td>Reject</td><td class="badge-fail">Reject</td><td>14 / 0 / 1</td><td>2.3s / 2.1s / 1.6s</td><td>Caught <code>dcr_domestic_compliant=no</code></td></tr>
      <tr><td><strong>P14</strong></td><td>Over-Cap 5&gt;3 kW &middot; BESCOM</td><td>Reject</td><td class="badge-fail">Reject</td><td>13 / 1 / 1</td><td>1.7s / 2.4s / 1.2s</td><td><strong>High &rarr; r2 Done</strong> + <code>5 &gt; 3</code> blocked</td></tr>
      <tr><td><strong>P15</strong></td><td>Commercial Tariff &middot; TANGEDCO</td><td>Reject</td><td class="badge-fail">Reject</td><td>14 / 0 / 1</td><td>2.1s / 2.2s / 1.5s</td><td>Rejected <code>LT-V Commercial Shop</code></td></tr>
      <tr><td><strong>P16</strong></td><td>Bad GSTIN Check &middot; UGVCL</td><td>Reject</td><td class="badge-fail">Reject</td><td>14 / 0 / 1</td><td>2.6s / 3.0s / 2.1s</td><td>Mod-36 caught bad check char <code>...Z1</code></td></tr>
      <tr><td><strong>P17</strong></td><td>Invalid IFSC &middot; UPPCL</td><td>Reject</td><td class="badge-fail">Reject</td><td>14 / 0 / 1</td><td>2.4s / 2.9s / 2.6s</td><td>Rejected invalid 5th char <code>SBIN1004821</code></td></tr>
      <tr><td><strong>P18</strong></td><td>3rd-Party Cheque &middot; BSES</td><td>Reject</td><td class="badge-fail">Reject</td><td>13 / 1 / 1</td><td>2.6s / 3.1s / 2.1s</td><td>Name mismatch (<code>0% alike</code>) rejected</td></tr>
      <tr><td><strong>P19</strong></td><td>Consumer No. Mismatch &middot; PSPCL</td><td>Reject</td><td class="badge-fail">Reject</td><td>14 / 0 / 1</td><td>2.5s / 2.9s / 2.5s</td><td>CA mismatch <code>30045... != 99881...</code> rejected</td></tr>
      <tr><td><strong>P20</strong></td><td>Store Receipt Decoy in d3</td><td>Reject</td><td class="badge-fail">Reject</td><td>10 / 4 / 1</td><td>2.6s / 2.8s / 1.4s</td><td>Decoy returned blank &rarr; <code>r_ifsc_present</code> fail</td></tr>
    </tbody>
  </table>

  <h2>5. Failure Modes, Honest Limitations &amp; Next Steps</h2>
  <ul>
    <li><strong>Alphanumeric Homoglyph Vulnerability (*P04, P07, P12):</strong> Across all 340 extracted field slots, Patram 1.5 achieved <strong>99.12% exact accuracy (337/340)</strong>. All 3 extraction errors were single-character lookalikes where digits adjoined letters (<code>BARB0SATELL</code>&rarr;<code>BARBOSATELL</code>, <code>FDRL0001048</code>&rarr;<code>FDRLO001048</code>, skewed <code>07AAACI6021H1ZX</code>&rarr;<code>07AAAC16021H1ZX</code>). Crucially, <strong>100% (3/3) were blocked from payout</strong> by deterministic <code>valid: ifsc</code> and <code>valid: gstin</code> rules&mdash;preventing silent DBT/tax-ID errors.</li>
    <li><strong>Indian Initial Normalization (P09):</strong> Patram&rsquo;s <code>name_match</code> treated South Indian initial expansion (<code>S. Meenakshi</code> &harr; <code>Meenakshi Sundaram</code>) as an automatic pass, whereas stricter treasury workflows may require secondary ID verification.</li>
    <li><strong>Scope &amp; Next Steps:</strong> Evaluation used synthetic Indian PDFs (per Playground non-PII guidelines). Next steps: (1) add a deterministic pre-check normalizer on fixed-position slots (e.g., index 4 of IFSC = <code>0</code>, indices 2&ndash;6 of GSTIN = letters) to eliminate homoglyph rejections while preserving checksum safety, and (2) wire the workflow&rsquo;s external verification list to the <strong>MNRE ALMM serial registry</strong>, <strong>DISCOM CA API</strong>, and <strong>NPCI penny-drop</strong>.</li>
  </ul>

</body>
</html>`;

async function main() {
  const browser = await findBrowser();
  const tmpHtml = path.join(ROOT, '.tmp_report.html');
  const outPdf = path.join(ROOT, 'SolarSettle_Project_Report.pdf');
  await fs.writeFile(tmpHtml, REPORT_HTML, 'utf8');
  await execFileAsync(browser, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--no-pdf-header-footer',
    `--print-to-pdf=${outPdf}`,
    'file:///' + tmpHtml.replace(/\\/g, '/'),
  ]);
  await fs.rm(tmpHtml, { force: true });
  const doc = await PDFDocument.load(await fs.readFile(outPdf));
  console.log(`Generated ${outPdf} (${doc.getPageCount()} pages)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
