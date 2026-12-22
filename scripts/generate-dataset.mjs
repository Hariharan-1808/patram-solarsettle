import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { PDFDocument } from 'pdf-lib';

const execFileAsync = promisify(execFile);

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'dataset');
const TMP_DIR = path.join(ROOT, '.tmp_html');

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
  throw new Error('No Chromium/Edge executable found for PDF rendering.');
}

// Official Indian GSTIN Mod-36 checksum generator
const GSTIN_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function computeGstin(prefix14) {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const code = GSTIN_CHARS.indexOf(prefix14[i]);
    if (code < 0) throw new Error(`Bad GSTIN char at ${i}: ${prefix14}`);
    const factor = i % 2 === 0 ? 1 : 2;
    const prod = code * factor;
    sum += Math.floor(prod / 36) + (prod % 36);
  }
  const checkIdx = (36 - (sum % 36)) % 36;
  return prefix14 + GSTIN_CHARS[checkIdx];
}

function makeBadGstin(prefix14) {
  const valid = computeGstin(prefix14);
  const badIdx = (GSTIN_CHARS.indexOf(valid[14]) + 7) % 36;
  return prefix14 + GSTIN_CHARS[badIdx];
}

// 20 synthetic test cases matching GROUND_TRUTH_PLAN.md
const CASES = [
  {
    id: 'P01',
    bucket: 'APPROVE',
    discom: 'TANGEDCO (Tamil Nadu Generation & Distribution Corp.)',
    stateCode: '33',
    consumerName: 'Aravind Subramanian',
    commApplicantName: 'Aravind Subramanian',
    payeeName: 'Aravind Subramanian',
    consumerNo: '041092837461',
    commConsumerNo: '041092837461',
    tariff: 'Domestic (Residential) LT-IA',
    sanctionedKw: 4.0,
    installedKw: 3.0,
    billDate: '12/08/2026',
    commDate: '19/10/2026',
    address: '42 Anna Nagar West, Chennai, Tamil Nadu - 600040',
    vendorName: 'Cauvery SunGrid Solar Pvt Ltd',
    vendorPan: 'AAACC4128F',
    panelBrand: 'Waaree Energies Ltd.',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'State Bank of India',
    ifsc: 'SBIN0004821',
    accountNo: '309184726510',
    cancelledMode: 'stamp',
    bilingual: false,
    visualEffect: 'clean',
  },
  {
    id: 'P02',
    bucket: 'APPROVE',
    discom: 'MSEDCL (Mahavitaran)',
    stateCode: '27',
    consumerName: 'Priya Deshmukh',
    commApplicantName: 'Priya Deshmukh',
    payeeName: 'Priya Deshmukh',
    consumerNo: '170048291045',
    commConsumerNo: '170048291045',
    tariff: 'LT-1B Domestic (Residential)',
    sanctionedKw: 3.0,
    installedKw: 2.0,
    billDate: '05/09/2026',
    commDate: '14/11/2026',
    address: '18 Kothrud, Lane 3, Pune, Maharashtra - 411038',
    vendorName: 'Sahyadri CleanWatt Energy LLP',
    vendorPan: 'AABCS8821K',
    panelBrand: 'Vikram Solar Ltd.',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'HDFC Bank',
    ifsc: 'HDFC0001204',
    accountNo: '50100482917362',
    cancelledMode: 'stamp',
    bilingual: false,
    visualEffect: 'clean',
  },
  {
    id: 'P03',
    bucket: 'APPROVE',
    discom: 'BESCOM (Bangalore Electricity Supply Co.)',
    stateCode: '29',
    consumerName: 'Nandini Rao',
    commApplicantName: 'Nandini Rao',
    payeeName: 'Nandini Rao',
    consumerNo: '551920483712',
    commConsumerNo: '551920483712',
    tariff: 'LT-2(a) Domestic (Residential)',
    sanctionedKw: 2.0,
    installedKw: 1.5,
    billDate: '19/08/2026',
    commDate: '02/11/2026',
    address: '204 Indiranagar 12th Main, Bengaluru, Karnataka - 560038',
    vendorName: 'Deccan HelioPower Systems',
    vendorPan: 'AAACD5190M',
    panelBrand: 'Tata Power Solar Systems',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'ICICI Bank',
    ifsc: 'ICIC0000391',
    accountNo: '039101504821',
    cancelledMode: 'stamp',
    bilingual: false,
    visualEffect: 'clean',
  },
  {
    id: 'P04',
    bucket: 'APPROVE',
    discom: 'UGVCL (Uttar Gujarat Vij Company Ltd.)',
    stateCode: '24',
    consumerName: 'Harshvardhan Patel',
    commApplicantName: 'Harshvardhan Patel',
    payeeName: 'Harshvardhan Patel',
    consumerNo: '290184756201',
    commConsumerNo: '290184756201',
    tariff: 'RGP Domestic (Residential)',
    sanctionedKw: 4.0,
    installedKw: 3.5, // tests >3 kW ₹78,000 subsidy cap without >=4.0 High risk trigger
    billDate: '01/09/2026',
    commDate: '22/10/2026',
    address: '11 Satellite Road, Ahmedabad, Gujarat - 380015',
    vendorName: 'SuryaKiran Renewables Pvt Ltd',
    vendorPan: 'AAACS7714R',
    panelBrand: 'Adani Solar (Mundra)',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'Bank of Baroda',
    ifsc: 'BARB0SATELL',
    accountNo: '24910100048219',
    cancelledMode: 'stamp',
    bilingual: false,
    visualEffect: 'clean',
  },
  {
    id: 'P05',
    bucket: 'APPROVE',
    discom: 'UPPCL (Madhyanchal Vidyut Vitran Nigam)',
    stateCode: '09',
    consumerName: 'Ananya Verma',
    hindiName: 'अनन्या वर्मा',
    commApplicantName: 'Ananya Verma',
    payeeName: 'Ananya Verma',
    consumerNo: '782910465281',
    commConsumerNo: '782910465281',
    tariff: 'LMV-1 Domestic (घरेलू)',
    sanctionedKw: 2.5,
    installedKw: 2.0,
    billDate: '10/09/2026',
    commDate: '28/10/2026',
    address: 'B-14 Gomti Nagar, Lucknow, Uttar Pradesh - 226010',
    vendorName: 'Ganga Solar Tech Solutions',
    vendorPan: 'AABCG2291L',
    panelBrand: 'Saatvik Green Energy',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'Punjab National Bank',
    ifsc: 'PUNB0142800',
    accountNo: '1428000109283741',
    cancelledMode: 'stamp',
    bilingual: true,
    visualEffect: 'clean',
  },
  {
    id: 'P06',
    bucket: 'APPROVE',
    discom: 'PSPCL (Punjab State Power Corp. Ltd.)',
    stateCode: '03',
    consumerName: 'Gurpreet Singh Gill',
    commApplicantName: 'Gurpreet Singh Gill',
    payeeName: 'Gurpreet Singh Gill',
    consumerNo: '300491827364',
    commConsumerNo: '300491827364',
    tariff: 'DS Domestic (Residential)',
    sanctionedKw: 3.0,
    installedKw: 3.0, // exact boundary
    billDate: '14/09/2026',
    commDate: '05/11/2026',
    address: '89 Sarabha Nagar, Ludhiana, Punjab - 141001',
    vendorName: 'Satluj SunTech Engineers',
    vendorPan: 'AAACS3309D',
    panelBrand: 'RenewSys India Pvt Ltd',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'Canara Bank',
    ifsc: 'CNRB0002914',
    accountNo: '2914101048291',
    cancelledMode: 'stamp',
    bilingual: false,
    visualEffect: 'clean',
  },
  {
    id: 'P07',
    bucket: 'APPROVE',
    discom: 'BSES Rajdhani Power Limited',
    stateCode: '07',
    consumerName: 'Rohan Malhotra',
    hindiName: 'रोहन मल्होत्रा',
    commApplicantName: 'Rohan Malhotra',
    payeeName: 'Rohan Malhotra',
    consumerNo: '150928374610',
    commConsumerNo: '150928374610',
    tariff: 'Domestic (Residential) Single Point',
    sanctionedKw: 3.0,
    installedKw: 2.0,
    billDate: '08/09/2026',
    commDate: '11/11/2026',
    address: 'D-27 Saket, New Delhi - 110017',
    vendorName: 'Indraprastha Solar Works',
    vendorPan: 'AAACI6021H',
    panelBrand: 'Waaree Energies Ltd.',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'Axis Bank',
    ifsc: 'UTIB0000812',
    accountNo: '918010048291034',
    cancelledMode: 'stamp',
    bilingual: true,
    visualEffect: 'skew_shadow',
  },
  {
    id: 'P08',
    bucket: 'APPROVE',
    discom: 'WBSEDCL (West Bengal State Electricity)',
    stateCode: '19',
    consumerName: 'Debashish Chatterjee',
    commApplicantName: 'Debashish Chatterjee',
    payeeName: 'Debashish Chatterjee',
    consumerNo: '400291837465',
    commConsumerNo: '400291837465',
    tariff: 'Domestic (Urban) LT',
    sanctionedKw: 4.0,
    installedKw: 3.0,
    billDate: '22/08/2026',
    commDate: '18/10/2026',
    address: '12 Salt Lake Sector II, Kolkata, West Bengal - 700091',
    vendorName: 'Bengal GreenRoof Energy Pvt Ltd',
    vendorPan: 'AABCB4418N',
    panelBrand: 'Vikram Solar Ltd.',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'Indian Bank',
    ifsc: 'IDIB000S104',
    accountNo: '64829104721',
    cancelledMode: 'handwritten',
    bilingual: false,
    visualEffect: 'photocopy',
  },
  {
    id: 'P09',
    bucket: 'FLAG',
    discom: 'TANGEDCO (Madurai Metro)',
    stateCode: '33',
    consumerName: 'S. Meenakshi',
    commApplicantName: 'S. Meenakshi',
    payeeName: 'Meenakshi Sundaram', // initial/surname variation -> soft flag
    consumerNo: '059182736450',
    commConsumerNo: '059182736450',
    tariff: 'Domestic (Residential) LT-IA',
    sanctionedKw: 3.0,
    installedKw: 2.0,
    billDate: '11/09/2026',
    commDate: '30/10/2026',
    address: '7 Anna Bus Stand Road, Madurai, Tamil Nadu - 625020',
    vendorName: 'Vaigai Solar Grids LLP',
    vendorPan: 'AABCV9012P',
    panelBrand: 'Tata Power Solar Systems',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'Indian Bank',
    ifsc: 'IDIB000M021',
    accountNo: '71029384756',
    cancelledMode: 'stamp',
    bilingual: false,
    visualEffect: 'clean',
  },
  {
    id: 'P10',
    bucket: 'FLAG',
    discom: 'JVVNL (Jaipur Vidyut Vitran Nigam)',
    stateCode: '08',
    consumerName: 'Mahendra Singh Rathore',
    hindiName: 'महेंद्र सिंह राठौर',
    commApplicantName: 'Mahendra Singh Rathore',
    payeeName: 'Mahendra Singh Rathore',
    consumerNo: '210948573620',
    commConsumerNo: '210948573620',
    tariff: 'Domestic (Residential)',
    sanctionedKw: 3.5,
    installedKw: 3.0,
    billDate: '04/09/2026',
    commDate: '25/10/2026',
    address: '56 Vaishali Nagar, Jaipur, Rajasthan - 302021',
    vendorName: 'Thar Helios Engineering Co.',
    vendorPan: 'AAACT7182B',
    panelBrand: 'Waaree Energies Ltd.',
    dcrCompliant: true,
    stampPresent: false, // missing engineer stamp/signature -> soft flag
    bankName: 'State Bank of India',
    ifsc: 'SBIN0031092',
    accountNo: '38291047561',
    cancelledMode: 'stamp',
    bilingual: true,
    visualEffect: 'clean',
  },
  {
    id: 'P11',
    bucket: 'FLAG',
    discom: 'TGSPDCL (Telangana Southern Power)',
    stateCode: '36',
    consumerName: 'Kavitha Reddy',
    commApplicantName: 'Kavitha Reddy',
    payeeName: 'Kavitha Reddy',
    consumerNo: '810293847512',
    commConsumerNo: '810293847512',
    tariff: 'LT-I(B) Domestic',
    sanctionedKw: 3.0,
    installedKw: 2.0,
    billDate: '16/09/2026',
    commDate: '09/11/2026',
    address: '9-4 Jubilee Hills, Hyderabad, Telangana - 500033',
    vendorName: 'Deccan RayTech Pvt Ltd',
    vendorPan: 'AAACD8843F',
    panelBrand: 'Premier Energies Ltd.',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'Union Bank of India',
    ifsc: 'UBIN0814291',
    accountNo: '142910100048291',
    cancelledMode: 'none', // unmarked cheque -> soft flag
    bilingual: false,
    visualEffect: 'clean',
  },
  {
    id: 'P12',
    bucket: 'FLAG',
    discom: 'KSEB (Kerala State Electricity Board)',
    stateCode: '32',
    consumerName: 'Thomas Varghese Kurian',
    commApplicantName: 'Thomas Kurian', // minor name omission + >=4 kW High risk audit
    payeeName: 'Thomas Varghese Kurian',
    consumerNo: '115672839401',
    commConsumerNo: '115672839401',
    tariff: 'LT-1A Domestic (Residential)',
    sanctionedKw: 5.0,
    installedKw: 4.5, // triggers r_audit_tier = High -> Senior Field Audit (r2)
    billDate: '21/08/2026',
    commDate: '12/11/2026',
    address: '33 Edappally North, Kochi, Kerala - 682024',
    vendorName: 'Malabar SunWave Systems',
    vendorPan: 'AABCM5193Q',
    panelBrand: 'Vikram Solar Ltd.',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'Federal Bank',
    ifsc: 'FDRL0001048',
    accountNo: '10480100293847',
    cancelledMode: 'stamp',
    bilingual: false,
    visualEffect: 'clean',
  },
  {
    id: 'P13',
    bucket: 'FAIL',
    discom: 'MSEDCL (Nagpur Urban)',
    stateCode: '27',
    consumerName: 'Sandeep Kulkarni',
    commApplicantName: 'Sandeep Kulkarni',
    payeeName: 'Sandeep Kulkarni',
    consumerNo: '420193847562',
    commConsumerNo: '420193847562',
    tariff: 'LT-1B Domestic (Residential)',
    sanctionedKw: 3.0,
    installedKw: 3.0,
    billDate: '02/09/2026',
    commDate: '20/10/2026',
    address: '15 Dharampeth, Nagpur, Maharashtra - 440010',
    vendorName: 'Vidarbha Solar Solutions',
    vendorPan: 'AAACV4410G',
    panelBrand: 'GlobalSun Modules (Shenzhen Import)',
    dcrCompliant: false, // NON-DCR IMPORTED CELLS -> FAIL
    stampPresent: true,
    bankName: 'Bank of Maharashtra',
    ifsc: 'MAHB0000412',
    accountNo: '60291837465',
    cancelledMode: 'stamp',
    bilingual: false,
    visualEffect: 'clean',
  },
  {
    id: 'P14',
    bucket: 'FAIL',
    discom: 'BESCOM (Mysuru Division)',
    stateCode: '29',
    consumerName: 'Chetan Gowda',
    commApplicantName: 'Chetan Gowda',
    payeeName: 'Chetan Gowda',
    consumerNo: '620194857361',
    commConsumerNo: '620194857361',
    tariff: 'LT-2(a) Domestic',
    sanctionedKw: 3.0,
    installedKw: 5.0, // OVER CAPACITY (5.0 > 3.0) -> FAIL
    billDate: '10/08/2026',
    commDate: '15/10/2026',
    address: '88 Vijayanagar Stage 2, Mysuru, Karnataka - 570017',
    vendorName: 'Kaveri CleanGrid Pvt Ltd',
    vendorPan: 'AAACK7712M',
    panelBrand: 'Waaree Energies Ltd.',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'Canara Bank',
    ifsc: 'CNRB0001824',
    accountNo: '1824101039485',
    cancelledMode: 'stamp',
    bilingual: false,
    visualEffect: 'clean',
  },
  {
    id: 'P15',
    bucket: 'FAIL',
    discom: 'TANGEDCO (Coimbatore South)',
    stateCode: '33',
    consumerName: 'Muruganandam K',
    commApplicantName: 'Muruganandam K',
    payeeName: 'Muruganandam K',
    consumerNo: '091827364511',
    commConsumerNo: '091827364511',
    tariff: 'LT-V Commercial Shop', // COMMERCIAL TARIFF -> FAIL
    sanctionedKw: 5.0,
    installedKw: 3.0,
    billDate: '07/09/2026',
    commDate: '29/10/2026',
    address: '102 Cross Cut Road, Gandhipuram, Coimbatore, Tamil Nadu - 641012',
    vendorName: 'Kongu SunPower Pvt Ltd',
    vendorPan: 'AAACK9011C',
    panelBrand: 'Adani Solar (Mundra)',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'Karur Vysya Bank',
    ifsc: 'KVBL0001241',
    accountNo: '1241155000048291',
    cancelledMode: 'stamp',
    bilingual: false,
    visualEffect: 'clean',
  },
  {
    id: 'P16',
    bucket: 'FAIL',
    discom: 'UGVCL (Vadodara Circle)',
    stateCode: '24',
    consumerName: 'Bhavna Mehta',
    commApplicantName: 'Bhavna Mehta',
    payeeName: 'Bhavna Mehta',
    consumerNo: '240918273645',
    commConsumerNo: '240918273645',
    tariff: 'RGP Domestic (Residential)',
    sanctionedKw: 3.0,
    installedKw: 2.0,
    billDate: '12/09/2026',
    commDate: '01/11/2026',
    address: '21 Alkapuri Society, Vadodara, Gujarat - 390007',
    vendorName: 'Narmada HelioWorks LLP',
    vendorPan: 'AAACN3182E',
    forceBadGstin: true, // CORRUPT GSTIN CHECK DIGIT -> FAIL
    panelBrand: 'Waaree Energies Ltd.',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'HDFC Bank',
    ifsc: 'HDFC0000249',
    accountNo: '50100928374612',
    cancelledMode: 'stamp',
    bilingual: false,
    visualEffect: 'clean',
  },
  {
    id: 'P17',
    bucket: 'FAIL',
    discom: 'UPPCL (Kanpur Electric Supply)',
    stateCode: '09',
    consumerName: 'Alok Tiwari',
    hindiName: 'आलोक तिवारी',
    commApplicantName: 'Alok Tiwari',
    payeeName: 'Alok Tiwari',
    consumerNo: '910283746519',
    commConsumerNo: '910283746519',
    tariff: 'LMV-1 Domestic (घरेलू)',
    sanctionedKw: 3.0,
    installedKw: 2.5,
    billDate: '18/08/2026',
    commDate: '27/10/2026',
    address: '41 Swaroop Nagar, Kanpur, Uttar Pradesh - 208002',
    vendorName: 'Awadh SunGrid Systems',
    vendorPan: 'AAACA6104J',
    panelBrand: 'Tata Power Solar Systems',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'State Bank of India',
    ifsc: 'SBIN1004821', // INVALID IFSC (5th char is '1' instead of '0') -> FAIL
    accountNo: '39104827561',
    cancelledMode: 'stamp',
    bilingual: true,
    visualEffect: 'clean',
  },
  {
    id: 'P18',
    bucket: 'FAIL',
    discom: 'BSES Yamuna Power Limited',
    stateCode: '07',
    consumerName: 'Rajesh Kumar Sharma',
    commApplicantName: 'Rajesh Kumar Sharma',
    payeeName: 'Vikram Malhotra', // DIFFERENT PERSON CHEQUE -> HARD FAIL
    consumerNo: '100829374651',
    commConsumerNo: '100829374651',
    tariff: 'Domestic (Residential)',
    sanctionedKw: 3.0,
    installedKw: 3.0,
    billDate: '09/09/2026',
    commDate: '04/11/2026',
    address: '72 Preet Vihar, East Delhi - 110092',
    vendorName: 'Yamuna Solar Corp',
    vendorPan: 'AAACY5019K',
    panelBrand: 'RenewSys India Pvt Ltd',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'ICICI Bank',
    ifsc: 'ICIC0000182',
    accountNo: '018201509283',
    cancelledMode: 'stamp',
    bilingual: false,
    visualEffect: 'clean',
  },
  {
    id: 'P19',
    bucket: 'FAIL',
    discom: 'PSPCL (Patiala Urban)',
    stateCode: '03',
    consumerName: 'Harpreet Kaur Sandhu',
    commApplicantName: 'Harpreet Kaur Sandhu',
    payeeName: 'Harpreet Kaur Sandhu',
    consumerNo: '300458291044',
    commConsumerNo: '998811223344', // CONSUMER NO MISMATCH -> HARD FAIL
    tariff: 'DS Domestic (Residential)',
    sanctionedKw: 4.0,
    installedKw: 3.0,
    billDate: '15/08/2026',
    commDate: '16/10/2026',
    address: '19 Model Town, Patiala, Punjab - 147001',
    vendorName: 'Punjab SunVolt Pvt Ltd',
    vendorPan: 'AAACP8491H',
    panelBrand: 'Saatvik Green Energy',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'Punjab National Bank',
    ifsc: 'PUNB0041900',
    accountNo: '0419000108293741',
    cancelledMode: 'stamp',
    bilingual: false,
    visualEffect: 'clean',
  },
  {
    id: 'P20',
    bucket: 'FAIL',
    discom: 'BESCOM (Bengaluru East)',
    stateCode: '29',
    consumerName: 'Siddharth Nair',
    commApplicantName: 'Siddharth Nair',
    payeeName: 'Siddharth Nair',
    consumerNo: '551988442211',
    commConsumerNo: '551988442211',
    tariff: 'LT-2(a) Domestic (Residential)',
    sanctionedKw: 3.0,
    installedKw: 2.0,
    billDate: '13/09/2026',
    commDate: '07/11/2026',
    address: '512 Whitefield Main Rd, Bengaluru, Karnataka - 560066',
    vendorName: 'Deccan HelioPower Systems',
    vendorPan: 'AAACD5190M',
    panelBrand: 'Waaree Energies Ltd.',
    dcrCompliant: true,
    stampPresent: true,
    bankName: 'HDFC Bank',
    ifsc: 'HDFC0001829',
    accountNo: '50100182937461',
    cancelledMode: 'decoy_receipt', // WRONG DOC UPLOADED IN d3 -> HARD FAIL
    bilingual: false,
    visualEffect: 'clean',
  },
];

