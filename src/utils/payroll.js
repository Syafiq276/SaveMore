/**
 * Malaysian Employment Act 1955 — QC Technician Payroll, 18th Cut-Off Calendar Roster & Multi-Year Projection Engine
 *
 * Contractual Baseline:
 * - Monthly Base Salary: RM 1,900.00 (prorated across actual calendar days: 28/29/30/31)
 * - Fixed Transport Allowance: RM 110.00 / month (prorated across actual calendar days)
 * - OT & Variable Shift Pay Cut-Off: 18th of each month (Prev Month 19th – Current Month 18th)
 * - Statutory Denominator (Section 60I): 26 days/month, 8 normal hours/day
 *
 * Statutory Hourly & Shift Rates:
 * - ORP (Ordinary Rate of Pay) = RM 1,900 / 26 = RM 73.0769... (~RM 73.08/day)
 * - HRP (Hourly Rate of Pay)   = ORP / 8       = RM 9.1346...  (~RM 9.135/hr)
 * - Normal OT (1.5x HRP)       = RM 13.7019... (~RM 13.70/hr)
 * - Mandatory 12h Shift OT     = 3 hrs * 1.5x HRP = RM 41.1058... (~RM 41.11/shift)
 * - Rest Day 12h Shift (2.0x)  = (2 * ORP) + (3 * HRP * 2.0) = RM 200.9615... (~RM 200.96/shift)
 * - Public Holiday 12h (3.0x)  = (2 * ORP) + (3 * HRP * 3.0) = RM 228.3654... (~RM 228.37/shift)
 */

export const PAYROLL_CONSTANTS = {
  BASE_SALARY: 1900,
  TRANSPORT_ALLOWANCE: 110,

  // November Start Date Proration (Nov 10 – Nov 30 inclusive = 21 of 30 calendar days)
  PRORATION_WORK_DAYS: 21,
  PRORATION_MONTH_DAYS: 30,

  // Monthly OT / Attendance Cut-Off Day (18th of each month: Prev 19th – Curr 18th)
  DEFAULT_OT_CUTOFF_DAY: 18,

  // Employment Act 1955 statutory divisors
  STATUTORY_DAYS_PER_MONTH: 26,
  NORMAL_HOURS_PER_DAY: 8,

  // 12-Hour Rotating Shift parameters (8 normal hrs + 3 mandatory OT hrs + 1 hr break)
  MANDATORY_OT_HOURS_PER_SHIFT: 3,
  DAY_SHIFT_ALLOWANCE: 10,
  NIGHT_SHIFT_ALLOWANCE: 15,
  SHIFT_12H_MEAL_SUBSIDY: 8, // Breakfast RM 3 + Lunch/Dinner RM 5

  // Normal 8am-5pm mode parameters
  NORMAL_SHIFT_ALLOWANCE_RATE: 10,
  MAX_VOLUNTARY_OT_HOURS: 104, // EA 1955 statutory monthly overtime limit

  // Statutory Deduction Rates
  EPF_EMPLOYEE_RATE: 0.11, // 11% employee statutory contribution
  EPF_EMPLOYER_RATE: 0.13, // 13% statutory employer contribution (wages <= RM 5,000)
  SOCSO_EIS_ESTIMATE_RATE: 0.007, // ~0.7% estimated combined SOCSO + EIS
};

/**
 * Returns the number of calendar days (28, 29, 30, or 31) in a YYYY-MM month.
 */
