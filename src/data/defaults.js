import { getCurrentMonthKey, getTodayISO } from '../utils/formatters.js';
import { addMonthsToKey } from '../utils/payroll.js';

export const BUDGET_CATEGORIES = [
  {
    id: 'transportation',
    name: 'Transportation',
    group: 'living',
    description: 'Fuel, tolls, motorbike/car maintenance, Grab & parking',
    color: '#0ea5e9',
  },
  {
    id: 'food_dining',
    name: 'Food & Dining',
    group: 'living',
    description: 'Shift meals, groceries, mamak, coffee & dining out',
    color: '#f59e0b',
  },
  {
    id: 'housing_living',
    name: 'Housing & Living',
    group: 'living',
    description: 'Room/house rental, household essentials & laundry',
    color: '#6366f1',
  },
  {
    id: 'utilities_telecom',
    name: 'Utilities & Telecom',
    group: 'living',
    description: 'TNB electric, water, mobile data plan & Wi-Fi',
    color: '#8b5cf6',
  },
  {
    id: 'family_commitments',
    name: 'Family & Commitments',
    group: 'living',
    description: 'Parents allowance, PTPTN, insurance & fixed bills',
    color: '#ec4899',
  },
  {
    id: 'personal_lifestyle',
    name: 'Personal & Lifestyle',
    group: 'living',
    description: 'Personal care, apparel, hobbies & subscriptions',
    color: '#64748b',
  },
  {
    id: 'savings_investment',
    name: 'Savings & Investment',
    group: 'savings',
    description: 'Emergency fund, ASB, Tabung Haji, Wahed & long-term wealth',
    color: '#10b981',
  },
];

export const LIVING_CATEGORIES = BUDGET_CATEGORIES.filter((c) => c.group === 'living');
export const SAVINGS_CATEGORIES = BUDGET_CATEGORIES.filter((c) => c.group === 'savings');

export const CATEGORY_MAP = Object.fromEntries(
  BUDGET_CATEGORIES.map((cat) => [cat.id, cat])
);

export const PAYMENT_METHODS = [
  "Touch 'n Go eWallet",
  'DuitNow Transfer',
  'Debit Card',
  'Online Banking',
  'Cash',
  "Touch 'n Go Card",
];

export const SAVINGS_GOAL_PRESETS = [
  { label: 'RM 3,000 / 3m', amount: 3000, months: 3 },
  { label: 'RM 5,000 / 5m', amount: 5000, months: 5 },
  { label: 'RM 10,000 / 10m', amount: 10000, months: 10 },
  { label: 'RM 15,000 / 12m', amount: 15000, months: 12 },
];

export const ROSTER_PRESETS = [
  {
    id: 'nov_prorated_14d',
    name: 'Nov Prorated 14d',
    badge: '12h Shift',
    summary: 'Nov 10–30 • 7D + 7N',
    config: {
      scheduleMode: 'shift12',
      isNovProrated: true,
      dayShifts: 7,
      nightShifts: 7,
      restDayShifts: 0,
      publicHolidayShifts: 0,
    },
  },
  {
    id: 'standard_20d',
    name: 'Standard 20d',
    badge: '12h Shift',
    summary: 'Full Month • 10D + 10N',
    config: {
      scheduleMode: 'shift12',
      isNovProrated: false,
      dayShifts: 10,
      nightShifts: 10,
      restDayShifts: 0,
      publicHolidayShifts: 0,
    },
  },
  {
    id: 'high_grind',
    name: 'High Grind +2 Rest +1 PH',
    badge: 'Max OT',
    summary: '11D + 11N • 2 Rest • 1 PH',
    config: {
      scheduleMode: 'shift12',
      isNovProrated: false,
      dayShifts: 11,
      nightShifts: 11,
      restDayShifts: 2,
      publicHolidayShifts: 1,
    },
  },
  {
    id: 'nov_85_15d',
    name: 'Nov 8–5 15d',
    badge: 'Normal 8–5',
    summary: 'Nov 10–30 • 15d • 0h OT',
    config: {
      scheduleMode: 'normal85',
      isNovProrated: true,
      normalWorkDays: 15,
      voluntaryOtHours: 0,
      normalMealRate: 5,
      normalShiftAllowanceEnabled: false,
      restDayShifts: 0,
      publicHolidayShifts: 0,
    },
  },
  {
    id: 'full_85_22d_10ot',
    name: 'Full 8–5 22d + 10h OT',
    badge: 'Normal 8–5',
    summary: 'Full Month • 22d • 10h OT',
    config: {
      scheduleMode: 'normal85',
      isNovProrated: false,
      normalWorkDays: 22,
      voluntaryOtHours: 10,
      normalMealRate: 5,
      normalShiftAllowanceEnabled: false,
      restDayShifts: 0,
      publicHolidayShifts: 0,
    },
  },
];

