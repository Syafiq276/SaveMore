import {
  BUDGET_CATEGORIES,
  CALENDAR_SHIFT_MAP,
  CATEGORY_MAP,
  DEFAULT_BUDGETS,
  DEFAULT_PAYROLL_CONFIG,
  DEFAULT_PROJECTION_SETTINGS,
  DEFAULT_SAVINGS_GOAL,
  createInitialInvestments,
  generateRotating5253Month,
  getDefaultAppState,
} from '../data/defaults.js';
import { INVESTMENT_TYPE_MAP, RISK_LEVEL_MAP } from './investments.js';
import { getCurrentMonthKey } from './formatters.js';

export const STORAGE_KEY = 'savemore_qc_tracker_v1';

/**
 * Safely loads persisted application state from localStorage with schema migration fallback.
 */
export function loadAppState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultAppState();

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return getDefaultAppState();
    }

    return sanitizeImportedState(parsed);
  } catch (err) {
    console.warn('SaveMore: Failed to load localStorage state, using defaults.', err);
    return getDefaultAppState();
  }
}

/**
 * Persists full application state to localStorage.
 */
export function saveAppState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('SaveMore: Failed to persist state to localStorage.', err);
  }
}

/**
 * Validates and merges any loaded or imported JSON backup into a clean app state object.
 */