export function getDaysInMonth(monthKey) {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return 30;
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

/**
 * Shifts a YYYY-MM key forward or backward by `deltaMonths`.
 */
export function addMonthsToKey(monthKey, deltaMonths) {
  const [y, m] = (monthKey || '2026-12').split('-').map(Number);
  const d = new Date(y, m - 1 + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function shortMonthName(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-MY', { month: 'short' });
}

/**
 * Extracts variable shift entries for a payslip month under the 18th OT Cut-Off rule:
 * - Basic Salary & Transport cover 1st – 30th/31st of `monthKey`
 * - OT, Shift Allowances, Meal Subsidies, Rest Day & PH Call-Ins cover:
 *   Previous Month (cutOffDay + 1 .. end) + Current Month (1 .. cutOffDay)
 * - Current Month (cutOffDay + 1 .. end) rolls forward into Next Month's payslip.
 */
export function getCutOffWindowEntries(
  calendarRosters = {},
  monthKey,
  useOtCutOff = true,
  otCutOffDay = PAYROLL_CONSTANTS.DEFAULT_OT_CUTOFF_DAY
) {
  const safeCutOff = clampNumber(Math.round(Number(otCutOffDay) || 18), 1, 28);
  const currMonthDays = getDaysInMonth(monthKey);
  const currMonthName = shortMonthName(monthKey);
  const currEntries = calendarRosters?.[monthKey] || {};

  if (!useOtCutOff) {
    const windowEntries = {};
    for (const [iso, entry] of Object.entries(currEntries)) {
      if (entry && entry.type && entry.type !== 'off') {
        windowEntries[iso] = entry;
      }
    }
    return {
      useOtCutOff: false,
      otCutOffDay: safeCutOff,
      prevMonthKey: addMonthsToKey(monthKey, -1),
      nextMonthKey: addMonthsToKey(monthKey, 1),
      currMonthDays,
      windowEntries,
      carryForwardEntries: {},
      prevPartWorkDays: 0,
      currPartWorkDays: Object.keys(windowEntries).length,
      carryForwardWorkDays: 0,
      windowLabel: `1 ${currMonthName} – ${currMonthDays} ${currMonthName}`,
      basicPeriodLabel: `1 ${currMonthName} – ${currMonthDays} ${currMonthName} (${currMonthDays}d)`,
      carryForwardLabel: '',
    };
  }

  const prevMonthKey = addMonthsToKey(monthKey, -1);
  const nextMonthKey = addMonthsToKey(monthKey, 1);
  const prevMonthDays = getDaysInMonth(prevMonthKey);
  const prevMonthName = shortMonthName(prevMonthKey);
  const prevEntries = calendarRosters?.[prevMonthKey] || {};

  const windowEntries = {};
  const carryForwardEntries = {};
  let prevPartWorkDays = 0;
  let currPartWorkDays = 0;
  let carryForwardWorkDays = 0;

  // 1. Previous month (cutOffDay + 1 .. end of prev month) -> Paid in THIS month's payslip
  for (const [iso, entry] of Object.entries(prevEntries)) {
    if (!entry || !entry.type || entry.type === 'off') continue;
    const dayNum = Number(iso.slice(8, 10));
    if (dayNum > safeCutOff) {
      windowEntries[iso] = entry;
      prevPartWorkDays += 1;
    }
  }

  // 2. Current month split at cutOffDay:
  //    - Days 1..cutOffDay -> Paid in THIS month's payslip
  //    - Days (cutOffDay+1)..30/31 -> Rolls over to NEXT month's payslip
  for (const [iso, entry] of Object.entries(currEntries)) {
    if (!entry || !entry.type || entry.type === 'off') continue;
    const dayNum = Number(iso.slice(8, 10));
    if (dayNum <= safeCutOff) {
      windowEntries[iso] = entry;
      currPartWorkDays += 1;
    } else {
      carryForwardEntries[iso] = entry;
      carryForwardWorkDays += 1;
    }
  }

  return {
    useOtCutOff: true,
    otCutOffDay: safeCutOff,
    prevMonthKey,
    nextMonthKey,
    prevMonthDays,
    currMonthDays,
    windowEntries,
    carryForwardEntries,
    prevPartWorkDays,
    currPartWorkDays,
    carryForwardWorkDays,
    windowLabel: `${safeCutOff + 1} ${prevMonthName} – ${safeCutOff} ${currMonthName}`,
    basicPeriodLabel: `1 ${currMonthName} – ${currMonthDays} ${currMonthName} (${currMonthDays}d)`,
    carryForwardLabel: `${safeCutOff + 1} ${currMonthName} – ${currMonthDays} ${currMonthName}`,
  };
}

/**
 * Computes statutory rates dynamically from any monthly base salary
 * (supports default RM 1,900 contract base AND future annual increments in multi-year projections).
 */
export function getStatutoryRates(baseSalary = PAYROLL_CONSTANTS.BASE_SALARY) {
  const orp = baseSalary / PAYROLL_CONSTANTS.STATUTORY_DAYS_PER_MONTH;
  const hrp = orp / PAYROLL_CONSTANTS.NORMAL_HOURS_PER_DAY;
  const ot15x = hrp * 1.5;
  const mandatoryOtPerShift =
    PAYROLL_CONSTANTS.MANDATORY_OT_HOURS_PER_SHIFT * ot15x;
  const restDayPerShift =
    2 * orp + PAYROLL_CONSTANTS.MANDATORY_OT_HOURS_PER_SHIFT * hrp * 2.0;
  const publicHolidayPerShift =
    2 * orp + PAYROLL_CONSTANTS.MANDATORY_OT_HOURS_PER_SHIFT * hrp * 3.0;

  return {
    orp,
    hrp,
    ot15x,
    mandatoryOtPerShift,
    restDayPerShift,
    publicHolidayPerShift,
  };
}

const BASE_RATES = getStatutoryRates(PAYROLL_CONSTANTS.BASE_SALARY);

export const STATUTORY_ORP = BASE_RATES.orp;
export const STATUTORY_HRP = BASE_RATES.hrp;
export const OT_RATE_1_5X = BASE_RATES.ot15x;
export const MANDATORY_OT_PER_SHIFT = BASE_RATES.mandatoryOtPerShift;
export const REST_DAY_SHIFT_PAY = BASE_RATES.restDayPerShift;
export const PUBLIC_HOLIDAY_SHIFT_PAY = BASE_RATES.publicHolidayPerShift;

/**
 * Clamp a numeric input safely between min and max.
 */
export function clampNumber(value, min, max) {
  const num = Number(value);
  if (Number.isNaN(num)) return min;
  return Math.min(max, Math.max(min, num));
}

/**
 * Round to 2 decimal places (Malaysian Sen).
 */
export function roundSen(amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Computes variable shift earnings (allowances, meals, OT, call-in) from a set of day entries.
 */
function tallyVariableEntries(entriesMap = {}, { rates, normalMealRate, normalShiftAllowanceEnabled }) {
  let dayShifts = 0;
  let nightShifts = 0;
  let normalWorkDays = 0;
  let restDayShifts = 0;
  let publicHolidayShifts = 0;
  let voluntaryOtHours = 0;

  for (const entry of Object.values(entriesMap || {})) {
    if (!entry || !entry.type || entry.type === 'off') continue;
    switch (entry.type) {
      case 'day12':
        dayShifts += 1;
        voluntaryOtHours += clampNumber(entry.otHours ?? 0, 0, 8);
        break;
      case 'night12':
        nightShifts += 1;
        voluntaryOtHours += clampNumber(entry.otHours ?? 0, 0, 8);
        break;
      case 'normal85':
        normalWorkDays += 1;
        voluntaryOtHours += clampNumber(entry.otHours ?? 0, 0, 12);
        break;
      case 'rest':
        restDayShifts += 1;
        break;
      case 'ph':
        publicHolidayShifts += 1;
        break;
      default:
        break;
    }
  }

  const dayShiftAllowance = roundSen(
    dayShifts * PAYROLL_CONSTANTS.DAY_SHIFT_ALLOWANCE +
      (normalShiftAllowanceEnabled
        ? normalWorkDays * PAYROLL_CONSTANTS.NORMAL_SHIFT_ALLOWANCE_RATE
        : 0)
  );
  const nightShiftAllowance = roundSen(
    nightShifts * PAYROLL_CONSTANTS.NIGHT_SHIFT_ALLOWANCE
  );
  const shiftAllowance = roundSen(dayShiftAllowance + nightShiftAllowance);

  const shift12Count = dayShifts + nightShifts;
  const mealSubsidy = roundSen(
    shift12Count * PAYROLL_CONSTANTS.SHIFT_12H_MEAL_SUBSIDY +
      normalWorkDays * normalMealRate
  );

  const mandatoryOtHours =
    shift12Count * PAYROLL_CONSTANTS.MANDATORY_OT_HOURS_PER_SHIFT;
  const normalOtHours = roundSen(mandatoryOtHours + voluntaryOtHours);
  const normalOtPay = roundSen(normalOtHours * rates.ot15x);

  const restDayPay = roundSen(restDayShifts * rates.restDayPerShift);
  const publicHolidayPay = roundSen(
    publicHolidayShifts * rates.publicHolidayPerShift
  );
  const callInPay = roundSen(restDayPay + publicHolidayPay);

  const regularWorkDays = shift12Count + normalWorkDays;
  const totalShiftsWorked = regularWorkDays + restDayShifts + publicHolidayShifts;
  const totalVariablePay = roundSen(
    shiftAllowance + mealSubsidy + normalOtPay + callInPay
  );
  const totalMonthlyOtHours = roundSen(
    normalOtHours +
      (restDayShifts + publicHolidayShifts) *
        PAYROLL_CONSTANTS.MANDATORY_OT_HOURS_PER_SHIFT
  );

  return {
    dayShifts,
    nightShifts,
    normalWorkDays,
    restDayShifts,
    publicHolidayShifts,
    regularWorkDays,
    totalShiftsWorked,
    mandatoryOtHours,
    voluntaryOtHours: roundSen(voluntaryOtHours),
    normalOtHours,
    totalMonthlyOtHours,
    dayShiftAllowance,
    nightShiftAllowance,
    shiftAllowance,
    mealSubsidy,
    normalOtPay,
    restDayPay,
    publicHolidayPay,
    callInPay,
    totalVariablePay,
  };
}

/**
 * Computes full itemized payslip breakdown under Malaysian Employment Act 1955
 * for Quick Simulator mode (either 12h Rotating or Normal 8am-5pm).
 */
export function calculatePayroll(config, baseSalaryOverride = PAYROLL_CONSTANTS.BASE_SALARY) {
  const scheduleMode = config.scheduleMode === 'normal85' ? 'normal85' : 'shift12';
  const isNovProrated = Boolean(config.isNovProrated);
  const rates = getStatutoryRates(baseSalaryOverride);

  // Sanitize shift & hour inputs
  const dayShifts = Math.round(clampNumber(config.dayShifts ?? 10, 0, 31));
  const nightShifts = Math.round(clampNumber(config.nightShifts ?? 10, 0, 31));
  const normalWorkDays = Math.round(clampNumber(config.normalWorkDays ?? 22, 0, 31));
  const voluntaryOtHours = clampNumber(
    config.voluntaryOtHours ?? 0,
    0,
    PAYROLL_CONSTANTS.MAX_VOLUNTARY_OT_HOURS
  );
  const normalMealRate = [0, 5, 8].includes(Number(config.normalMealRate))
    ? Number(config.normalMealRate)
    : 5;
  const normalShiftAllowanceEnabled = Boolean(config.normalShiftAllowanceEnabled);
  const restDayShifts = Math.round(clampNumber(config.restDayShifts ?? 0, 0, 10));
  const publicHolidayShifts = Math.round(
    clampNumber(config.publicHolidayShifts ?? 0, 0, 6)
  );

  // 1. Basic Salary & Fixed Transport Allowance (prorated across 30 or 31 calendar days)
  const basicMonthDays = [28, 29, 30, 31].includes(Number(config.basicMonthDays))
    ? Number(config.basicMonthDays)
    : PAYROLL_CONSTANTS.PRORATION_MONTH_DAYS;
  const basicActiveDays = isNovProrated
    ? PAYROLL_CONSTANTS.PRORATION_WORK_DAYS
    : clampNumber(
        Math.round(Number(config.basicActiveDays ?? basicMonthDays)),
        1,
        basicMonthDays
      );

  const prorationFactor = isNovProrated
    ? PAYROLL_CONSTANTS.PRORATION_WORK_DAYS / PAYROLL_CONSTANTS.PRORATION_MONTH_DAYS
    : basicActiveDays / basicMonthDays;

  const isBasicProrated = isNovProrated || basicActiveDays < basicMonthDays;
  const basicSalary = roundSen(baseSalaryOverride * prorationFactor);
  const transportAllowance = roundSen(
    PAYROLL_CONSTANTS.TRANSPORT_ALLOWANCE * prorationFactor
  );

  // 2. Schedule-Mode Specific Earnings
  let regularWorkDays = 0;
  let dayShiftAllowance = 0;
  let nightShiftAllowance = 0;
  let shiftAllowance = 0;
  let mealSubsidy = 0;
  let normalOtHours = 0;
  let normalOtPay = 0;

  if (scheduleMode === 'shift12') {
    regularWorkDays = dayShifts + nightShifts;
    dayShiftAllowance = roundSen(dayShifts * PAYROLL_CONSTANTS.DAY_SHIFT_ALLOWANCE);
    nightShiftAllowance = roundSen(
      nightShifts * PAYROLL_CONSTANTS.NIGHT_SHIFT_ALLOWANCE
    );
    shiftAllowance = roundSen(dayShiftAllowance + nightShiftAllowance);
    mealSubsidy = roundSen(
      regularWorkDays * PAYROLL_CONSTANTS.SHIFT_12H_MEAL_SUBSIDY
    );
    normalOtHours =
      regularWorkDays * PAYROLL_CONSTANTS.MANDATORY_OT_HOURS_PER_SHIFT;
    normalOtPay = roundSen(regularWorkDays * rates.mandatoryOtPerShift);
  } else {
    regularWorkDays = normalWorkDays;
    dayShiftAllowance = normalShiftAllowanceEnabled
      ? roundSen(normalWorkDays * PAYROLL_CONSTANTS.NORMAL_SHIFT_ALLOWANCE_RATE)
      : 0;
    nightShiftAllowance = 0;
    shiftAllowance = dayShiftAllowance;
    mealSubsidy = roundSen(normalWorkDays * normalMealRate);
    normalOtHours = voluntaryOtHours;
    normalOtPay = roundSen(voluntaryOtHours * rates.ot15x);
  }

  // 3. Extra Call-In Shifts
  const restDayPay = roundSen(restDayShifts * rates.restDayPerShift);
  const publicHolidayPay = roundSen(
    publicHolidayShifts * rates.publicHolidayPerShift
  );
  const callInPay = roundSen(restDayPay + publicHolidayPay);

  // 4. Gross Earnings
  const totalAllowances = roundSen(
    transportAllowance + shiftAllowance + mealSubsidy
  );
  const totalOtAndCallIn = roundSen(normalOtPay + callInPay);
  const grossEarnings = roundSen(
    basicSalary + totalAllowances + totalOtAndCallIn
  );

  // 5. Statutory Deductions
  // EPF (11% Employee): Basic + Normal OT + Rest Day + Public Holiday (excludes allowances)
  const epfEligibleWage = roundSen(
    basicSalary + normalOtPay + restDayPay + publicHolidayPay
  );
  const epfEmployee = roundSen(
    epfEligibleWage * PAYROLL_CONSTANTS.EPF_EMPLOYEE_RATE
  );
  const epfEmployer = roundSen(
    epfEligibleWage * PAYROLL_CONSTANTS.EPF_EMPLOYER_RATE
  );

  // SOCSO & EIS combined estimate (~0.7% of Gross Earnings)
  const socsoEis = roundSen(
    grossEarnings * PAYROLL_CONSTANTS.SOCSO_EIS_ESTIMATE_RATE
  );

  const totalDeductions = roundSen(epfEmployee + socsoEis);
  const netTakeHome = roundSen(Math.max(0, grossEarnings - totalDeductions));

  return {
    source: 'simulator',
    scheduleMode,
    isNovProrated,
    isBasicProrated,
    basicActiveDays: isNovProrated
      ? PAYROLL_CONSTANTS.PRORATION_WORK_DAYS
      : basicActiveDays,
    basicMonthDays: isNovProrated
      ? PAYROLL_CONSTANTS.PRORATION_MONTH_DAYS
      : basicMonthDays,
    regularWorkDays,
    totalShiftsWorked: regularWorkDays + restDayShifts + publicHolidayShifts,
    dayShifts,
    nightShifts,
    normalWorkDays,
    voluntaryOtHours,
    normalMealRate,
    normalShiftAllowanceEnabled,
    restDayShifts,
    publicHolidayShifts,
    rates,

    basicSalary,
    transportAllowance,
    dayShiftAllowance,
    nightShiftAllowance,
    shiftAllowance,
    mealSubsidy,
    normalOtHours,
    normalOtPay,
    restDayPay,
    publicHolidayPay,
    callInPay,
    totalAllowances,
    totalOtAndCallIn,
    grossEarnings,

    epfEligibleWage,
    epfEmployee,
    epfEmployer,
    socsoEis,
    totalDeductions,
    netTakeHome,
  };
}

/**
 * Computes full itemized payslip breakdown from Calendar Rosters for a specific month.
 *
 * Supports:
 * 1. 18th Monthly OT/Shift Cut-Off (Prev Month 19th – Current Month 18th) while
 *    Basic Salary & Fixed Transport cover 1st – 30th/31st of Current Month.
 * 2. Automatic carry-forward preview for days 19th – 30th/31st rolling into next month's payslip.
 * 3. Prorating Basic & Transport accurately to actual month days (28/29/30/31) if a start day is set.
 *
 * Backward-compatible: `entriesOrRosters` can be either a single month's entries map
 * (when `options.useOtCutOff` is false / omitted without rosters) OR the full `calendarRosters` map
 * when `options.isFullRostersMap` is true.
 */
export function calculateCalendarMonthPayroll(entriesOrRosters = {}, options = {}) {
  const monthKey = options.monthKey || '2026-12';
  const currMonthDays = getDaysInMonth(monthKey);
  const isNovProrated = Boolean(options.isNovProrated);
  const normalMealRate = [0, 5, 8].includes(Number(options.normalMealRate))
    ? Number(options.normalMealRate)
    : 5;
  const normalShiftAllowanceEnabled = Boolean(options.normalShiftAllowanceEnabled);
  const baseSalaryOverride =
    Number(options.baseSalaryOverride) > 0
      ? Number(options.baseSalaryOverride)
      : PAYROLL_CONSTANTS.BASE_SALARY;

  const useOtCutOff = Boolean(options.useOtCutOff);
  const otCutOffDay = clampNumber(
    Math.round(Number(options.otCutOffDay ?? PAYROLL_CONSTANTS.DEFAULT_OT_CUTOFF_DAY)),
    1,
    28
  );

  const rates = getStatutoryRates(baseSalaryOverride);

  let windowInfo;
  if (options.isFullRostersMap) {
    windowInfo = getCutOffWindowEntries(
      entriesOrRosters,
      monthKey,
      useOtCutOff,
      otCutOffDay
    );
  } else {
    // Single-month direct map (legacy / unit direct call)
    windowInfo = getCutOffWindowEntries(
      { [monthKey]: entriesOrRosters },
      monthKey,
      false,
      otCutOffDay
    );
  }

  // Basic Salary & Transport proration across actual 28/29/30/31 calendar days of `monthKey`
  let basicActiveDays = currMonthDays;
  if (isNovProrated && monthKey.endsWith('-11')) {
    basicActiveDays = PAYROLL_CONSTANTS.PRORATION_WORK_DAYS; // Nov 10 – Nov 30 = 21/30
  } else if (options.basicStartDay && Number(options.basicStartDay) > 1) {
    const startDay = clampNumber(Math.round(Number(options.basicStartDay)), 1, currMonthDays);
    basicActiveDays = currMonthDays - startDay + 1;
  }

  const prorationFactor = basicActiveDays / currMonthDays;
  const isBasicProrated = basicActiveDays < currMonthDays;

  const basicSalary = roundSen(baseSalaryOverride * prorationFactor);
  const transportAllowance = roundSen(
    PAYROLL_CONSTANTS.TRANSPORT_ALLOWANCE * prorationFactor
  );

  const tally = tallyVariableEntries(windowInfo.windowEntries, {
    rates,
    normalMealRate,
    normalShiftAllowanceEnabled,
  });

  const carryForwardTally = tallyVariableEntries(windowInfo.carryForwardEntries, {
    rates,
    normalMealRate,
    normalShiftAllowanceEnabled,
  });

  const totalAllowances = roundSen(
    transportAllowance + tally.shiftAllowance + tally.mealSubsidy
  );
  const totalOtAndCallIn = roundSen(tally.normalOtPay + tally.callInPay);
  const grossEarnings = roundSen(
    basicSalary + totalAllowances + totalOtAndCallIn
  );

  const epfEligibleWage = roundSen(
    basicSalary + tally.normalOtPay + tally.restDayPay + tally.publicHolidayPay
  );
  const epfEmployee = roundSen(
    epfEligibleWage * PAYROLL_CONSTANTS.EPF_EMPLOYEE_RATE
  );
  const epfEmployer = roundSen(
    epfEligibleWage * PAYROLL_CONSTANTS.EPF_EMPLOYER_RATE
  );
  const socsoEis = roundSen(
    grossEarnings * PAYROLL_CONSTANTS.SOCSO_EIS_ESTIMATE_RATE
  );
  const totalDeductions = roundSen(epfEmployee + socsoEis);
  const netTakeHome = roundSen(Math.max(0, grossEarnings - totalDeductions));

  return {
    source: 'calendar',
    monthKey,
    scheduleMode: 'calendar',
    isNovProrated,
    isBasicProrated,
    basicActiveDays,
    basicMonthDays: currMonthDays,

    // Cut-off metadata
    useOtCutOff: windowInfo.useOtCutOff,
    otCutOffDay: windowInfo.otCutOffDay,
    prevMonthKey: windowInfo.prevMonthKey,
    nextMonthKey: windowInfo.nextMonthKey,
    windowLabel: windowInfo.windowLabel,
    basicPeriodLabel: windowInfo.basicPeriodLabel,
    prevPartWorkDays: windowInfo.prevPartWorkDays,
    currPartWorkDays: windowInfo.currPartWorkDays,

    // Carry-forward preview (days 19..30/31 rolling to next month's payslip)
    carryForward: {
      label: windowInfo.carryForwardLabel,
      nextMonthKey: windowInfo.nextMonthKey,
      workDays: windowInfo.carryForwardWorkDays,
      otHours: carryForwardTally.totalMonthlyOtHours,
      otAndCallInPay: roundSen(
        carryForwardTally.normalOtPay + carryForwardTally.callInPay
      ),
      allowancesPay: roundSen(
        carryForwardTally.shiftAllowance + carryForwardTally.mealSubsidy
      ),
      totalVariablePay: carryForwardTally.totalVariablePay,
    },

    regularWorkDays: tally.regularWorkDays,
    totalShiftsWorked: tally.totalShiftsWorked,
    dayShifts: tally.dayShifts,
    nightShifts: tally.nightShifts,
    normalWorkDays: tally.normalWorkDays,
    voluntaryOtHours: tally.voluntaryOtHours,
    mandatoryOtHours: tally.mandatoryOtHours,
    totalMonthlyOtHours: tally.totalMonthlyOtHours,
    overStatutoryOtCap:
      tally.totalMonthlyOtHours > PAYROLL_CONSTANTS.MAX_VOLUNTARY_OT_HOURS,
    normalMealRate,
    normalShiftAllowanceEnabled,
    restDayShifts: tally.restDayShifts,
    publicHolidayShifts: tally.publicHolidayShifts,
    rates,

    basicSalary,
    transportAllowance,
    dayShiftAllowance: tally.dayShiftAllowance,
    nightShiftAllowance: tally.nightShiftAllowance,
    shiftAllowance: tally.shiftAllowance,
    mealSubsidy: tally.mealSubsidy,
    normalOtHours: tally.normalOtHours,
    normalOtPay: tally.normalOtPay,
    restDayPay: tally.restDayPay,
    publicHolidayPay: tally.publicHolidayPay,
    callInPay: tally.callInPay,
    totalAllowances,
    totalOtAndCallIn,
    grossEarnings,

    epfEligibleWage,
    epfEmployee,
    epfEmployer,
    socsoEis,
    totalDeductions,
    netTakeHome,
  };
}

/**
 * Generates a month-by-month and year-by-year financial & wealth projection
 * spanning 1 to 5 years (12 to 60 months).
 *
 * Honors the 18th Monthly OT Cut-Off rule when `useOtCutOff` is enabled:
 * each calendar-driven month aggregates Prev Month 19th..end + Curr Month 1st..18th
 * for OT/allowances, while Basic & Transport cover 1st..30th/31st of that month.
 */
export function calculateMultiYearProjection({
  startMonthKey,
  years = 1,
  basePayrollConfig,
  calendarRosters = {},
  plannedLivingExpenses = 0,
  projectionSettings = {},
}) {
  const safeYears = clampNumber(Math.round(Number(years) || 1), 1, 5);
  const totalMonths = safeYears * 12;

  const startingSavings = Math.max(
    0,
    Number(projectionSettings.startingSavings) || 0
  );
  const annualIncrementPct = clampNumber(
    projectionSettings.annualIncrementPct ?? 5,
    0,
    25
  );
  const annualBonusMonths = clampNumber(
    projectionSettings.annualBonusMonths ?? 1,
    0,
    6
  );
  const dividendRatePct = clampNumber(
    projectionSettings.dividendRatePct ?? 5.25,
    0,
    20
  );
  const livingInflationPct = clampNumber(
    projectionSettings.livingInflationPct ?? 2.5,
    0,
    15
  );
  const useCalendarOverrides = projectionSettings.useCalendarOverrides !== false;
  const useOtCutOff = basePayrollConfig?.useOtCutOff !== false;
  const otCutOffDay =
    basePayrollConfig?.otCutOffDay ?? PAYROLL_CONSTANTS.DEFAULT_OT_CUTOFF_DAY;

  const [startY, startM] = (startMonthKey || '2026-12').split('-').map(Number);
  const monthlyDividendRate = dividendRatePct / 100 / 12;

  const monthlyTimeline = [];
  const yearlySummary = [];

  let cumulativeSavingsBalance = startingSavings;
  let cumulativePrincipalSaved = startingSavings;
  let cumulativeDividends = 0;
  let cumulativeNetIncome = 0;
  let cumulativeGrossIncome = 0;
  let cumulativeLivingExpenses = 0;
  let cumulativeEpfEmployee = 0;
  let cumulativeEpfEmployer = 0;
  let calendarDrivenMonths = 0;

  for (let y = 0; y < safeYears; y++) {
    yearlySummary.push({
      yearIndex: y + 1,
      label: `Year ${y + 1}`,
      grossIncome: 0,
      netIncome: 0,
      bonusNet: 0,
      livingExpenses: 0,
      netSaved: 0,
      dividendsEarned: 0,
      epfAddedTotal: 0,
      endingBalance: 0,
      calendarMonthsCount: 0,
    });
  }

  for (let i = 0; i < totalMonths; i++) {
    const date = new Date(startY, startM - 1 + i, 1);
    const yNum = date.getFullYear();
    const mNum = date.getMonth() + 1;
    const monthKey = `${yNum}-${String(mNum).padStart(2, '0')}`;
    const shortLabel = date.toLocaleDateString('en-MY', {
      month: 'short',
      year: '2-digit',
    });

    const yearIdx = Math.floor(i / 12);
    const incrementMultiplier = Math.pow(1 + annualIncrementPct / 100, yearIdx);
    const inflationMultiplier = Math.pow(1 + livingInflationPct / 100, yearIdx);
    const projectedBaseSalary = roundSen(
      PAYROLL_CONSTANTS.BASE_SALARY * incrementMultiplier
    );

    const windowInfo = getCutOffWindowEntries(
      calendarRosters,
      monthKey,
      useOtCutOff,
      otCutOffDay
    );
    const hasCalendarEntries =
      useCalendarOverrides && Object.keys(windowInfo.windowEntries).length > 0;

    let monthPayroll;
    if (hasCalendarEntries) {
      calendarDrivenMonths += 1;
      monthPayroll = calculateCalendarMonthPayroll(calendarRosters, {
        isFullRostersMap: true,
        monthKey,
        useOtCutOff,
        otCutOffDay,
        isNovProrated:
          i === 0 && Boolean(basePayrollConfig?.isNovProrated) && mNum === 11,
        normalMealRate: basePayrollConfig?.normalMealRate,
        normalShiftAllowanceEnabled:
          basePayrollConfig?.normalShiftAllowanceEnabled,
        baseSalaryOverride: projectedBaseSalary,
      });
    } else {
      monthPayroll = calculatePayroll(
        {
          ...basePayrollConfig,
          isNovProrated: i === 0 ? basePayrollConfig?.isNovProrated : false,
          basicActiveDays: getDaysInMonth(monthKey),
          basicMonthDays: getDaysInMonth(monthKey),
        },
        projectedBaseSalary
      );
    }

    // Annual Bonus / AWS paid in December (subject to 11% EPF employee & 13% employer)
    let bonusGross = 0;
    let bonusEpfEmployee = 0;
    let bonusEpfEmployer = 0;
    let bonusNet = 0;
    if (mNum === 12 && annualBonusMonths > 0) {
      bonusGross = roundSen(projectedBaseSalary * annualBonusMonths);
      bonusEpfEmployee = roundSen(bonusGross * PAYROLL_CONSTANTS.EPF_EMPLOYEE_RATE);
      bonusEpfEmployer = roundSen(bonusGross * PAYROLL_CONSTANTS.EPF_EMPLOYER_RATE);
      bonusNet = roundSen(bonusGross - bonusEpfEmployee);
    }

    const totalGross = roundSen(monthPayroll.grossEarnings + bonusGross);
    const totalNet = roundSen(monthPayroll.netTakeHome + bonusNet);
    const monthLiving = roundSen(plannedLivingExpenses * inflationMultiplier);
    const monthSurplus = roundSen(totalNet - monthLiving);

    const dividendEarned =
      cumulativeSavingsBalance > 0
        ? roundSen(cumulativeSavingsBalance * monthlyDividendRate)
        : 0;

    cumulativeSavingsBalance = roundSen(
      cumulativeSavingsBalance + dividendEarned + monthSurplus
    );
    cumulativePrincipalSaved = roundSen(cumulativePrincipalSaved + monthSurplus);
    cumulativeDividends = roundSen(cumulativeDividends + dividendEarned);
    cumulativeNetIncome = roundSen(cumulativeNetIncome + totalNet);
    cumulativeGrossIncome = roundSen(cumulativeGrossIncome + totalGross);
    cumulativeLivingExpenses = roundSen(cumulativeLivingExpenses + monthLiving);

    const monthEpfEmp = roundSen(monthPayroll.epfEmployee + bonusEpfEmployee);
    const monthEpfEr = roundSen(monthPayroll.epfEmployer + bonusEpfEmployer);
    cumulativeEpfEmployee = roundSen(cumulativeEpfEmployee + monthEpfEmp);
    cumulativeEpfEmployer = roundSen(cumulativeEpfEmployer + monthEpfEr);

    monthlyTimeline.push({
      index: i + 1,
      monthKey,
      shortLabel,
      yearNumber: yearIdx + 1,
      source: hasCalendarEntries ? 'calendar' : 'baseline',
      otWindowLabel: windowInfo.windowLabel,
      basicPeriodLabel: windowInfo.basicPeriodLabel,
      projectedBaseSalary,
      grossIncome: totalGross,
      netIncome: totalNet,
      bonusNet,
      livingExpenses: monthLiving,
      monthlySavings: monthSurplus,
      dividendEarned,
      cumulativeBalance: cumulativeSavingsBalance,
      cumulativePrincipal: cumulativePrincipalSaved,
      cumulativeNetIncome,
      epfAdded: roundSen(monthEpfEmp + monthEpfEr),
    });

    const ys = yearlySummary[yearIdx];
    ys.grossIncome = roundSen(ys.grossIncome + totalGross);
    ys.netIncome = roundSen(ys.netIncome + totalNet);
    ys.bonusNet = roundSen(ys.bonusNet + bonusNet);
    ys.livingExpenses = roundSen(ys.livingExpenses + monthLiving);
    ys.netSaved = roundSen(ys.netSaved + monthSurplus);
    ys.dividendsEarned = roundSen(ys.dividendsEarned + dividendEarned);
    ys.epfAddedTotal = roundSen(ys.epfAddedTotal + monthEpfEmp + monthEpfEr);
    ys.endingBalance = cumulativeSavingsBalance;
    if (hasCalendarEntries) ys.calendarMonthsCount += 1;
  }

  return {
    years: safeYears,
    totalMonths,
    calendarDrivenMonths,
    useOtCutOff,
    otCutOffDay,
    startingSavings,
    endingBalance: cumulativeSavingsBalance,
    totalPrincipalAdded: roundSen(cumulativePrincipalSaved - startingSavings),
    totalDividendsEarned: cumulativeDividends,
    totalGrossIncome: cumulativeGrossIncome,
    totalNetIncome: cumulativeNetIncome,
    totalLivingExpenses: cumulativeLivingExpenses,
    totalEpfEmployee: cumulativeEpfEmployee,
    totalEpfEmployer: cumulativeEpfEmployer,
    totalEpfCombined: roundSen(cumulativeEpfEmployee + cumulativeEpfEmployer),
    averageMonthlyNet: roundSen(cumulativeNetIncome / totalMonths),
    averageMonthlySavings: roundSen(
      (cumulativePrincipalSaved - startingSavings) / totalMonths
    ),
    monthlyTimeline,
    yearlySummary,
  };
}

/**
 * Evaluates Targeted Savings Goal feasibility based on live take-home pay
 * and planned living expenses.
 */
export function calculateSavingsPlan({
  netTakeHome,
  plannedLivingExpenses,
  targetAmount,
  targetMonths,
}) {
  const safeTarget = Math.max(0, Number(targetAmount) || 0);
  const safeMonths = Math.max(1, Math.round(Number(targetMonths) || 1));

  const requiredMonthlySavings = roundSen(safeTarget / safeMonths);
  const availableSurplus = roundSen(netTakeHome - plannedLivingExpenses);
  const monthlyGap = roundSen(availableSurplus - requiredMonthlySavings);
  const isOnTrack = availableSurplus >= requiredMonthlySavings && safeTarget > 0;

  let estimatedMonthsExact = null;
  let estimatedMonthsCeil = null;
  if (safeTarget === 0) {
    estimatedMonthsExact = 0;
    estimatedMonthsCeil = 0;
  } else if (availableSurplus > 0) {
    estimatedMonthsExact = Number((safeTarget / availableSurplus).toFixed(1));
    estimatedMonthsCeil = Math.ceil(safeTarget / availableSurplus);
  }

  return {
    targetAmount: safeTarget,
    targetMonths: safeMonths,
    requiredMonthlySavings,
    availableSurplus,
    monthlyGap,
    isOnTrack,
    estimatedMonthsExact,
    estimatedMonthsCeil,
  };
}