function wrapVisual(innerHtml, effect, tiltDeg = 0) {
  let wrapperStyle = '';
  let overlay = '';
  if (effect === 'skew_shadow') {
    wrapperStyle = `transform: rotate(${tiltDeg}deg) scale(0.95); box-shadow: 0 12px 30px rgba(0,0,0,0.22);`;
    overlay = `<div style="position:fixed;inset:0;pointer-events:none;background:radial-gradient(circle at 82% 18%, rgba(255,244,214,0.12) 0%, rgba(45,30,10,0.22) 95%);"></div>`;
  } else if (effect === 'photocopy') {
    wrapperStyle = `filter: grayscale(88%) contrast(74%) brightness(106%);`;
    overlay = `<div style="position:fixed;inset:0;pointer-events:none;background-image:radial-gradient(rgba(0,0,0,0.06) 1px, transparent 0);background-size:9px 9px;"></div>`;
  }
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page { size: A4; margin: 12mm; }
  * { box-sizing: border-box; font-family: 'Segoe UI', 'Noto Sans Devanagari', Arial, sans-serif; }
  body { margin: 0; padding: 12px; background: #fff; color: #111827; font-size: 13px; }
  .sheet { border: 1.5px solid #1e293b; padding: 18px 22px; background: #fff; ${wrapperStyle} }
  .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 14px; }
  .title { font-size: 18px; font-weight: 800; color: #0f172a; }
  .sub { font-size: 11px; color: #475569; margin-top: 2px; }
  .badge { padding: 4px 10px; border: 1px solid #0f172a; font-weight: 700; font-size: 11px; background: #f1f5f9; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; margin-bottom: 12px; }
  th, td { border: 1px solid #cbd5e1; padding: 7px 9px; text-align: left; font-size: 12px; }
  th { background: #f8fafc; font-weight: 700; color: #334155; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 18px; margin: 10px 0; }
  .kv { border-bottom: 1px dashed #cbd5e1; padding-bottom: 4px; }
  .k { font-size: 10px; text-transform: uppercase; color: #64748b; letter-spacing: 0.4px; }
  .v { font-size: 13px; font-weight: 700; color: #0f172a; margin-top: 2px; }
  .box { border: 1.5px solid #334155; background: #f8fafc; padding: 10px 12px; margin: 12px 0; }
</style>
</head>
<body>
  <div class="sheet">${innerHtml}</div>
  ${overlay}
</body>
</html>`;
}

function htmlDiscomBill(c) {
  const units = Math.round(c.sanctionedKw * 135);
  const amount = (units * 6.8).toFixed(2);
  const bilingualHeader = c.bilingual ? 'विद्युत देयक / ELECTRICITY BILL' : 'MONTHLY ELECTRICITY BILL';
  const nameDisplay = c.hindiName ? `${c.consumerName} (${c.hindiName})` : c.consumerName;
  return wrapVisual(`
    <div class="hdr">
      <div>
        <div class="title">${c.discom}</div>
        <div class="sub">${bilingualHeader} · PM Surya Ghar Rooftop Eligible Utility Portal</div>
      </div>
      <div class="badge">BILL NO: BL-${c.id}-2026</div>
    </div>

    <div class="grid2">
      <div class="kv"><div class="k">${c.bilingual ? 'उपभोक्ता का नाम / Consumer Name' : 'Consumer Name'}</div><div class="v">${nameDisplay}</div></div>
      <div class="kv"><div class="k">${c.bilingual ? 'खाता संख्या / Consumer / CA Number' : 'Consumer / CA Number'}</div><div class="v">${c.consumerNo}</div></div>
      <div class="kv"><div class="k">${c.bilingual ? 'श्रेणी / Tariff Category' : 'Tariff Category'}</div><div class="v">${c.tariff}</div></div>
      <div class="kv"><div class="k">${c.bilingual ? 'स्वीकृत भार / Sanctioned Load' : 'Sanctioned Load'}</div><div class="v">${c.sanctionedKw.toFixed(1)} kW</div></div>
      <div class="kv"><div class="k">${c.bilingual ? 'बिल दिनांक / Bill Date' : 'Bill Date'}</div><div class="v">${c.billDate}</div></div>
      <div class="kv"><div class="k">Meter Serial No.</div><div class="v">MTR-${c.stateCode}-${c.id}882</div></div>
    </div>

    <div class="kv" style="margin-top:8px;"><div class="k">Installation / Billing Address</div><div class="v" style="font-size:12px;">${c.address}</div></div>

    <table>
      <thead>
        <tr><th>Billing Period</th><th>Previous Reading</th><th>Current Reading</th><th>Units (kWh)</th><th>Energy Charges</th><th>Total Payable</th></tr>
      </thead>
      <tbody>
        <tr><td>Aug - Sep 2026</td><td>14,210</td><td>${14210 + units}</td><td>${units} kWh</td><td>Rs. ${(units * 6.4).toFixed(2)}</td><td><strong>Rs. ${amount}</strong></td></tr>
      </tbody>
    </table>

    <div class="box" style="display:flex;justify-content:space-between;align-items:center;">
      <div>
        <div style="font-weight:700;font-size:12px;">Payment Status: PAID ON TIME · Zero Arrears</div>
        <div style="font-size:11px;color:#475569;">Computer-generated DISCOM statement verified for rooftop solar net-metering eligibility.</div>
      </div>
      <svg width="64" height="64" viewBox="0 0 32 32"><rect width="32" height="32" fill="#fff" stroke="#0f172a"/><rect x="3" y="3" width="8" height="8" fill="#0f172a"/><rect x="21" y="3" width="8" height="8" fill="#0f172a"/><rect x="3" y="21" width="8" height="8" fill="#0f172a"/><rect x="14" y="14" width="5" height="5" fill="#0f172a"/><rect x="21" y="17" width="8" height="3" fill="#0f172a"/><rect x="15" y="4" width="3" height="7" fill="#0f172a"/></svg>
    </div>
  `, c.visualEffect, 3.2);
}

function htmlDcrPage(c, gstin) {
  const numPanels = Math.max(2, Math.round((c.installedKw * 1000) / 540));
  const serialRows = Array.from({ length: Math.min(numPanels, 6) }, (_, idx) => {
    const wp = idx === numPanels - 1 ? Math.round(c.installedKw * 1000 - (numPanels - 1) * 540) : 540;
    const origin = c.dcrCompliant ? 'Made in India (DCR Certified Cell & Module)' : 'Imported Non-DCR Mono-PERC Cell';
    return `<tr><td>${idx + 1}</td><td>${c.panelBrand.slice(0, 3).toUpperCase()}-26-${c.id}-${1001 + idx}</td><td>${Math.max(400, wp)} Wp</td><td>${origin}</td></tr>`;
  }).join('');

  const dcrStatement = c.dcrCompliant
    ? `<div class="box" style="border-color:#166534;background:#f0fdf4;">
         <div style="font-weight:800;color:#14532d;font-size:13px;">DCR COMPLIANCE DECLARATION: MADE IN INDIA CELLS &amp; MODULES (DCR COMPLIANT)</div>
         <div style="font-size:11.5px;color:#166534;margin-top:4px;">We hereby certify under MNRE PM Surya Ghar: Muft Bijli Yojana guidelines that both the Solar PV Cells and Solar PV Modules listed below are manufactured in India (ALMM List-I &amp; Domestic Content Requirement verified).</div>
       </div>`
    : `<div class="box" style="border-color:#991b1b;background:#fef2f2;">
         <div style="font-weight:800;color:#7f1d1d;font-size:13px;">CELL ORIGIN NOTICE: IMPORTED MONO-PERC CELLS (NON-DCR)</div>
         <div style="font-size:11.5px;color:#991b1b;margin-top:4px;">Modules assembled using imported solar PV cells (Non-DCR). Not certified under Domestic Content Requirement for residential subsidy.</div>
       </div>`;

  return wrapVisual(`
    <div class="hdr">
      <div>
        <div class="title">MNRE SOLAR PV DCR CERTIFICATE</div>
        <div class="sub">PM Surya Ghar: Muft Bijli Yojana · Domestic Content Requirement Undertaking</div>
      </div>
      <div class="badge">PAGE 1 OF 2</div>
    </div>

    <div class="grid2">
      <div class="kv"><div class="k">Empanelled EPC Vendor Name</div><div class="v">${c.vendorName}</div></div>
      <div class="kv"><div class="k">Vendor GSTIN</div><div class="v">${gstin}</div></div>
      <div class="kv"><div class="k">Solar PV Module Manufacturer</div><div class="v">${c.panelBrand}</div></div>
      <div class="kv"><div class="k">Total Installed Solar Capacity</div><div class="v">${c.installedKw.toFixed(1)} kWp</div></div>
      <div class="kv"><div class="k">Grid-Tie Inverter Serial No.</div><div class="v">INV-${c.id}-GTI-9921</div></div>
      <div class="kv"><div class="k">DCR Certificate Ref.</div><div class="v">MNRE-DCR-2026-${c.id}</div></div>
    </div>

    ${dcrStatement}

    <table>
      <thead><tr><th>Sl.</th><th>PV Module Serial Number</th><th>Rated Output</th><th>Cell &amp; Module Origin</th></tr></thead>
      <tbody>${serialRows}</tbody>
    </table>

    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:26px;">
      <div style="font-size:11px;color:#475569;">Beneficiary Reference: <strong>${c.commApplicantName}</strong></div>
      <div style="text-align:right;">
        <div style="font-family:cursive;font-size:16px;color:#1e3a8a;">Authorized Signatory</div>
        <div style="border-top:1px solid #334155;padding-top:4px;font-size:11px;font-weight:700;">${c.vendorName} (Authorized Stamp)</div>
      </div>
    </div>
  `, c.visualEffect, -2.5);
}

function htmlCommissioningPage(c) {
  const stampHtml = c.stampPresent
    ? `<div style="display:flex;align-items:center;gap:14px;">
         <svg width="78" height="78" viewBox="0 0 90 90">
           <circle cx="45" cy="45" r="39" fill="none" stroke="#1d4ed8" stroke-width="2.5" stroke-dasharray="3,2"/>
           <circle cx="45" cy="45" r="30" fill="none" stroke="#1d4ed8" stroke-width="1.2"/>
           <text x="45" y="34" text-anchor="middle" font-size="8" font-weight="800" fill="#1d4ed8">DISCOM OFFICE</text>
           <text x="45" y="48" text-anchor="middle" font-size="7.5" font-weight="800" fill="#1d4ed8">VERIFIED</text>
           <text x="45" y="61" text-anchor="middle" font-size="7" font-weight="700" fill="#1d4ed8">ASST. ENGINEER</text>
         </svg>
         <div>
           <div style="font-family:cursive;font-size:17px;color:#1e3a8a;">R. Balasubramanian</div>
           <div style="border-top:1px solid #334155;padding-top:3px;font-size:11px;font-weight:700;">DISCOM Junior / Asst. Engineer Signature &amp; Seal</div>
         </div>
       </div>`
    : `<div style="border:1.5px dashed #94a3b8;padding:18px 24px;text-align:center;color:#94a3b8;font-size:11px;width:300px;">
         [ BLANK — AWAITING DISCOM ENGINEER SIGNATURE &amp; OFFICIAL STAMP ]
       </div>`;

  return wrapVisual(`
    <div class="hdr">
      <div>
        <div class="title">JOINT NET-METERING COMMISSIONING REPORT</div>
        <div class="sub">${c.discom} · PM Surya Ghar Solar Inspection &amp; Synchronization Certificate</div>
      </div>
      <div class="badge">PAGE 2 OF 2</div>
    </div>

    <div class="grid2">
      <div class="kv"><div class="k">Applicant / Consumer Name</div><div class="v">${c.commApplicantName}</div></div>
      <div class="kv"><div class="k">DISCOM Consumer / CA Number</div><div class="v">${c.commConsumerNo}</div></div>
      <div class="kv"><div class="k">Commissioning &amp; Inspection Date</div><div class="v">${c.commissioningDate || c.commDate}</div></div>
      <div class="kv"><div class="k">Bi-Directional Net Meter Serial</div><div class="v">NET-BI-${c.stateCode}-${c.id}44</div></div>
      <div class="kv"><div class="k">Commissioned Plant Capacity</div><div class="v">${c.installedKw.toFixed(1)} kWp (Grid-Synchronized)</div></div>
      <div class="kv"><div class="k">Earthing &amp; Anti-Islanding Protection</div><div class="v">TESTED &amp; PASSED (IS 16169)</div></div>
    </div>

    <div class="kv" style="margin-top:8px;"><div class="k">Site Address Verified</div><div class="v" style="font-size:12px;">${c.address}</div></div>

    <table>
      <thead><tr><th>Inspection Checkpoint</th><th>Observed Reading / Status</th><th>Compliance</th></tr></thead>
      <tbody>
        <tr><td>Bi-Directional Net Meter Import/Export Calibration</td><td>Import 00001.2 kWh / Export 00000.4 kWh</td><td>OK</td></tr>
        <tr><td>AC/DC SPD &amp; Isolator Safety</td><td>Verified at roof &amp; meter board</td><td>OK</td></tr>
        <tr><td>Vendor Installation Sign-Off (${c.vendorName})</td><td>Completed &amp; handed over</td><td>OK</td></tr>
      </tbody>
    </table>

    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:34px;">
      <div>
        <div style="font-family:cursive;font-size:16px;color:#0f172a;">${c.commApplicantName}</div>
        <div style="border-top:1px solid #334155;padding-top:3px;font-size:11px;font-weight:700;">Applicant / Consumer Signature</div>
      </div>
      ${stampHtml}
    </div>
  `, c.visualEffect, 2.8);
}

function htmlChequeOrDecoy(c) {
  if (c.cancelledMode === 'decoy_receipt') {
    return wrapVisual(`
      <div class="hdr">
        <div>
          <div class="title">SURYA ELECTRONICS &amp; HARDWARE MART</div>
          <div class="sub">RETAIL TAX INVOICE · Mobile Accessories &amp; Electrical Cables</div>
        </div>
        <div class="badge">INV #SE-9921</div>
      </div>
      <div class="grid2">
        <div class="kv"><div class="k">Customer Name</div><div class="v">${c.consumerName}</div></div>
        <div class="kv"><div class="k">Invoice Date</div><div class="v">18/10/2026</div></div>
      </div>
      <table>
        <thead><tr><th>Item Description</th><th>Qty</th><th>Unit Price</th><th>Amount</th></tr></thead>
        <tbody>
          <tr><td>65W USB-C Fast Charger Adapter</td><td>1</td><td>Rs. 2,150.00</td><td>Rs. 2,150.00</td></tr>
          <tr><td>10m Heavy Duty Extension Cord</td><td>2</td><td>Rs. 1,050.00</td><td>Rs. 2,100.00</td></tr>
        </tbody>
      </table>
      <div style="text-align:right;font-size:15px;font-weight:800;">Total Paid (UPI): Rs. 4,250.00</div>
      <div class="sub" style="margin-top:14px;">Thank you for shopping! Goods once sold cannot be returned.</div>
    `, 'clean', 0);
  }

  let cancelOverlay = '';
  if (c.cancelledMode === 'stamp') {
    cancelOverlay = `
      <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-18deg);border:3px solid #dc2626;color:#dc2626;padding:6px 26px;font-size:28px;font-weight:900;letter-spacing:4px;background:rgba(255,255,255,0.78);">
        CANCELLED
      </div>`;
  } else if (c.cancelledMode === 'handwritten') {
    cancelOverlay = `
      <svg width="340" height="120" viewBox="0 0 340 120" style="position:absolute;top:44%;left:50%;transform:translate(-50%,-50%) rotate(-16deg);">
        <line x1="20" y1="22" x2="310" y2="22" stroke="#1e3a8a" stroke-width="3"/>
        <text x="165" y="70" text-anchor="middle" font-family="cursive" font-size="38" font-weight="700" fill="#1e3a8a">Cancelled</text>
        <line x1="20" y1="92" x2="310" y2="92" stroke="#1e3a8a" stroke-width="3"/>
      </svg>`;
  }

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page { size: A4 landscape; margin: 16mm; }
  * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
  body { margin: 0; padding: 24px; background: #fff; }
  .cheque {
    position: relative;
    width: 780px;
    margin: 0 auto;
    border: 2px solid #334155;
    padding: 22px 26px;
    background: linear-gradient(135deg, #f0f9ff 0%, #ffffff 55%, #ecfdf5 100%);
    ${c.visualEffect === 'skew_shadow' ? 'transform: rotate(-3.4deg); box-shadow: 0 12px 28px rgba(0,0,0,0.2);' : ''}
    ${c.visualEffect === 'photocopy' ? 'filter: grayscale(92%) contrast(74%) brightness(106%);' : ''}
  }
  .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1.5px solid #94a3b8; padding-bottom: 10px; }
  .bank { font-size: 20px; font-weight: 900; color: #0f172a; }
  .branch { font-size: 12px; color: #334155; margin-top: 2px; font-weight: 600; }
  .ifscBox { border: 1.5px solid #0f172a; padding: 6px 12px; background: #fff; text-align: right; }
  .row { display: flex; justify-content: space-between; align-items: center; margin-top: 18px; }
  .line { border-bottom: 1.5px solid #475569; padding: 4px 8px; flex: 1; margin-left: 10px; font-weight: 700; font-size: 15px; }
  .acctRow { display: flex; gap: 18px; margin-top: 20px; align-items: center; }
  .acctBox { border: 1.5px solid #0f172a; background: #fff; padding: 8px 14px; font-size: 16px; font-weight: 800; letter-spacing: 1px; }
  .micr { margin-top: 28px; padding-top: 8px; border-top: 1px dashed #cbd5e1; text-align: center; font-family: monospace; font-size: 16px; letter-spacing: 3px; color: #1e293b; }
</style>
</head>
<body>
  <div class="cheque">
    ${cancelOverlay}
    <div style="position:absolute;top:0;left:0;border-bottom:1px solid #334155;border-right:1px solid #334155;padding:3px 10px;font-size:10px;font-weight:800;letter-spacing:1px;">A/C PAYEE ONLY</div>
    <div class="top" style="margin-top:10px;">
      <div>
        <div class="bank">${c.bankName.toUpperCase()}</div>
        <div class="branch">IFS Code: <span style="font-family:monospace;font-size:14px;">${c.ifsc}</span></div>
      </div>
      <div class="ifscBox">
        <div style="font-size:10px;color:#64748b;font-weight:700;">IFS CODE (11-CHAR)</div>
        <div style="font-size:16px;font-weight:900;font-family:monospace;color:#0f172a;">${c.ifsc}</div>
      </div>
    </div>

    <div class="row">
      <div style="font-size:12px;font-weight:700;color:#475569;">PAY</div>
      <div class="line" style="color:#94a3b8;font-weight:400;">&nbsp;</div>
    </div>

    <div class="row">
      <div style="font-size:12px;font-weight:700;color:#475569;">RUPEES</div>
      <div class="line" style="color:#64748b;">******</div>
    </div>

    <div class="acctRow">
      <div>
        <div style="font-size:10px;font-weight:700;color:#64748b;">ACCOUNT NUMBER</div>
        <div class="acctBox">${c.accountNo}</div>
      </div>
      <div style="flex:1;text-align:right;">
        <div style="font-size:10px;color:#64748b;font-weight:700;">ACCOUNT HOLDER NAME</div>
        <div style="font-size:18px;font-weight:800;color:#0f172a;margin-top:2px;">${c.payeeName}</div>
        <div style="font-size:11px;color:#475569;margin-top:14px;">Authorised Signatory</div>
      </div>
    </div>

    <div class="micr">|| 004821 || &nbsp; 400002019 : &nbsp; 000912 || 10</div>
  </div>
</body>
</html>`;
}

async function renderHtmlToPdf(browserPath, htmlPath, pdfPath) {
  const fileUrl = 'file:///' + htmlPath.replace(/\\/g, '/');
  await execFileAsync(browserPath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--no-pdf-header-footer',
    `--print-to-pdf=${pdfPath}`,
    fileUrl,
  ]);
}

async function mergePdfs(pdfA, pdfB, outPdf) {
  const docA = await PDFDocument.load(await fs.readFile(pdfA));
  const docB = await PDFDocument.load(await fs.readFile(pdfB));
  const merged = await PDFDocument.create();
  const [pA] = await merged.copyPages(docA, [0]);
  const [pB] = await merged.copyPages(docB, [0]);
  merged.addPage(pA);
  merged.addPage(pB);
  await fs.writeFile(outPdf, await merged.save());
}

async function main() {
  const browser = await findBrowser();
  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.mkdir(TMP_DIR, { recursive: true });

  const manifest = [];

  const BATCH_SIZE = 4;
  for (let i = 0; i < CASES.length; i += BATCH_SIZE) {
    const slice = CASES.slice(i, i + BATCH_SIZE);
    const results = await Promise.all(slice.map(async (c) => {
      const caseDir = path.join(OUT_DIR, c.id);
      await fs.mkdir(caseDir, { recursive: true });

      const prefix14 = `${c.stateCode}${c.vendorPan}1Z`;
      const gstin = c.forceBadGstin ? makeBadGstin(prefix14) : computeGstin(prefix14);

      const h1 = path.join(TMP_DIR, `${c.id}_d1.html`);
      const h2a = path.join(TMP_DIR, `${c.id}_d2p1.html`);
      const h2b = path.join(TMP_DIR, `${c.id}_d2p2.html`);
      const h3 = path.join(TMP_DIR, `${c.id}_d3.html`);

      const p1 = path.join(caseDir, `${c.id}_d1_discom_bill.pdf`);
      const p2a = path.join(TMP_DIR, `${c.id}_d2p1.pdf`);
      const p2b = path.join(TMP_DIR, `${c.id}_d2p2.pdf`);
      const p2 = path.join(caseDir, `${c.id}_d2_dcr_commissioning.pdf`);
      const p3 = path.join(caseDir, `${c.id}_d3_${c.cancelledMode === 'decoy_receipt' ? 'store_receipt_decoy' : 'cancelled_cheque'}.pdf`);

      await Promise.all([
        fs.writeFile(h1, htmlDiscomBill(c)),
        fs.writeFile(h2a, htmlDcrPage(c, gstin)),
        fs.writeFile(h2b, htmlCommissioningPage(c)),
        fs.writeFile(h3, htmlChequeOrDecoy(c)),
      ]);

      await Promise.all([
        renderHtmlToPdf(browser, h1, p1),
        renderHtmlToPdf(browser, h2a, p2a),
        renderHtmlToPdf(browser, h2b, p2b),
        renderHtmlToPdf(browser, h3, p3),
      ]);
      await mergePdfs(p2a, p2b, p2);

      console.log(`Generated ${c.id} (${c.bucket}) -> gstin=${gstin}`);
      return {
        id: c.id,
        expectedOutcome: c.bucket,
        consumerName: c.consumerName,
        consumerNo: c.consumerNo,
        sanctionedKw: c.sanctionedKw,
        installedKw: c.installedKw,
        gstin,
        ifsc: c.ifsc,
        tariff: c.tariff,
        dcrCompliant: c.dcrCompliant,
        stampPresent: c.stampPresent,
        cancelledMode: c.cancelledMode,
        visualEffect: c.visualEffect,
        files: {
          d1: path.relative(ROOT, p1).replace(/\\/g, '/'),
          d2: path.relative(ROOT, p2).replace(/\\/g, '/'),
          d3: path.relative(ROOT, p3).replace(/\\/g, '/'),
        },
      };
    }));
    manifest.push(...results);
  }

  await fs.writeFile(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  await fs.rm(TMP_DIR, { recursive: true, force: true });
  console.log(`\nDone! Generated ${manifest.length} packets (60 PDFs) in ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