export function sanitizeImportedState(input) {
  if (!input || typeof input !== 'object') {
    throw new Error('Invalid backup format: expected a JSON object.');
  }
  const raw =
    input.data && typeof input.data === 'object' && !Array.isArray(input.data)
      ? input.data
      : input;

  const payrollConfig = {
    ...DEFAULT_PAYROLL_CONFIG,
    ...(raw.payrollConfig && typeof raw.payrollConfig === 'object'
      ? raw.payrollConfig
      : {}),
  };

  const savingsGoal = {
    ...DEFAULT_SAVINGS_GOAL,
    ...(raw.savingsGoal && typeof raw.savingsGoal === 'object'
      ? raw.savingsGoal
      : {}),
  };

  const budgets = { ...DEFAULT_BUDGETS };
  if (raw.budgets && typeof raw.budgets === 'object') {
    for (const cat of BUDGET_CATEGORIES) {
      const val = Number(raw.budgets[cat.id]);
      if (!Number.isNaN(val) && val >= 0) {
        budgets[cat.id] = val;
      }
    }
  }

  const validCategoryIds = new Set(BUDGET_CATEGORIES.map((c) => c.id));
  const expenses = Array.isArray(raw.expenses)
    ? raw.expenses
        .filter((e) => e && typeof e === 'object')
        .map((e, idx) => ({
          id: String(e.id || `exp-import-${Date.now()}-${idx}`),
          date: typeof e.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date)
            ? e.date
            : new Date().toISOString().slice(0, 10),
          category: validCategoryIds.has(e.category)
            ? e.category
            : 'personal_lifestyle',
          description: String(e.description || 'Untitled Expense').slice(0, 140),
          paymentMethod: String(e.paymentMethod || 'Cash'),
          amount: Math.max(0, Number(e.amount) || 0),
        }))
    : [];

  const currentMonth = getCurrentMonthKey();
  const activeCalendarMonth =
    typeof raw.activeCalendarMonth === 'string' &&
    /^\d{4}-\d{2}$/.test(raw.activeCalendarMonth)
      ? raw.activeCalendarMonth
      : currentMonth;

  const calendarRosters = {};
  if (raw.calendarRosters && typeof raw.calendarRosters === 'object') {
    for (const [mKey, monthMap] of Object.entries(raw.calendarRosters)) {
      if (!/^\d{4}-\d{2}$/.test(mKey) || !monthMap || typeof monthMap !== 'object') {
        continue;
      }
      const cleanMonth = {};
      for (const [iso, entry] of Object.entries(monthMap)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || !entry || typeof entry !== 'object') {
          continue;
        }
        if (CALENDAR_SHIFT_MAP[entry.type] && entry.type !== 'off') {
          cleanMonth[iso] = {
            type: entry.type,
            otHours: Math.max(0, Math.min(12, Number(entry.otHours) || 0)),
          };
        }
      }
      calendarRosters[mKey] = cleanMonth;
    }
  } else {
    calendarRosters[currentMonth] = generateRotating5253Month(currentMonth);
  }

  const projectionSettings = {
    ...DEFAULT_PROJECTION_SETTINGS,
    ...(raw.projectionSettings && typeof raw.projectionSettings === 'object'
      ? raw.projectionSettings
      : {}),
  };

  const investments = Array.isArray(raw.investments)
    ? raw.investments
        .filter((inv) => inv && typeof inv === 'object')
        .map((inv, idx) => {
          const safeType = INVESTMENT_TYPE_MAP[inv.type] ? inv.type : 'custom';
          const safeRisk = RISK_LEVEL_MAP[inv.riskLevel]
            ? inv.riskLevel
            : INVESTMENT_TYPE_MAP[safeType]?.defaultRisk || 'medium';
          return {
            id: String(inv.id || `inv-import-${Date.now()}-${idx}`),
            name: String(inv.name || 'Untitled Investment').slice(0, 100),
            type: safeType,
            riskLevel: safeRisk,
            platform: String(inv.platform || '').slice(0, 60),
            investedAmount: Math.max(0, Number(inv.investedAmount) || 0),
            currentValue: Math.max(0, Number(inv.currentValue) || 0),
            monthlyContribution: Math.max(0, Number(inv.monthlyContribution) || 0),
            expectedReturnPct: Number.isFinite(Number(inv.expectedReturnPct))
              ? Number(inv.expectedReturnPct)
              : INVESTMENT_TYPE_MAP[safeType]?.defaultReturnPct || 5,
            certificateAmount: Math.max(0, Number(inv.certificateAmount) || 0),
            financingRatePct: Math.max(0, Number(inv.financingRatePct) || 0),
            notes: String(inv.notes || '').slice(0, 160),
          };
        })
    : createInitialInvestments();

  const holidayState =
    typeof raw.holidayState === 'string' && raw.holidayState.trim()
      ? raw.holidayState.trim()
      : 'selangor';

  const customHolidays = {};
  if (raw.customHolidays && typeof raw.customHolidays === 'object') {
    for (const [iso, item] of Object.entries(raw.customHolidays)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || !item?.name) continue;
      customHolidays[iso] = {
        name: String(item.name).slice(0, 80),
        source: String(item.source || 'google'),
      };
    }
  }

  const incomeLogs = Array.isArray(raw.incomeLogs)
    ? raw.incomeLogs
        .filter((e) => e && typeof e === 'object')
        .map((e, idx) => ({
          id: String(e.id || `inc-import-${Date.now()}-${idx}`),
          date:
            typeof e.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date)
              ? e.date
              : new Date().toISOString().slice(0, 10),
          category:
            e.category === 'salary_income' ? 'salary_income' : 'other_income',
          description: String(e.description || 'Bank Credit').slice(0, 140),
          paymentMethod: String(e.paymentMethod || 'Online Banking'),
          amount: Math.max(0, Number(e.amount) || 0),
        }))
    : [];

  const dashboardMonth =
    raw.dashboardMonth === 'all' ||
    (typeof raw.dashboardMonth === 'string' &&
      /^\d{4}-\d{2}$/.test(raw.dashboardMonth))
      ? raw.dashboardMonth
      : currentMonth;

  return {
    version: 5,
    payrollConfig,
    useCalendarForLivePayroll: Boolean(raw.useCalendarForLivePayroll),
    activeCalendarMonth,
    dashboardMonth,
    calendarRosters,
    holidayState,
    customHolidays,
    projectionSettings,
    savingsGoal,
    budgets,
    expenses,
    incomeLogs,
    investments,
  };
}

/**
 * Counts every major section inside an app state object for transparent backup/restore summaries.
 */
