/**
 * Client-Side Malaysian Bank Statement Parser & Smart Auto-Categorizer
 *
 * Supports:
 * - Native PDF parsing via Mozilla PDF.js (lazy-loaded in-browser) with X/Y coordinate
 *   column detection for Bank Islam (BIMB), Maybank (M2U/MAE), CIMB, Public Bank, RHB,
 *   Hong Leong, and Touch 'n Go eWallet (including bilingual EN/BM headers & password PDFs).
 * - CSV / TSV / TXT file uploads & raw copy-pasted statement text.
 *
 * 100% client-side — bank data never leaves the user's browser.
 */

const PDFJS_VERSION = '4.10.38';
let pdfJsPromise = null;

async function loadPdfJs() {
  if (!pdfJsPromise) {
    pdfJsPromise = (async () => {
      const mod = await import(
        /* @vite-ignore */
        `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.min.mjs`
      );
      mod.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`;
      return mod;
    })().catch((err) => {
      pdfJsPromise = null;
      throw err;
    });
  }
  return pdfJsPromise;
}

const MONTH_NAME_MAP = {
  jan: 1,
  feb: 2,
  mar: 3,
  mac: 3,
  apr: 4,
  may: 5,
  mei: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  ogs: 8,
  sep: 9,
  sept: 9,
  oct: 10,
  okt: 10,
  nov: 11,
  dec: 12,
  dis: 12,
};

const CATEGORY_RULES = [
  {
    category: 'savings_investment',
    keywords: [
      'ASNB',
      'ASB',
      'TABUNG HAJI',
      'THIJARI',
      'PUBLIC GOLD',
      'MIGA-I',
      'MOOMOO',
      'RAKUTEN',
      'WEBULL',
      'WAHED',
      'STASHAWAY',
      'LUNO',
      'VERSA',
      'KDI SAVE',
      'KWSP',
      'EPF',
      'GO+',
      'GO PLUS',
      'SAVINGS',
      'TABUNG',
    ],
  },
  {
    category: 'transportation',
    keywords: [
      'PETRONAS',
      'SHELL',
      'PETRON',
      'BHPETROL',
      'CALTEX',
      'SETEL',
      'PLUS EXPRESS',
      'TOLL',
      'RFID',
      'TNG CARD',
      'GRAB RIDE',
      'GRABCAR',
      'RAPIDKL',
      'PRASARANA',
      'LRT',
      'MRT',
      'KTM',
      'PARKING',
      'JOMPARKING',
      'FLEXI PARKING',
      'BENGKEL',
      'TYRE',
      'MOTOR',
      'CAR WASH',
    ],
  },
  {
    category: 'food_dining',
    keywords: [
      'MCDONALD',
      'KFC',
      'BURGER KING',
      'PIZZA HUT',
      'DOMINO',
      'STARBUCKS',
      'ZUS COFFEE',
      'ZUS',
      'CHAGEE',
      'TEALIVE',
      'MIXUE',
      'KENANGAN',
      'FOODPANDA',
      'GRABFOOD',
      'SHOPEEFOOD',
      'MAMAK',
      'RESTORAN',
      'KEDAI KOPI',
      'KOPITIAM',
      'CAFE',
      'BAKERY',
      'MYDIN',
      'LOTUS',
      'TESCO',
      'AEON',
      'JAYA GROCER',
      'VILLAGE GROCER',
      '99 SPEEDMART',
      'SPEEDMART',
      'KK SUPER',
      'FAMILYMART',
      '7-ELEVEN',
      '7 ELEVEN',
      'CU MART',
      'GIANT',
      'NSK',
      'ECONSAVE',
      'GROCER',
      'MART',
      'NASI',
      'AYAM',
      'ROTI',
    ],
  },
  {
    category: 'housing_living',
    keywords: [
      'RENT',
      'SEWA',
      'BILIK',
      'RUMAH',
      'IKEA',
      'MR DIY',
      'MR.DIY',
      'DAISO',
      'ECO SHOP',
      'DOBI',
      'LAUNDRY',
      'MANAGEMENT FEE',
      'JMB',
      'HARDWARE',
    ],
  },
  {
    category: 'utilities_telecom',
    keywords: [
      'TENAGA NASIONAL',
      'TNB',
      'AIR SELANGOR',
      'SYABAS',
      'SAJ',
      'PBAPP',
      'INDAH WATER',
      'IWK',
      'UNIFI',
      'TELEKOM',
      'TIME DOTCOM',
      'MAXIS',
      'HOTLINK',
      'CELCOM',
      'DIGI',
      'CELCOMDIGI',
      'UMOBILE',
      'U MOBILE',
      'YES 5G',
      'TUNE TALK',
      'XOX',
      'ASTRO',
      'PREPAID',
      'POSTPAID',
    ],
  },
  {
    category: 'family_commitments',
    keywords: [
      'PTPTN',
      'TAKAFUL',
      'PRUDENTIAL',
      'AIA',
      'GREAT EASTERN',
      'ETIQA',
      'ALLIANZ',
      'ZAKAT',
      'PARENTS',
      'MAK',
      'IBU',
      'AYAH',
      'ABAH',
      'FAMILY',
      'LOAN',
      'FINANCING',
      'HIRE PURCHASE',
      'AEON CREDIT',
      'CLINIC',
      'KLINIK',
      'HOSPITAL',
      'FARMASI',
    ],
  },
  {
    category: 'personal_lifestyle',
    keywords: [
      'SHOPEE',
      'LAZADA',
      'TIKTOK SHOP',
      'SPOTIFY',
      'NETFLIX',
      'YOUTUBE',
      'APPLE.COM',
      'GOOGLE PLAY',
      'WATSONS',
      'GUARDIAN',
      'UNIQLO',
      'H&M',
      'PADINI',
      'GSC',
      'TGV',
      'STEAM',
      'PLAYSTATION',
      'BARBER',
      'SALON',
      'GYM',
    ],
  },
];

const INCOME_KEYWORDS = [
  'SALARY',
  'GAJI',
  'PAYROLL',
  'WAGES',
  'BONUS',
  'ALLOWANCE',
  'DIVIDEND',
  'DIVIDEN',
  'HIBAH',
  'PROFIT PAID',
  'PROFIT DISTRIBUTION',
  'INTEREST',
  'CASHBACK',
  'REBATE',
  'REFUND',
  'CLAIM',
  'REIMBURSEMENT',
  'IBG CR',
  'INSTANT CR',
  'DUITNOW CR',
  'CREDIT ADVICE',
];

const SKIP_DESCRIPTION_REGEX =
  /^(opening|closing|beginning|ending|brought\s+forward|carried\s+forward|bal\s*b\/f|bal\s*c\/f|baki\s+dibawa|baki\s+akhir|baki\s+awal|total\s+debit|total\s+credit|jumlah\s+debit|jumlah\s+kredit|statement\s+balance)/i;

/**
 * Parses Malaysian bank date formats into `YYYY-MM-DD`, or null if unrecognized.
 */
export function parseMalaysianDate(raw, fallbackYear = new Date().getFullYear()) {
  if (!raw) return null;
  const s = String(raw).trim().replace(/,/g, ' ');

  // 1. YYYY-MM-DD or YYYY/MM/DD
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) {
    const [, y, mo, d] = m;
    if (Number(mo) >= 1 && Number(mo) <= 12 && Number(d) >= 1 && Number(d) <= 31) {
      return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // 2. DD/MM/YYYY or DD-MM-YYYY or DD/MM/YY (Bank Islam uses DD/MM/YY & DD/MM/YYYY!)
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (m) {
    let [, d, mo, y] = m;
    if (y.length === 2) y = `20${y}`;
    if (Number(mo) >= 1 && Number(mo) <= 12 && Number(d) >= 1 && Number(d) <= 31) {
      return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // 3. DD MMM YYYY or DD MMM YY (English or Bahasa Malaysia months)
  m = s.match(/^(\d{1,2})[-\s]+([A-Za-z]{3,4})[-\s]+(\d{2,4})/);
  if (m) {
    let [, d, monStr, y] = m;
    const mo = MONTH_NAME_MAP[monStr.toLowerCase()];
    if (mo) {
      if (y.length === 2) y = `20${y}`;
      return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // 4. DD/MM (without year — common in Maybank M2U PDF statements)
  m = s.match(/^(\d{1,2})\/(\d{1,2})$/);
  if (m) {
    const [, d, mo] = m;
    if (Number(mo) >= 1 && Number(mo) <= 12 && Number(d) >= 1 && Number(d) <= 31) {
      return `${fallbackYear}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  return null;
}

/**
 * Parses a currency string like "RM 1,250.50", "(45.00)", "-12.50", "200.00 CR" -> numeric value.
 */
export function parseAmountValue(raw) {
  if (raw === null || raw === undefined) return NaN;
  const str = String(raw).trim();
  if (!str || str === '-' || str === '--') return NaN;

  const isParenNeg = /^\(.*\)$/.test(str);
  const cleaned = str.replace(/RM|MYR|\s|,|\(|\)|CR|DR/gi, '').trim();

  if (!cleaned || !/^[+-]?\d+(\.\d+)?$/.test(cleaned)) return NaN;
  const num = Number(cleaned);
  return isParenNeg ? -Math.abs(num) : num;
}

/**
 * Auto-detects payment method from Malaysian bank description keywords.
 */
export function detectPaymentMethod(description = '') {
  const upper = String(description).toUpperCase();
  if (/TNG|TOUCH\s*'?N\s*GO|EWALLET|E-WALLET/.test(upper)) {
    return "Touch 'n Go eWallet";
  }
  if (/DUITNOW|IBG|INSTANT TRANSFER|FUND TRANSFER|QR PAY|RENTAS|TRF\b/.test(upper)) {
    return 'DuitNow Transfer';
  }
  if (/DEBIT|VISA|MASTERCARD|MYDEBIT|POS\b|CARD PURCHASE|CONTACTLESS|MCC/.test(upper)) {
    return 'Debit Card';
  }
  if (/FPX|JOMPAY|BILL PAYMENT|AUTODEBIT|STANDING INSTRUCTION|BIMB|GO BY BANK ISLAM/.test(upper)) {
    return 'Online Banking';
  }
  if (/ATM|CASH WITHDRAWAL|CDM|MEPS/.test(upper)) {
    return 'Cash';
  }
  return 'Online Banking';
}

/**
 * Auto-assigns category slot (`food_dining`, `transportation`, `savings_investment`, etc.)
 * and flow (`income` vs `expense`) based on Malaysian merchant & payroll keywords.
 */
export function categorizeTransaction(description = '', flow = 'expense') {
  const upper = String(description).toUpperCase();

  if (flow === 'income') {
    const isSalary = /SALARY|GAJI|PAYROLL|WAGES|BONUS|OT PAY/.test(upper);
    return {
      flow: 'income',
      category: isSalary ? 'salary_income' : 'other_income',
      paymentMethod: detectPaymentMethod(description),
    };
  }

  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((kw) => upper.includes(kw))) {
      return {
        flow: 'expense',
        category: rule.category,
        paymentMethod: detectPaymentMethod(description),
      };
    }
  }

  return {
    flow: 'expense',
    category: 'personal_lifestyle',
    paymentMethod: detectPaymentMethod(description),
  };
}

function splitDelimitedLine(line, delimiter = ',') {
  const cells = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

/**
 * Parses CSV / TSV bank statements (Maybank, CIMB, Public Bank, RHB, Bank Islam, TnG, etc.).
 */
export function parseCSVStatement(csvText) {
  const lines = String(csvText || '')
    .replace(/\uFEFF/g, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  const sample = lines.slice(0, 15).join('\n');
  const tabCount = (sample.match(/\t/g) || []).length;
  const semiCount = (sample.match(/;/g) || []).length;
  const commaCount = (sample.match(/,/g) || []).length;
  const delimiter =
    tabCount > commaCount && tabCount > semiCount
      ? '\t'
      : semiCount > commaCount
        ? ';'
        : ',';

  let headerIdx = -1;
  let colMap = {};

  for (let i = 0; i < Math.min(lines.length, 25); i++) {
    const cols = splitDelimitedLine(lines[i], delimiter).map((c) =>
      c.toLowerCase().replace(/[^a-z0-9\s/]/g, '').trim()
    );
    const dateIdx = cols.findIndex(
      (c) =>
        /^(date|txn date|trans date|transaction date|tarikh|value date|posting date)$/.test(
          c
        ) || c.includes('date') || c.includes('tarikh')
    );
    const descIdx = cols.findIndex(
      (c) =>
        /(description|particular|detail|merchant|narrative|reference|remark|butiran|transaction)/.test(
          c
        ) &&
        !c.includes('date') &&
        !c.includes('type')
    );
    const debitIdx = cols.findIndex((c) =>
      /(debit|withdrawal|money out|outflow|spent|dr\b|keluar|pengeluaran)/.test(c)
    );
    const creditIdx = cols.findIndex((c) =>
      /(credit|deposit|money in|inflow|received|cr\b|masuk|simpanan)/.test(c)
    );
    const amountIdx = cols.findIndex(
      (c) =>
        /(amount|amaun|value|total|rm\b|myr)/.test(c) && !c.includes('balance') && !c.includes('baki')
    );
    const typeIdx = cols.findIndex(
      (c) =>
        /^(type|dr\/cr|drcr|dc|flow|direction)$/.test(c) || c === 'transaction type'
    );

    if (dateIdx !== -1 && (debitIdx !== -1 || creditIdx !== -1 || amountIdx !== -1)) {
      headerIdx = i;
      colMap = { dateIdx, descIdx, debitIdx, creditIdx, amountIdx, typeIdx };
      break;
    }
  }

  if (headerIdx === -1) return [];

  const transactions = [];
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const cells = splitDelimitedLine(lines[i], delimiter);
    const isoDate = parseMalaysianDate(cells[colMap.dateIdx]);
    if (!isoDate) continue;

    const rawDesc =
      colMap.descIdx !== -1
        ? cells[colMap.descIdx]
        : cells.filter((_, idx) => idx !== colMap.dateIdx).join(' ');
    const description = String(rawDesc || 'Bank Transaction')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120);

    if (SKIP_DESCRIPTION_REGEX.test(description)) continue;

    let flow = 'expense';
    let amount = 0;

    if (colMap.debitIdx !== -1 || colMap.creditIdx !== -1) {
      const debitVal =
        colMap.debitIdx !== -1 ? parseAmountValue(cells[colMap.debitIdx]) : NaN;
      const creditVal =
        colMap.creditIdx !== -1 ? parseAmountValue(cells[colMap.creditIdx]) : NaN;

      if (
        !Number.isNaN(creditVal) &&
        Math.abs(creditVal) > 0 &&
        (Number.isNaN(debitVal) || debitVal === 0)
      ) {
        flow = 'income';
        amount = Math.abs(creditVal);
      } else if (!Number.isNaN(debitVal) && Math.abs(debitVal) > 0) {
        flow = 'expense';
        amount = Math.abs(debitVal);
      } else {
        continue;
      }
    } else if (colMap.amountIdx !== -1) {
      const rawAmtStr = String(cells[colMap.amountIdx] || '');
      const parsedAmt = parseAmountValue(rawAmtStr);
      if (Number.isNaN(parsedAmt) || parsedAmt === 0) continue;

      const typeStr =
        colMap.typeIdx !== -1 ? String(cells[colMap.typeIdx] || '').toUpperCase() : '';
      const isCredit =
        /CR|CREDIT|IN|DEPOSIT|RECEIVED|\+/.test(typeStr) ||
        /\bCR\b|\+/.test(rawAmtStr.toUpperCase()) ||
        (parsedAmt > 0 &&
          !typeStr &&
          INCOME_KEYWORDS.some((kw) => description.toUpperCase().includes(kw)));

      if (parsedAmt < 0) {
        flow = 'expense';
        amount = Math.abs(parsedAmt);
      } else if (isCredit) {
        flow = 'income';
        amount = Math.abs(parsedAmt);
      } else {
        flow = 'expense';
        amount = Math.abs(parsedAmt);
      }
    }

    if (amount <= 0) continue;

    const classified = categorizeTransaction(description, flow);
    transactions.push({
      id: `imp-${i}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: isoDate,
      description,
      amount: Math.round(amount * 100) / 100,
      flow: classified.flow,
      category: classified.category,
      paymentMethod: classified.paymentMethod,
      selected: true,
    });
  }

  return transactions;
}

const DATE_START_REGEX =
  /^(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/.]\d{1,2}(?:[-/.]\d{2,4})?|\d{1,2}[-\s]+(?:Jan|Feb|Mar|Mac|Apr|May|Mei|Jun|Jul|Aug|Ogs|Sep|Sept|Oct|Okt|Nov|Dec|Dis)[-\s]+\d{2,4})\b/i;

const MONEY_PATTERN =
  '([+-]?\\s*(?:RM|MYR)?\\s*\\d{1,3}(?:,\\d{3})*\\.\\d{2}\\s*(?:CR|DR)?|[+-]\\s*(?:RM|MYR)?\\s*\\d+\\.\\d{2})';

/**
 * Parses pasted plain text from Malaysian bank statements (including Bank Islam,
 * Maybank, CIMB, Public Bank, RHB, TnG).
 * Also infers Debit vs Credit via running balance deltas when 2 numbers appear on a row!
 */
export function parseTextStatement(rawText) {
  const text = String(rawText || '');
  if (!text.trim()) return [];

  const yearMatch = text.match(/\b(202\d)\b/);
  const fallbackYear = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const hasMoneyRegex = new RegExp(MONEY_PATTERN, 'i');
  const transactions = [];
  let prevRunningBalance = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const dm = line.match(DATE_START_REGEX);
    if (!dm) continue;

    const isoDate = parseMalaysianDate(dm[1], fallbackYear);
    if (!isoDate) continue;

    let combined = line.slice(dm[0].length).trim();

    // Capture continuation lines (Bank Islam often puts transaction details across 2-3 lines!)
    while (
      !hasMoneyRegex.test(combined) &&
      i + 1 < lines.length &&
      !DATE_START_REGEX.test(lines[i + 1])
    ) {
      combined = `${combined} ${lines[i + 1]}`.trim();
      i += 1;
    }

    const moneyRegex = new RegExp(MONEY_PATTERN, 'gi');
    const amountsFound = [...combined.matchAll(moneyRegex)].map((m) => m[0].trim());
    if (amountsFound.length === 0) continue;

    let description = combined
      .replace(new RegExp(MONEY_PATTERN, 'gi'), ' ')
      .replace(/\s+/g, ' ')
      .trim();

    // Append next non-date, non-money continuation line to enrich merchant description
    if (
      i + 1 < lines.length &&
      !DATE_START_REGEX.test(lines[i + 1]) &&
      !hasMoneyRegex.test(lines[i + 1]) &&
      !/^(page|muka|date|tarikh|statement|penyata|account|akaun)/i.test(lines[i + 1])
    ) {
      description = `${description} ${lines[i + 1]}`.trim();
      i += 1;
    }

    if (!description) description = 'Bank Statement Entry';

    // Capture opening/brought forward balance to help detect CR vs DR via balance delta!
    if (SKIP_DESCRIPTION_REGEX.test(description)) {
      const bal = parseAmountValue(amountsFound[amountsFound.length - 1]);
      if (!Number.isNaN(bal)) prevRunningBalance = bal;
      continue;
    }

    const txAmountStr = amountsFound[0];
    const parsedNum = parseAmountValue(txAmountStr);
    if (Number.isNaN(parsedNum) || parsedNum === 0) continue;

    const maybeBalance =
      amountsFound.length >= 2
        ? parseAmountValue(amountsFound[amountsFound.length - 1])
        : NaN;

    const upperAmt = txAmountStr.toUpperCase();
    const upperDesc = description.toUpperCase();

    let flow = 'expense';
    if (upperAmt.includes('CR') || upperAmt.startsWith('+')) {
      flow = 'income';
    } else if (upperAmt.includes('DR') || upperAmt.startsWith('-')) {
      flow = 'expense';
    } else if (
      prevRunningBalance !== null &&
      !Number.isNaN(maybeBalance)
    ) {
      // Bank Islam / Maybank balance-delta inference:
      // If balance went UP by ~amount -> Income (Credit), if DOWN -> Expense (Debit)!
      const delta = maybeBalance - prevRunningBalance;
      if (Math.abs(delta - Math.abs(parsedNum)) < 0.05) {
        flow = 'income';
      } else if (Math.abs(delta + Math.abs(parsedNum)) < 0.05) {
        flow = 'expense';
      } else if (INCOME_KEYWORDS.some((kw) => upperDesc.includes(kw))) {
        flow = 'income';
      }
    } else if (INCOME_KEYWORDS.some((kw) => upperDesc.includes(kw))) {
      flow = 'income';
    }

    if (!Number.isNaN(maybeBalance)) {
      prevRunningBalance = maybeBalance;
    }

    const classified = categorizeTransaction(description, flow);
    transactions.push({
      id: `imp-txt-${i}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: isoDate,
      description: description.slice(0, 120),
      amount: Math.round(Math.abs(parsedNum) * 100) / 100,
      flow: classified.flow,
      category: classified.category,
      paymentMethod: classified.paymentMethod,
      selected: true,
    });
  }

  return transactions;
}

/**
 * Coordinate-aware PDF table parser using PDF.js text items (`{ str, x, y }`).
 * Handles Bank Islam (BIMB), Maybank, CIMB, Public Bank, RHB, and Hong Leong layouts
 * by detecting exact X coordinates of Debit/Money Out, Credit/Money In, and Balance columns!
 */
export function parsePositionedPdfRows(pages = []) {
  const allRows = [];
  let detectedYear = new Date().getFullYear();

  for (const pageItems of pages) {
    // Group items into horizontal rows by rounded Y (tolerance ~3.5pt)
    const rowBuckets = [];
    for (const rawItem of pageItems) {
      const str = String(rawItem.str || '').trim();
      if (!str) continue;
      const x = Number(rawItem.x) || 0;
      const y = Number(rawItem.y) || 0;

      const ym = str.match(/\b(202\d)\b/);
      if (ym) detectedYear = Number(ym[1]);

      let bucket = rowBuckets.find((b) => Math.abs(b.y - y) <= 3.5);
      if (!bucket) {
        bucket = { y, items: [] };
        rowBuckets.push(bucket);
      }
      bucket.items.push({ str, x, y });
    }

    // PDF Y increases upward, so sort rows top-to-bottom (descending Y), items left-to-right (ascending X)
    rowBuckets.sort((a, b) => b.y - a.y);
    for (const b of rowBuckets) {
      b.items.sort((a, c) => a.x - c.x);
      allRows.push(b.items);
    }
  }

  // Detect X column centers for Debit/Money Out, Credit/Money In, and Balance (EN + BM)
  let debitColX = null;
  let creditColX = null;
  let balanceColX = null;

  for (const row of allRows.slice(0, 60)) {
    const joined = row.map((it) => it.str).join(' ').toLowerCase();
    const looksLikeHeader =
      /(date|tarikh)/.test(joined) &&
      /(debit|money out|withdrawal|keluar|credit|money in|deposit|masuk|balance|baki)/.test(
        joined
      );
    if (!looksLikeHeader) continue;

    for (const it of row) {
      const lower = it.str.toLowerCase();
      if (
        debitColX === null &&
        /(debit|money out|withdrawal|out\b|keluar|pengeluaran)/.test(lower)
      ) {
        debitColX = it.x;
      } else if (
        creditColX === null &&
        /(credit|money in|deposit|in\b|masuk|simpanan)/.test(lower)
      ) {
        creditColX = it.x;
      } else if (
        balanceColX === null &&
        /(balance|baki)/.test(lower)
      ) {
        balanceColX = it.x;
      }
    }
    if (debitColX !== null || creditColX !== null) break;
  }

  const singleMoneyRegex = /^[+-]?\s*(?:RM|MYR)?\s*\d{1,3}(?:,\d{3})*\.\d{2}\s*(?:CR|DR)?$/i;
  const transactions = [];
  let prevRunningBalance = null;
  let activeTx = null;

  const flushActive = () => {
    if (!activeTx) return;
    const desc = activeTx.descParts.join(' ').replace(/\s+/g, ' ').trim();
    if (!SKIP_DESCRIPTION_REGEX.test(desc) && activeTx.amount > 0) {
      const classified = categorizeTransaction(
        desc || 'Bank Statement Entry',
        activeTx.flow
      );
      transactions.push({
        id: `imp-pdf-${transactions.length}-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 6)}`,
        date: activeTx.date,
        description: (desc || 'Bank Statement Entry').slice(0, 120),
        amount: Math.round(activeTx.amount * 100) / 100,
        flow: classified.flow,
        category: classified.category,
        paymentMethod: classified.paymentMethod,
        selected: true,
      });
    }
    activeTx = null;
  };

  for (const row of allRows) {
    const firstStr = row[0]?.str || '';
    const dateMatch = firstStr.match(DATE_START_REGEX);
    const isoDate = dateMatch ? parseMalaysianDate(dateMatch[1], detectedYear) : null;

    // Collect numeric currency tokens with their X coordinates on this row
    const moneyTokens = [];
    const textTokens = [];

    for (let idx = 0; idx < row.length; idx++) {
      const it = row[idx];
      if (idx === 0 && isoDate) {
        const remainder = it.str.slice(dateMatch[0].length).trim();
        if (remainder) textTokens.push(remainder);
        continue;
      }
      if (singleMoneyRegex.test(it.str)) {
        const val = parseAmountValue(it.str);
        if (!Number.isNaN(val)) {
          moneyTokens.push({ str: it.str, x: it.x, val });
          continue;
        }
      }
      textTokens.push(it.str);
    }

    const rowText = textTokens.join(' ').replace(/\s+/g, ' ').trim();

    if (isoDate) {
      flushActive();

      if (SKIP_DESCRIPTION_REGEX.test(rowText)) {
        if (moneyTokens.length > 0) {
          prevRunningBalance = moneyTokens[moneyTokens.length - 1].val;
        }
        continue;
      }

      activeTx = {
        date: isoDate,
        descParts: rowText ? [rowText] : [],
        amount: 0,
        flow: 'expense',
        moneyTokens: [...moneyTokens],
      };

      assignRowAmounts(activeTx, {
        debitColX,
        creditColX,
        balanceColX,
        prevRunningBalance,
      });
      if (activeTx.runningBalance !== null) {
        prevRunningBalance = activeTx.runningBalance;
      }
    } else if (activeTx) {
      // Continuation line of Bank Islam / Maybank multi-line transaction
      if (
        /^(page\s+\d|muka\s+surat|statement\s+of|penyata\s+akaun|bank\s+islam|malayan\s+banking|date\s+description|tarikh\s+butiran|total\s+|jumlah\s+|note:|nota:|protected\s+by\s+pidm|dilindungi\s+oleh\s+pidm)/i.test(
          rowText
        )
      ) {
        flushActive();
        continue;
      }

      if (rowText) activeTx.descParts.push(rowText);

      // Some Bank Islam rows put the amount on the 2nd line of a transaction!
      if (activeTx.amount === 0 && moneyTokens.length > 0) {
        activeTx.moneyTokens.push(...moneyTokens);
        assignRowAmounts(activeTx, {
          debitColX,
          creditColX,
          balanceColX,
          prevRunningBalance,
        });
        if (activeTx.runningBalance !== null) {
          prevRunningBalance = activeTx.runningBalance;
        }
      }
    }
  }

  flushActive();
  return transactions;
}

function assignRowAmounts(
  tx,
  { debitColX, creditColX, balanceColX, prevRunningBalance }
) {
  tx.runningBalance = null;
  const tokens = tx.moneyTokens || [];
  if (tokens.length === 0) return;

  // Separate balance token (rightmost column) from transaction amount token
  let balanceTok = null;
  let amountCandidates = tokens;

  if (tokens.length >= 2) {
    balanceTok = tokens[tokens.length - 1];
    tx.runningBalance = balanceTok.val;
    amountCandidates = tokens.slice(0, -1);
  } else if (
    balanceColX !== null &&
    Math.abs(tokens[0].x - balanceColX) < 35 &&
    debitColX !== null &&
    Math.abs(tokens[0].x - debitColX) > 40 &&
    creditColX !== null &&
    Math.abs(tokens[0].x - creditColX) > 40
  ) {
    // Only a balance number on this line (e.g. B/F row)
    tx.runningBalance = tokens[0].val;
    return;
  }

  const chosen = amountCandidates[0];
  if (!chosen || chosen.val === 0) return;

  tx.amount = Math.abs(chosen.val);
  const upperStr = chosen.str.toUpperCase();
  const upperDesc = tx.descParts.join(' ').toUpperCase();

  // Priority 1: Explicit CR/DR or +/- marker
  if (upperStr.includes('CR') || upperStr.startsWith('+')) {
    tx.flow = 'income';
    return;
  }
  if (upperStr.includes('DR') || upperStr.startsWith('-')) {
    tx.flow = 'expense';
    return;
  }

  // Priority 2: Running balance delta (100% mathematically exact on Bank Islam statements!)
  if (prevRunningBalance !== null && tx.runningBalance !== null) {
    const delta = tx.runningBalance - prevRunningBalance;
    if (Math.abs(delta - tx.amount) < 0.05) {
      tx.flow = 'income';
      return;
    }
    if (Math.abs(delta + tx.amount) < 0.05) {
      tx.flow = 'expense';
      return;
    }
  }

  // Priority 3: X-coordinate proximity to Debit (Money Out) vs Credit (Money In) column headers
  if (debitColX !== null && creditColX !== null) {
    const distDebit = Math.abs(chosen.x - debitColX);
    const distCredit = Math.abs(chosen.x - creditColX);
    tx.flow = distCredit < distDebit ? 'income' : 'expense';
    return;
  }

  // Priority 4: Keyword heuristic
  tx.flow = INCOME_KEYWORDS.some((kw) => upperDesc.includes(kw))
    ? 'income'
    : 'expense';
}

/**
 * Extracts and parses transactions from a real PDF File using Mozilla PDF.js.
 * Returns `{ transactions, rawText, pageCount }`.
 * Throws an Error with `code = 'PASSWORD_REQUIRED'` if the PDF is password-protected.
 */
export async function parsePDFStatementFile(file, existingExpenses = [], password = '') {
  const pdfjsLib = await loadPdfJs();
  const buffer = await file.arrayBuffer();

  let pdfDoc;
  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      password: password || undefined,
    });
    pdfDoc = await loadingTask.promise;
  } catch (err) {
    if (
      err?.name === 'PasswordException' ||
      String(err?.message || '').toLowerCase().includes('password')
    ) {
      const pwErr = new Error(
        password
          ? 'Incorrect PDF password. Please try again (often your IC/NRIC or DDMMYYYY DOB).'
          : 'This bank statement PDF is password-protected. Enter the PDF password below to unlock it locally in your browser.'
      );
      pwErr.code = 'PASSWORD_REQUIRED';
      throw pwErr;
    }
    throw err;
  }

  const pages = [];
  const rawLines = [];

  for (let p = 1; p <= pdfDoc.numPages; p++) {
    const page = await pdfDoc.getPage(p);
    const content = await page.getTextContent();
    const items = (content.items || [])
      .filter((it) => typeof it.str === 'string' && it.str.trim().length > 0)
      .map((it) => ({
        str: it.str,
        x: it.transform?.[4] ?? 0,
        y: it.transform?.[5] ?? 0,
      }));
    pages.push(items);

    // Also assemble readable text lines as fallback & debug preview
    const byY = [];
    for (const it of items) {
      let row = byY.find((r) => Math.abs(r.y - it.y) <= 3.5);
      if (!row) {
        row = { y: it.y, items: [] };
        byY.push(row);
      }
      row.items.push(it);
    }
    byY.sort((a, b) => b.y - a.y);
    for (const r of byY) {
      r.items.sort((a, b) => a.x - b.x);
      rawLines.push(r.items.map((x) => x.str).join(' '));
    }
  }

  const rawText = rawLines.join('\n');

  // Prefer coordinate-aware table parser first; fall back to text parser if needed
  let parsed = parsePositionedPdfRows(pages);
  if (parsed.length === 0 && rawText.trim()) {
    parsed = parseTextStatement(rawText);
  }

  return {
    transactions: markPotentialDuplicates(parsed, existingExpenses),
    rawText,
    pageCount: pdfDoc.numPages,
  };
}

/**
 * Marks transactions that appear to already exist in the user's expense log
 * so users never double-import the same statement.
 */
export function markPotentialDuplicates(parsedList = [], existingExpenses = []) {
  return parsedList.map((tx) => {
    const isDup =
      tx.flow === 'expense' &&
      existingExpenses.some((ex) => {
        const sameDate = ex.date === tx.date;
        const sameAmt = Math.abs((Number(ex.amount) || 0) - tx.amount) < 0.01;
        if (!sameDate || !sameAmt) return false;
        const a = String(ex.description || '').toLowerCase();
        const b = String(tx.description || '').toLowerCase();
        return a === b || a.includes(b.slice(0, 10)) || b.includes(a.slice(0, 10));
      });

    return {
      ...tx,
      isDuplicate: isDup,
      selected: isDup ? false : tx.selected,
    };
  });
}

/**
 * Auto-detects whether raw string is CSV/TSV or plain statement text and parses accordingly.
 */
export function parseBankStatementAuto(rawText, existingExpenses = []) {
  const fromCsv = parseCSVStatement(rawText);
  const parsed = fromCsv.length > 0 ? fromCsv : parseTextStatement(rawText);
  return markPotentialDuplicates(parsed, existingExpenses);
}
