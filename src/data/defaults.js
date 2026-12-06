import { getCurrentMonthKey, getTodayISO } from '../utils/formatters.js';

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

export function getDefaultAppState() {
  return {
    version: 1,
    payrollConfig: { ...DEFAULT_PAYROLL_CONFIG },
    savingsGoal: { ...DEFAULT_SAVINGS_GOAL },
    budgets: { ...DEFAULT_BUDGETS },
    expenses: createInitialExpenses(),
  };
}