export function summarizeAppState(state = {}) {
  const calendarMonths = Object.values(state.calendarRosters || {}).filter(
    (m) => m && Object.keys(m).length > 0
  ).length;
  const scheduledShiftDays = Object.values(state.calendarRosters || {}).reduce(
    (sum, m) => sum + (m ? Object.keys(m).length : 0),
    0
  );
  return {
    expenses: Array.isArray(state.expenses) ? state.expenses.length : 0,
    incomeLogs: Array.isArray(state.incomeLogs) ? state.incomeLogs.length : 0,
    investments: Array.isArray(state.investments) ? state.investments.length : 0,
    calendarMonths,
    scheduledShiftDays,
    customHolidays: Object.keys(state.customHolidays || {}).length,
    budgetCategories: Object.keys(state.budgets || {}).length,
  };
}

/**
 * Triggers a browser file download with given filename, content, and MIME type.
 */
function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/**
 * Escapes a CSV cell safely against commas, quotes, and newlines.
 */
function csvCell(val) {
  const str = String(val ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Exports expense records (and summary header) as a clean CSV file.
 */
export function exportExpensesToCSV(expenses, label = 'all') {
  const headers = [
    'Date',
    'Category',
    'Group',
    'Description / Vendor',
    'Payment Method',
    'Amount (RM)',
  ];

  const rows = [...expenses]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((item) => {
      const cat = CATEGORY_MAP[item.category];
      return [
        csvCell(item.date),
        csvCell(cat ? cat.name : item.category),
        csvCell(cat ? (cat.group === 'savings' ? 'Savings' : 'Living') : 'Living'),
        csvCell(item.description),
        csvCell(item.paymentMethod),
        csvCell((Number(item.amount) || 0).toFixed(2)),
      ].join(',');
    });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    `savemore-expenses-${label}-${stamp}.csv`,
    csvContent,
    'text/csv;charset=utf-8;'
  );
}

/**
 * Exports COMPLETE application backup (shift settings, calendar rosters, holidays,
 * 1–5yr projection settings, savings goals, budgets, expenses, bank-in incomes,
 * and investment portfolio) as a single JSON snapshot.
 */
export function exportBackupJSON(state) {
  const counts = summarizeAppState(state);
  const payload = {
    app: 'SaveMore MY — Full System Backup',
    schemaVersion: 5,
    exportedAt: new Date().toISOString(),
    sectionsIncluded: [
      'payrollConfig',
      'calendarRosters',
      'holidayState',
      'customHolidays',
      'projectionSettings',
      'savingsGoal',
      'budgets',
      'expenses',
      'incomeLogs',
      'investments',
    ],
    counts,
    ...state,
  };
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    `savemore-full-backup-${stamp}.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8;'
  );
  return counts;
}

/**
 * Exports investment holdings portfolio as CSV.
 */
export function exportInvestmentsToCSV(investments = []) {
  const headers = [
    'Asset Name',
    'Type',
    'Risk Level',
    'Platform',
    'Invested Capital (RM)',
    'Current Value (RM)',
    'Profit/Loss (RM)',
    'Monthly Contribution (RM)',
    'Expected Return (% p.a.)',
    'ASB-F Certificate (RM)',
    'Financing Rate (% p.a.)',
    'Notes',
  ];

  const rows = investments.map((inv) => {
    const invested = Number(inv.investedAmount) || 0;
    const current = Number(inv.currentValue) || 0;
    const pl = current - invested;
    const typeMeta = INVESTMENT_TYPE_MAP[inv.type];
    return [
      csvCell(inv.name),
      csvCell(typeMeta ? typeMeta.label : inv.type),
      csvCell(String(inv.riskLevel || 'medium').toUpperCase()),
      csvCell(inv.platform || ''),
      csvCell(invested.toFixed(2)),
      csvCell(current.toFixed(2)),
      csvCell(pl.toFixed(2)),
      csvCell((Number(inv.monthlyContribution) || 0).toFixed(2)),
      csvCell((Number(inv.expectedReturnPct) || 0).toFixed(2)),
      csvCell((Number(inv.certificateAmount) || 0).toFixed(2)),
      csvCell((Number(inv.financingRatePct) || 0).toFixed(2)),
      csvCell(inv.notes || ''),
    ].join(',');
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    `savemore-investments-${stamp}.csv`,
    csvContent,
    'text/csv;charset=utf-8;'
  );
}