export const SHIFT_12H_QUICK_TOTALS = [
  { label: '14d', total: 14, day: 7, night: 7 },
  { label: '20d', total: 20, day: 10, night: 10 },
  { label: '22d', total: 22, day: 11, night: 11 },
  { label: '26d', total: 26, day: 13, night: 13 },
];

export const NORMAL_85_QUICK_DAYS = [15, 20, 22, 24, 26];

export const DEFAULT_PAYROLL_CONFIG = {
  scheduleMode: 'shift12',
  isNovProrated: false,
  useOtCutOff: true,
  otCutOffDay: 18,
  basicMonthDays: 30,
  basicActiveDays: 30,
  dayShifts: 10,
  nightShifts: 10,
  normalWorkDays: 22,
  voluntaryOtHours: 0,
  normalMealRate: 5,
  normalShiftAllowanceEnabled: false,
  restDayShifts: 0,
  publicHolidayShifts: 0,
};

export const DEFAULT_SAVINGS_GOAL = {
  targetAmount: 10000,
  targetMonths: 10,
};

export const DEFAULT_BUDGETS = {
  transportation: 200,
  food_dining: 450,
  housing_living: 450,
  utilities_telecom: 120,
  family_commitments: 250,
  personal_lifestyle: 150,
  savings_investment: 1000,
};

export function createInitialExpenses() {
  const month = getCurrentMonthKey();
  const today = getTodayISO();
  const day = Number(today.slice(8, 10)) || 5;
  const safeDay = (d) => `${month}-${String(Math.min(d, day)).padStart(2, '0')}`;

  return [
    {
      id: 'exp-seed-1',
      date: safeDay(1),
      category: 'housing_living',
      description: 'Monthly Room Rental',
      paymentMethod: 'DuitNow Transfer',
      amount: 450.0,
    },
    {
      id: 'exp-seed-2',
      date: safeDay(2),
      category: 'transportation',
      description: 'Petronas RON95 & TNG Toll Reload',
      paymentMethod: "Touch 'n Go eWallet",
      amount: 65.0,
    },
    {
      id: 'exp-seed-3',
      date: safeDay(3),
      category: 'food_dining',
      description: 'Mydin Weekly Groceries & Shift Snacks',
      paymentMethod: 'Debit Card',
      amount: 118.5,
    },
    {
      id: 'exp-seed-4',
      date: safeDay(4),
      category: 'utilities_telecom',
      description: 'CelcomDigi Monthly Postpaid',
      paymentMethod: 'Online Banking',
      amount: 55.0,
    },
    {
      id: 'exp-seed-5',
      date: safeDay(5),
      category: 'savings_investment',
      description: 'ASB Monthly Auto-Deposit',
      paymentMethod: 'DuitNow Transfer',
      amount: 500.0,
    },
  ];
}

export const CALENDAR_SHIFT_TYPES = [
  {
    id: 'day12',
    label: 'Morning 12h',
    shortLabel: 'M12',
    hours: '8am–8pm',
    summary: 'RM10 shift + RM8 meal + 3h OT',
    chipClass: 'bg-amber-100 text-amber-900 border-amber-300',
    tileClass: 'bg-amber-50 border-amber-300 text-amber-950',
    badgeClass: 'bg-amber-500 text-white',
    dotColor: '#f59e0b',
  },
  {
    id: 'night12',
    label: 'Night 12h',
    shortLabel: 'N12',
    hours: '8pm–8am',
    summary: 'RM15 shift + RM8 meal + 3h OT',
    chipClass: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    tileClass: 'bg-indigo-50 border-indigo-300 text-indigo-950',
    badgeClass: 'bg-indigo-600 text-white',
    dotColor: '#4f46e5',
  },
  {
    id: 'normal85',
    label: 'Normal 8–5',
    shortLabel: '8–5',
    hours: '8am–5pm',
    summary: '0 auto-OT + custom OT hrs',
    chipClass: 'bg-sky-100 text-sky-900 border-sky-300',
    tileClass: 'bg-sky-50 border-sky-300 text-sky-950',
    badgeClass: 'bg-sky-600 text-white',
    dotColor: '#0284c7',
  },
  {
    id: 'rest',
    label: 'Rest Day 2.0x',
    shortLabel: 'RD',
    hours: '12h Call-In',
    summary: 'RM 200.96/shift (2.0x)',
    chipClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    tileClass: 'bg-emerald-50 border-emerald-300 text-emerald-950',
    badgeClass: 'bg-emerald-600 text-white',
    dotColor: '#10b981',
  },
  {
    id: 'ph',
    label: 'Public Hol 3.0x',
    shortLabel: 'PH',
    hours: '12h Call-In',
    summary: 'RM 228.37/shift (3.0x)',
    chipClass: 'bg-rose-100 text-rose-900 border-rose-300',
    tileClass: 'bg-rose-50 border-rose-300 text-rose-950',
    badgeClass: 'bg-rose-600 text-white',
    dotColor: '#e11d48',
  },
  {
    id: 'off',
    label: 'Off / Clear',
    shortLabel: 'OFF',
    hours: 'Rest Day',
    summary: 'Remove shift from day',
    chipClass: 'bg-slate-100 text-slate-700 border-slate-300',
    tileClass: 'bg-white border-slate-200 text-slate-500',
    badgeClass: 'bg-slate-400 text-white',
    dotColor: '#94a3b8',
  },
];

