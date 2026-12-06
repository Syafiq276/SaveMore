/**
 * Client-Side Malaysian Bank Statement Parser & Smart Auto-Categorizer
 *
 * Supports:
 * - CSV / TSV exports from Maybank (M2U/MAE), CIMB, Public Bank, RHB, Bank Islam,
 *   Hong Leong, Touch 'n Go eWallet, GXBank, AEON Bank, Wise, and generic CSVs.
 * - Raw copy-pasted text from PDF bank statements.
 * - Direct .pdf upload via zero-dependency browser FlateDecode stream extraction
 *   (falls back cleanly to CSV/Paste guidance for encrypted or scanned PDFs).
 *
 * 100% client-side — bank data never leaves the user's browser.
 */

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
  'INTEREST',
  'CASHBACK',
  'REBATE',
  'REFUND',
  'CLAIM',
  'REIMBURSEMENT',
];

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

  // 2. DD/MM/YYYY or DD-MM-YYYY or DD/MM/YY
  m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/);
  if (m) {
    let [, d, mo, y] = m;
    if (y.length === 2) y = `20${y}`;
    if (Number(mo) >= 1 && Number(mo) <= 12 && Number(d) >= 1 && Number(d) <= 31) {
      return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // 3. DD MMM YYYY or DD MMM YY (English or Bahasa Malaysia months)
  m = s.match(/^(\d{1,2})\s+([A-Za-z]{3,4})\s+(\d{2,4})/);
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
  const cleaned = str
    .replace(/RM|MYR|\s|,|\(|\)|CR|DR/gi, '')
    .trim();

  if (!cleaned || !/^[+-]?\d+(\.\d+)?$/.test(cleaned)) return NaN;
  const num = Number(cleaned);
  return isParenNeg ? -Math.abs(num) : num;
}

/**
 * Auto-detects payment method from Malaysian bank description keywords.
 */
export function detectPaymentMethod(description = '') {
  const upper = String(description).toUpperCase();
  if (/TNG|TOUCH\s*'?N\s*GO|EWALLET|E-WALLET|DUITNOW QR.*TNG/.test(upper)) {
    return "Touch 'n Go eWallet";
  }
  if (/DUITNOW|IBG|INSTANT TRANSFER|FUND TRANSFER|QR PAY/.test(upper)) {
    return 'DuitNow Transfer';
  }
  if (/DEBIT|VISA|MASTERCARD|MYDEBIT|POS\b|CARD PURCHASE|CONTACTLESS/.test(upper)) {
    return 'Debit Card';
  }
  if (/FPX|JOMPAY|BILL PAYMENT|AUTODEBIT|STANDING INSTRUCTION/.test(upper)) {
    return 'Online Banking';
  }
  if (/ATM|CASH WITHDRAWAL|CDM/.test(upper)) {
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

  // Fallback for expense
  return {
    flow: 'expense',
    category: 'personal_lifestyle',
    paymentMethod: detectPaymentMethod(description),
  };
}

/**
 * Splits a single CSV/TSV line respecting quoted commas.
 */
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

  // Detect delimiter from first 15 lines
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

  // Find header row index (bank CSVs often have 2–8 account metadata rows at top)
  let headerIdx = -1;
  let colMap = {};

  for (let i = 0; i < Math.min(lines.length, 25); i++) {
    const cols = splitDelimitedLine(lines[i], delimiter).map((c) =>
      c.toLowerCase().replace(/[^a-z0-9\s/]/g, '').trim()
    );
    const dateIdx = cols.findIndex((c) =>
      /^(date|txn date|trans date|transaction date|tarikh|value date|posting date)$/.test(c) ||
      c.includes('date')
    );
    const descIdx = cols.findIndex((c) =>
      /(description|particular|detail|merchant|narrative|reference|remark|butiran|transaction)/.test(c) &&
      !c.includes('date') &&
      !c.includes('type')
    );
    const debitIdx = cols.findIndex((c) =>
      /(debit|withdrawal|money out|outflow|spent|dr\b|keluar)/.test(c)
    );
    const creditIdx = cols.findIndex((c) =>
      /(credit|deposit|money in|inflow|received|cr\b|masuk)/.test(c)
    );
    const amountIdx = cols.findIndex((c) =>
      /(amount|amaun|value|total|rm\b|myr)/.test(c) && !c.includes('balance')
    );
    const typeIdx = cols.findIndex((c) =>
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

    // Skip summary/opening/closing balance lines
    if (/^(opening|closing|beginning|ending)\s+balance/i.test(description)) {
      continue;
    }

    let flow = 'expense';
    let amount = 0;

    if (colMap.debitIdx !== -1 || colMap.creditIdx !== -1) {
      const debitVal =
        colMap.debitIdx !== -1 ? parseAmountValue(cells[colMap.debitIdx]) : NaN;
      const creditVal =
        colMap.creditIdx !== -1 ? parseAmountValue(cells[colMap.creditIdx]) : NaN;

      if (!Number.isNaN(creditVal) && Math.abs(creditVal) > 0 && (Number.isNaN(debitVal) || debitVal === 0)) {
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

/**
 * Parses pasted plain text or extracted PDF text from Malaysian bank statements.
 */
export function parseTextStatement(rawText) {
  const text = String(rawText || '');
  if (!text.trim()) return [];

  // Attempt to detect statement year from header (e.g. "Statement Date: 31/12/2026" or "Dec 2026")
  const yearMatch = text.match(/\b(202\d)\b/);
  const fallbackYear = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const dateStartRegex =
    /^(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}(?:[-/]\d{2,4})?|\d{1,2}\s+(?:Jan|Feb|Mar|Mac|Apr|May|Mei|Jun|Jul|Aug|Ogs|Sep|Sept|Oct|Okt|Nov|Dec|Dis)\s+\d{2,4})\b/i;

  const transactions = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const dm = line.match(dateStartRegex);
    if (!dm) continue;

    const isoDate = parseMalaysianDate(dm[1], fallbackYear);
    if (!isoDate) continue;

    // Combine with next line if current line doesn't contain a decimal currency figure yet
    let combined = line.slice(dm[0].length).trim();
    const moneyPattern =
      '([+-]?\\s*(?:RM|MYR)?\\s*\\d{1,3}(?:,\\d{3})*\\.\\d{2}\\s*(?:CR|DR)?|[+-]\\s*(?:RM|MYR)?\\s*\\d+\\.\\d{2})';
    const hasMoneyRegex = new RegExp(moneyPattern, 'i');
    const moneyRegex = new RegExp(moneyPattern, 'gi');

    if (!hasMoneyRegex.test(combined) && i + 1 < lines.length && !dateStartRegex.test(lines[i + 1])) {
      combined = `${combined} ${lines[i + 1]}`.trim();
      i += 1;
    }

    const amountsFound = [...combined.matchAll(moneyRegex)].map((m) => m[0].trim());
    if (amountsFound.length === 0) continue;

    // When a statement line ends with `[TransactionAmount] [RunningBalance]`,
    // the FIRST amount is the transaction amount and the LAST is the running balance!
    const txAmountStr = amountsFound[0];
    const parsedNum = parseAmountValue(txAmountStr);
    if (Number.isNaN(parsedNum) || parsedNum === 0) continue;

    // Clean description by stripping out currency amounts
    let description = combined
      .replace(moneyRegex, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!description) description = 'Bank Statement Entry';
    if (/^(opening|closing|beginning|ending)\s+balance/i.test(description)) {
      continue;
    }

    const upperAmt = txAmountStr.toUpperCase();
    const upperDesc = description.toUpperCase();
    const isCredit =
      upperAmt.includes('CR') ||
      upperAmt.startsWith('+') ||
      (!upperAmt.includes('DR') &&
        !upperAmt.startsWith('-') &&
        INCOME_KEYWORDS.some((kw) => upperDesc.includes(kw)));

    const flow = isCredit ? 'income' : 'expense';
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
 * Decodes PDF literal strings inside `( ... )` handling escaped characters.
 */
function decodePdfLiteral(str) {
  return str
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, ' ')
    .replace(/\\t/g, ' ')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\');
}

/**
 * Extracts text tokens from a raw PDF content stream (`BT ... Tj / TJ ... ET`).
 */
function extractTextFromPdfStream(streamText) {
  const outputLines = [];
  const blocks = streamText.match(/BT[\s\S]*?ET/g) || [];
  for (const block of blocks) {
    let line = '';
    // Match both `(text) Tj` and `[(a) -20 (b)] TJ`
    const tokens = block.match(/\((?:\\.|[^\\()])*\)\s*Tj|\[[\s\S]*?\]\s*TJ|T[dD*]/g) || [];
    for (const tok of tokens) {
      if (tok === 'T*' || tok === 'Td' || tok === 'TD') {
        if (line.trim()) {
          outputLines.push(line.trim());
          line = '';
        }
      } else if (tok.endsWith('Tj')) {
        const inner = tok.slice(1, tok.lastIndexOf(')'));
        line += decodePdfLiteral(inner);
      } else if (tok.endsWith('TJ')) {
        const parts = tok.match(/\((?:\\.|[^\\()])*\)/g) || [];
        for (const p of parts) {
          line += decodePdfLiteral(p.slice(1, -1));
        }
        line += ' ';
      }
    }
    if (line.trim()) outputLines.push(line.trim());
  }
  return outputLines.join('\n');
}

/**
 * Decompresses zlib/deflate bytes using the native browser DecompressionStream API.
 */
async function inflateBytes(uint8) {
  if (typeof DecompressionStream === 'undefined') return null;
  for (const fmt of ['deflate', 'deflate-raw']) {
    try {
      const ds = new DecompressionStream(fmt);
      const writer = ds.writable.getWriter();
      writer.write(uint8);
      writer.close();
      const reader = ds.readable.getReader();
      const chunks = [];
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        chunks.push(value);
      }
      const totalLen = chunks.reduce((s, c) => s + c.length, 0);
      const out = new Uint8Array(totalLen);
      let offset = 0;
      for (const c of chunks) {
        out.set(c, offset);
        offset += c.length;
      }
      return new TextDecoder('latin1').decode(out);
    } catch {
      // Try next deflate format
    }
  }
  return null;
}

/**
 * Zero-dependency client-side PDF text extractor for standard text-based bank statements.
 */
export async function extractTextFromPDFFile(file) {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const latin1 = new TextDecoder('latin1').decode(bytes);

  const chunks = [];

  // Check uncompressed BT..ET blocks directly
  const directText = extractTextFromPdfStream(latin1);
  if (directText.trim()) chunks.push(directText);

  // Locate `stream ... endstream` segments and inflate FlateDecode streams
  let searchPos = 0;
  while (searchPos < latin1.length) {
    const sIdx = latin1.indexOf('stream', searchPos);
    if (sIdx === -1) break;
    let start = sIdx + 6;
    if (latin1[start] === '\r' && latin1[start + 1] === '\n') start += 2;
    else if (latin1[start] === '\n') start += 1;

    const eIdx = latin1.indexOf('endstream', start);
    if (eIdx === -1) break;
    searchPos = eIdx + 9;

    const slice = bytes.subarray(start, eIdx);
    if (slice.length < 8 || slice.length > 4_000_000) continue;

    const inflated = await inflateBytes(slice);
    if (inflated && inflated.includes('BT')) {
      const extracted = extractTextFromPdfStream(inflated);
      if (extracted.trim()) chunks.push(extracted);
    }
  }

  return chunks.join('\n');
}

/**
 * Marks transactions that appear to already exist in the user's expense log
 * (same date + exact amount + overlapping description) so users don't double-import.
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
