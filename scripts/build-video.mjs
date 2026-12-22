import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();
const TMP = path.join(ROOT, '.tmp_video');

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
  throw new Error('No Chrome/Edge browser found.');
}

async function toDataUri(filePath) {
  const buf = await fs.readFile(filePath);
  return `data:image/png;base64,${buf.toString('base64')}`;
}

function slideShell(stepBadge, title, bodyHtml, footerNote = 'SolarSettle · BharatGen Patram Innovision Hackathon (Track 1: Paperwork on Autopilot)') {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
  html, body { margin: 0; padding: 0; width: 1920px; height: 1080px; overflow: hidden; background: #0b1120; color: #f8fafc; }
  .canvas { width: 1920px; height: 1080px; padding: 56px 76px; display: flex; flex-direction: column; justify-content: space-between; background: radial-gradient(circle at 85% 12%, rgba(20,184,166,0.16), transparent 46%), linear-gradient(160deg, #0b1120 0%, #0f172a 60%, #111827 100%); }
  .topbar { display: flex; justify-content: space-between; align-items: center; }
  .pill { display: inline-block; padding: 8px 18px; border-radius: 999px; background: rgba(20,184,166,0.14); border: 1.5px solid #14b8a6; color: #5eead4; font-size: 20px; font-weight: 700; letter-spacing: 0.5px; }
  .brand { font-size: 22px; font-weight: 700; color: #94a3b8; }
  h1 { margin: 18px 0 24px 0; font-size: 52px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff; line-height: 1.15; }
  .main { flex: 1; display: flex; flex-direction: column; justify-content: center; }
  .card { background: rgba(30,41,59,0.72); border: 1.5px solid #334155; border-radius: 18px; padding: 28px 34px; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: stretch; }
  .grid3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 26px; }
  .kpi { background: rgba(15,23,42,0.85); border: 1.5px solid #334155; border-top: 5px solid #14b8a6; border-radius: 16px; padding: 26px 28px; }
  .kpi-num { font-size: 56px; font-weight: 900; color: #2dd4bf; line-height: 1.05; }
  .kpi-lbl { font-size: 22px; font-weight: 700; color: #e2e8f0; margin-top: 10px; }
  .kpi-sub { font-size: 18px; color: #94a3b8; margin-top: 6px; }
  .item-title { font-size: 26px; font-weight: 800; color: #5eead4; margin-bottom: 10px; }
  .item-text { font-size: 22px; line-height: 1.48; color: #cbd5e1; }
  .badge-pass { display: inline-block; padding: 6px 14px; border-radius: 8px; background: rgba(34,197,94,0.18); border: 1px solid #22c55e; color: #86efac; font-weight: 800; font-size: 20px; }
  .badge-fail { display: inline-block; padding: 6px 14px; border-radius: 8px; background: rgba(239,68,68,0.18); border: 1px solid #ef4444; color: #fca5a5; font-weight: 800; font-size: 20px; }
  .badge-warn { display: inline-block; padding: 6px 14px; border-radius: 8px; background: rgba(245,158,11,0.18); border: 1px solid #f59e0b; color: #fcd34d; font-weight: 800; font-size: 20px; }
  pre { margin: 0; font-family: Consolas, monospace; font-size: 21px; line-height: 1.45; color: #e2e8f0; white-space: pre-wrap; }
  .kv { display: flex; justify-content: space-between; border-bottom: 1px solid #334155; padding: 10px 0; font-size: 21px; }
  .kv-k { color: #94a3b8; font-weight: 600; }
  .kv-v { color: #f8fafc; font-weight: 700; font-family: Consolas, monospace; }
  .footer { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #1e293b; padding-top: 16px; font-size: 18px; color: #64748b; }
  table { width: 100%; border-collapse: collapse; font-size: 18px; }
  th, td { border: 1px solid #334155; padding: 8px 12px; text-align: left; }
  th { background: #1e293b; color: #5eead4; font-weight: 800; }
</style>
</head>
<body>
  <div class="canvas">
    <div>
      <div class="topbar">
        <span class="pill">${stepBadge}</span>
        <span class="brand">Patram Innovision Hackathon · Track 1</span>
      </div>
      <h1>${title}</h1>
    </div>
    <div class="main">${bodyHtml}</div>
    <div class="footer">
      <span>${footerNote}</span>
      <span>GitHub: Hariharan-1808/patram-solarsettle</span>
    </div>
  </div>
</body>
</html>`;
}

async function getWavDurationSec(wavPath) {
  const buf = await fs.readFile(wavPath);
  const byteRate = buf.readUInt32LE(28);
  const dataMarkerIdx = buf.indexOf(Buffer.from('data'));
  if (dataMarkerIdx < 0 || byteRate === 0) throw new Error(`Invalid WAV chunk in ${wavPath}`);
  const dataSize = buf.readUInt32LE(dataMarkerIdx + 4);
  return dataSize / byteRate;
}

async function synthesizeWav(text, wavPath) {
  const psScript = path.join(TMP, 'tts.ps1');
  const escapedText = text.replace(/'/g, "''");
  const script = `
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.Rate = 1
$s.Volume = 100
$s.SetOutputToWaveFile('${wavPath.replace(/'/g, "''")}')
$s.Speak('${escapedText}')
$s.Dispose()
`;
  await fs.writeFile(psScript, script, 'utf8');
  await execFileAsync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', psScript]);
}

async function renderHtmlPng(browserPath, htmlStr, pngPath) {
  const htmlFile = pngPath.replace(/\.png$/i, '.html');
  await fs.writeFile(htmlFile, htmlStr, 'utf8');
  await execFileAsync(browserPath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--window-size=1920,1080',
    '--force-device-scale-factor=1',
    `--screenshot=${pngPath}`,
    'file:///' + htmlFile.replace(/\\/g, '/'),
  ]);
}

async function main() {
  await fs.mkdir(TMP, { recursive: true });
  const browser = await findBrowser();

  const shotP05Uri = await toDataUri(
    'C:\\Users\\phari\\.gemini\\antigravity\\brain\\c92f40fe-0867-4951-b0e2-c2df554ec2b9\\browser_evidence\\70277dc4-4893-4c1c-8106-2e31f1680f02\\final_step_243.png'
  );
  const shotP12Uri = await toDataUri(
    'C:\\Users\\phari\\.gemini\\antigravity\\brain\\c92f40fe-0867-4951-b0e2-c2df554ec2b9\\browser_evidence\\70277dc4-4893-4c1c-8106-2e31f1680f02\\final_step_401.png'
  );

  const scenes = [
    {
      id: 's1',
      narration:
        'Under India’s PM Surya Ghar rooftop solar scheme, state utilities verify millions of subsidy applications manually across three mismatched documents: an electricity bill, a two-page DCR and net-metering packet, and a cancelled bank cheque. None of the eighteen pre-made Playground templates cover clean-energy subsidies. So I built SolarSettle, an automated paperwork audit running natively on BharatGen Patram 1.5.',
      html: slideShell(
        '01 · PROBLEM & IMPACT',
        'SolarSettle: PM Surya Ghar Subsidy & Net-Metering Audit',
        `
        <div class="grid3" style="margin-bottom:28px;">
          <div class="card">
            <div class="item-title">1. DISCOM Electricity Bill</div>
            <div class="item-text">Bilingual Hindi &amp; English utility headers, Consumer CA No., Domestic vs. Commercial tariff, Sanctioned kW load, and Billing Date.</div>
          </div>
          <div class="card">
            <div class="item-title">2. DCR + Commissioning (2p PDF)</div>
            <div class="item-text">Vendor mod-36 GSTIN, Made-in-India DCR cell compliance, module serial table, installed kWp, and official DISCOM Engineer Seal.</div>
          </div>
          <div class="card">
            <div class="item-title">3. Cancelled Bank Cheque</div>
            <div class="item-text">Beneficiary Account Holder Name matching consumer name, 11-character IFSC code, and stamped or handwritten CANCELLED mark.</div>
          </div>
        </div>
        <div class="card" style="border-left: 6px solid #14b8a6;">
          <div class="item-title" style="color:#fff;">100% Original Indian Public-Sector Workflow Outside All 18 Pre-Made Templates</div>
          <div class="item-text">Prevents non-DCR imported panels, over-capacity installs exceeding sanctioned load, commercial claims, third-party cheques, and invalid GSTIN or IFSC payouts.</div>
        </div>`
      ),
    },
    {
      id: 's2',
      narration:
        'Here is our exported SolarSettle workflow running live in BharatGen Playground. Three Patram 1.5 extraction stages cost just fifteen credits per packet. Those extracted fields feed fifteen deterministic zero-credit policy rules—including Indian GSTIN checksum, IFSC validation, fuzzy name matching, load-capacity limits, and a high-capacity formula that escalates installations of four kilowatts or more to Senior DISCOM Field Audit.',
      html: slideShell(
        '02 · ARCHITECTURE IN PATRAM PLAYGROUND',
        '3 AI Stages (15 Credits) + 15 Zero-Credit Deterministic Checks',
        `
        <div class="grid2">
          <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <div class="item-title">Workflow Pipeline (solarsettle-workflow.json)</div>
              <pre style="background:#0b1120;padding:20px;border-radius:12px;border:1px solid #334155;font-size:19px;">[d1: DISCOM Bill]      ─▶ [e1: 6 fields] ─┐
[d2: DCR + Comm (2p)]  ─▶ [e2: 7 fields] ─┼─▶ [c1: 15 Free Checks]
[d3: Cancelled Cheque] ─▶ [e3: 4 fields] ─┘         │
                                                    ▼
                                          [r1: Officer Review]
                                                    │
                       if installed_kw &gt;= 4.0 (High)▼
                                     [r2: Senior DISCOM Field Audit]</pre>
            </div>
            <div style="margin-top:20px;">
              <div class="kv"><span class="kv-k">Patram 1.5 Credit Cost</span><span class="kv-v">15 credits / packet (e1, e2, e3)</span></div>
              <div class="kv"><span class="kv-k">Check &amp; Review Cost</span><span class="kv-v">0 credits (Free deterministic engine)</span></div>
              <div class="kv" style="border-bottom:none;"><span class="kv-k">Calibration Fix (P01 v0→v1)</span><span class="kv-v">payee_name → account_holder_name</span></div>
            </div>
          </div>
          <div class="card" style="display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f8fafc;">
            <img src="${shotP05Uri}" style="max-height:610px;border-radius:10px;border:2px solid #cbd5e1;" />
            <div style="color:#334155;font-size:17px;font-weight:700;margin-top:10px;">Actual BharatGen Playground Session (SolarSettle - PM Surya Ghar Audit)</div>
          </div>
        </div>`
      ),
    },
    {
      id: 's3',
      narration:
        'Let us look at live test packet P05 from UPPCL Lucknow. Patram 1.5 reads the bilingual Hindi and English bill cleanly, extracts the Consumer Number, Domestic tariff, and two-point-five kilowatt load, inspects the two-page DCR certificate and DISCOM engineer seal, verifies Punjab National Bank IFSC, and approves all fifteen rules in roughly three seconds per stage.',
      html: slideShell(
        '03 · LIVE RUN DEMO: CASE P05 (BILINGUAL PASS)',
        'P05: Bilingual Hindi + English UPPCL Packet → Out Approve (15/15)',
        `
        <div class="grid2">
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
              <span class="item-title" style="margin:0;">Observed Patram 1.5 Outputs (910 → 895 credits)</span>
              <span class="badge-pass">✓ 15 Passed · 0 Flag · 0 Fail</span>
            </div>
            <div class="kv"><span class="kv-k">e1 · Consumer Name (Hindi ignored)</span><span class="kv-v">"Ananya Verma" (3.3s)</span></div>
            <div class="kv"><span class="kv-k">e1 · Tariff Category</span><span class="kv-v">"LMV-1 Domestic (घरेलू)"</span></div>
            <div class="kv"><span class="kv-k">e1 · Sanctioned Load</span><span class="kv-v">2.5 kW</span></div>
            <div class="kv"><span class="kv-k">e2 · Vendor GSTIN (mod-36 valid)</span><span class="kv-v">"09AABCG2291L1ZD" (3.3s)</span></div>
            <div class="kv"><span class="kv-k">e2 · DCR Domestic &amp; Stamp</span><span class="kv-v">yes / yes · 2.0 kWp</span></div>
            <div class="kv"><span class="kv-k">e3 · Account Holder &amp; IFSC</span><span class="kv-v">"Ananya Verma" · "PUNB0142800" (3.0s)</span></div>
            <div class="kv" style="border-bottom:none;"><span class="kv-k">c1 · Audit Tier &amp; r2 Route</span><span class="kv-v">Standard → r2 Skipped</span></div>
          </div>
          <div class="card" style="background:#0f172a;display:flex;flex-direction:column;justify-content:center;gap:16px;">
            <div class="item-title">Why P05 Matters</div>
            <div class="item-text">• Bilingual Devanagari headings (<em>उपभोक्ता का नाम, घरेलू</em>) did not corrupt English name matching or tariff classification.</div>
            <div class="item-text">• Two-page PDF (DCR Certificate + Joint Commissioning Report) ran in one 5-credit batch call (<code>pages: all</code>).</div>
            <div class="item-text">• Overall Decision: <strong style="color:#86efac;">Out Approve · Passes every check</strong>.</div>
          </div>
        </div>`
      ),
    },
    {
      id: 's4',
      narration:
        'Now look at P14 from BESCOM Mysuru, where five kilowatts were installed on a three-kilowatt sanctioned meter. Patram immediately catches the five greater than three capacity violation and blocks approval, while our high-capacity formula automatically activates the Senior DISCOM Field Audit branch. On P08, Patram even cleared a faded photocopy with handwritten cursive pen strokes, and on P20 it rejected a retail store receipt decoy.',
      html: slideShell(
        '04 · ESCALATION & STRESS TESTS: P14, P08, P20',
        'Over-Capacity Block + Senior Audit (P14) & Visual Stress Cases',
        `
        <div class="grid2">
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
              <span class="item-title" style="margin:0;">P14: Over-Capacity + Senior Audit</span>
              <span class="badge-fail">✕ Reject · r2 Activated</span>
            </div>
            <div class="kv"><span class="kv-k">Sanctioned vs Installed</span><span class="kv-v">3.0 kW vs 5.0 kW (5 &gt; 3 FAIL)</span></div>
            <div class="kv"><span class="kv-k">Computed Audit Tier</span><span class="kv-v">High (&gt;= 4.0 kW)</span></div>
            <div class="kv"><span class="kv-k">r2 Senior Field Audit</span><span class="kv-v">Triggered automatically → Done</span></div>
            <div class="kv" style="border-bottom:none;"><span class="kv-k">Latencies (e1/e2/e3)</span><span class="kv-v">1.7s / 2.4s / 1.2s</span></div>
            <div style="margin-top:20px;display:flex;justify-content:center;">
              <img src="${shotP12Uri}" style="max-height:310px;border-radius:10px;border:1.5px solid #475569;" />
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:22px;">
            <div class="card" style="flex:1;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span class="item-title" style="margin:0;">P08: Photocopy + Pen Ink</span>
                <span class="badge-pass">✓ 15 / 15 Approve</span>
              </div>
              <div class="item-text">Low-contrast grayscale WBSEDCL scan with handwritten cursive <em>"Cancelled"</em> pen strokes passed 100% accurately.</div>
            </div>
            <div class="card" style="flex:1;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span class="item-title" style="margin:0;">P10 &amp; P11: Missing Seal / Cancel</span>
                <span class="badge-warn">⚠ Human Review</span>
              </div>
              <div class="item-text">Blank DISCOM engineer seal box (P10) and unmarked bank cheque (P11) accurately routed to <em>Marked for human review</em>.</div>
            </div>
            <div class="card" style="flex:1;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span class="item-title" style="margin:0;">P20: Store Receipt Decoy</span>
                <span class="badge-fail">✕ Reject (r_ifsc_present)</span>
              </div>
              <div class="item-text">Unrelated electronics tax receipt returned blank cheque fields and failed safely without hallucinating fake IFSC digits.</div>
            </div>
          </div>
        </div>`
      ),
    },
    {
      id: 's5',
      narration:
        'Across all twenty pre-declared packets totaling three hundred credits, Patram 1.5 achieved ninety-nine point one-two percent field accuracy across three hundred forty fields, and one hundred percent recall across all eight ineligible fraud cases. Every single extraction error across the benchmark was a lookalike zero-versus-O or I-versus-one character in an IFSC or GSTIN code—and one hundred percent of those were caught before approval by our deterministic validators. Thank you for watching!',
      html: slideShell(
        '05 · 20-CASE EVALUATION & KEY DISCOVERY',
        '99.12% Field Accuracy · 100% Reject Recall · Zero Leakage',
        `
        <div class="grid3" style="margin-bottom:24px;">
          <div class="kpi"><div class="kpi-num">99.12%</div><div class="kpi-lbl">337 / 340 Fields Exact</div><div class="kpi-sub">Across 12 DISCOMs &amp; 10 Indian banks</div></div>
          <div class="kpi"><div class="kpi-num">100.0%</div><div class="kpi-lbl">8 / 8 Hard Fails Caught</div><div class="kpi-sub">Zero false approvals on ineligible claims</div></div>
          <div class="kpi"><div class="kpi-num">3 / 3</div><div class="kpi-lbl">OCR Homoglyphs Blocked</div><div class="kpi-sub">valid:ifsc &amp; valid:gstin caught 0↔O / I↔1</div></div>
        </div>
        <div class="grid2">
          <div class="card">
            <div class="item-title">Honest Error Analysis</div>
            <div class="item-text" style="font-size:20px;">
              • <strong>Alphanumeric Homoglyphs (P04, P07, P12):</strong> Patram confused <code>BARB0</code>→<code>BARBO</code>, <code>FDRL0</code>→<code>FDRLO</code>, and skewed <code>AAACI</code>→<code>AAAC1</code>. Zero-credit IFSC/GSTIN rules stopped 100% of silent payout errors.<br/><br/>
              • <strong>Name Initials (P09):</strong> Patram normalized <code>S. Meenakshi</code> ↔ <code>Meenakshi Sundaram</code> cleanly as a South Indian match.<br/><br/>
              • <strong>Fast Latency:</strong> Avg <code>2.41s</code> Bill · <code>2.77s</code> DCR+Comm · <code>1.95s</code> Cheque (300 credits total; 670 left).
            </div>
          </div>
          <div class="card">
            <div class="item-title">Submitted Track 1 Package</div>
            <div class="kv"><span class="kv-k">Exported Workflow</span><span class="kv-v">solarsettle-workflow.json</span></div>
            <div class="kv"><span class="kv-k">Ground Truth Plan</span><span class="kv-v">GROUND_TRUTH_PLAN.md</span></div>
            <div class="kv"><span class="kv-k">Benchmark Dataset</span><span class="kv-v">20 packets (60 PDFs, 80 pages)</span></div>
            <div class="kv"><span class="kv-k">Results Matrix</span><span class="kv-v">RESULTS_TABLE.md</span></div>
            <div class="kv" style="border-bottom:none;"><span class="kv-k">2-Page Report PDF</span><span class="kv-v">SolarSettle_Project_Report.pdf</span></div>
          </div>
        </div>`
      ),
    },
  ];

  const mode = process.argv[2] || 'all';
  const segmentPaths = [];
  let totalDur = 0;
  for (const sc of scenes) {
    const pngPath = path.join(TMP, `${sc.id}.png`);
    const wavPath = path.join(TMP, `${sc.id}.wav`);
    const mp4Path = path.join(TMP, `${sc.id}.mp4`);

    if (mode === 'all' || mode === '--tts-only') {
      await synthesizeWav(sc.narration, wavPath);
      console.log(`Synthesized ${sc.id}.wav`);
    }
    if (mode === '--tts-only') continue;

    await renderHtmlPng(browser, sc.html, pngPath);
    const dur = (await getWavDurationSec(wavPath)) + 0.7;
    totalDur += dur;

    await execFileAsync(ffmpegPath, [
      '-y',
      '-loop', '1',
      '-framerate', '15',
      '-i', pngPath,
      '-i', wavPath,
      '-c:v', 'libx264',
      '-tune', 'stillimage',
      '-preset', 'veryfast',
      '-t', dur.toFixed(2),
      '-pix_fmt', 'yuv420p',
      '-vf', 'scale=1920:1080',
      '-r', '30',
      '-c:a', 'aac',
      '-b:a', '128k',
      mp4Path,
    ]);
    segmentPaths.push(mp4Path);
    console.log(`Built ${sc.id}.mp4 (${dur.toFixed(1)}s)`);
  }

  if (mode === '--tts-only') {
    console.log('TTS synthesis complete.');
    return;
  }

  const concatTxt = path.join(TMP, 'concat.txt');
  await fs.writeFile(
    concatTxt,
    segmentPaths.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'),
    'utf8'
  );

  const outMp4 = path.join(ROOT, 'SolarSettle_Demo_Video.mp4');
  await execFileAsync(ffmpegPath, [
    '-y',
    '-f', 'concat',
    '-safe', '0',
    '-i', concatTxt,
    '-c', 'copy',
    outMp4,
  ]);

  const stat = await fs.stat(outMp4);
  console.log(`\nDONE! ${outMp4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB, ~${totalDur.toFixed(1)}s total)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