export const CALENDAR_SHIFT_MAP = Object.fromEntries(
  CALENDAR_SHIFT_TYPES.map((s) => [s.id, s])
);

export const DEFAULT_PROJECTION_SETTINGS = {
  years: 1,
  startingSavings: 0,
  annualIncrementPct: 5,
  annualBonusMonths: 1,
  dividendRatePct: 5.25,
  livingInflationPct: 2.5,
  useCalendarOverrides: true,
};

/**
 * Generates a realistic 5/2 & 5/3 rotating shift schedule for any YYYY-MM month.
 */
export function generateRotating5253Month(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  // 15-day repeating cycle: 5 Morning -> 2 Off -> 5 Night -> 3 Off
  const cycle = [
    'day12', 'day12', 'day12', 'day12', 'day12',
    'off', 'off',
    'night12', 'night12', 'night12', 'night12', 'night12',
    'off', 'off', 'off',
  ];
  const entries = {};
  for (let d = 1; d <= daysInMonth; d++) {
    const type = cycle[(d - 1) % cycle.length];
    if (type !== 'off') {
      const iso = `${monthKey}-${String(d).padStart(2, '0')}`;
      entries[iso] = { type, otHours: 0 };
    }
  }
  return entries;
}

/**
 * Generates a standard Mon–Fri Normal 8am–5pm schedule for any YYYY-MM month.
 */
export function generateNormalMonFriMonth(monthKey, defaultOtHours = 0) {
  const [year, month] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const entries = {};
  for (let d = 1; d <= daysInMonth; d++) {
    const dow = new Date(year, month - 1, d).getDay(); // 0=Sun, 6=Sat
    if (dow >= 1 && dow <= 5) {
      const iso = `${monthKey}-${String(d).padStart(2, '0')}`;
      entries[iso] = { type: 'normal85', otHours: defaultOtHours };
    }
  }
  return entries;
}

export function createInitialInvestments() {
  return [
    {
      id: 'inv-seed-1',
      name: 'ASB Utama',
      type: 'asb',
      riskLevel: 'low',
      platform: 'myASNB',
      investedAmount: 2500,
      currentValue: 2630,
      monthlyContribution: 350,
      expectedReturnPct: 5.25,
      certificateAmount: 0,
      financingRatePct: 0,
      notes: 'Emergency & core Bumiputera dividend fund',
    },
    {
      id: 'inv-seed-2',
      name: 'Public Gold GAP (999.9)',
      type: 'gold',
      riskLevel: 'medium',
      platform: 'Public Gold',
      investedAmount: 1200,
      currentValue: 1340,
      monthlyContribution: 150,
      expectedReturnPct: 8.0,
      certificateAmount: 0,
      financingRatePct: 0,
      notes: 'Inflation hedge (~3.1g accumulated)',
    },
    {
      id: 'inv-seed-3',
      name: 'Bursa & US ETF Growth',
      type: 'stocks',
      riskLevel: 'high',
      platform: 'Moomoo',
      investedAmount: 1000,
      currentValue: 1085,
      monthlyContribution: 200,
      expectedReturnPct: 10.0,
      certificateAmount: 0,
      financingRatePct: 0,
      notes: 'Long-term monthly DCA',
    },
  ];
}

export function getDefaultAppState() {
  const currentMonth = getCurrentMonthKey();
  const prevMonth = addMonthsToKey(currentMonth, -1);
  return {
    version: 4,
    payrollConfig: { ...DEFAULT_PAYROLL_CONFIG },
    useCalendarForLivePayroll: false,
    activeCalendarMonth: currentMonth,
    calendarRosters: {
      [prevMonth]: generateRotating5253Month(prevMonth),
      [currentMonth]: generateRotating5253Month(currentMonth),
    },
    projectionSettings: { ...DEFAULT_PROJECTION_SETTINGS },
    savingsGoal: { ...DEFAULT_SAVINGS_GOAL },
    budgets: { ...DEFAULT_BUDGETS },
    expenses: createInitialExpenses(),
    investments: createInitialInvestments(),
  };
}
