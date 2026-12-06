/**
 * Malaysian Employment Act 1955 — QC Technician Payroll & Overtime Engine
 *
 * Contractual Baseline:
 * - Monthly Base Salary: RM 1,900.00
 * - Fixed Transport Allowance: RM 110.00 / month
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
  SOCSO_EIS_ESTIMATE_RATE: 0.007, // ~0.7% estimated combined SOCSO + EIS
};

/**
 * Exact statutory Ordinary Rate of Pay (ORP) per day.
 * RM 1,900 / 26 = RM 73.076923... (displays as RM 73.08/day)
 */
export const STATUTORY_ORP =
  PAYROLL_CONSTANTS.BASE_SALARY / PAYROLL_CONSTANTS.STATUTORY_DAYS_PER_MONTH;

/**
 * Exact statutory Hourly Rate of Pay (HRP) per hour.
 * ORP / 8 = RM 9.134615... (displays as RM 9.135/hr)
 */
export const STATUTORY_HRP =
  STATUTORY_ORP / PAYROLL_CONSTANTS.NORMAL_HOURS_PER_DAY;

/**
 * Normal overtime rate at 1.5x HRP (~RM 13.70/hr).
 */
export const OT_RATE_1_5X = STATUTORY_HRP * 1.5;

/**
 * Mandatory overtime pay per 12-hour rotating shift (3 hrs @ 1.5x HRP = ~RM 41.11/shift).
 */
export const MANDATORY_OT_PER_SHIFT =
  PAYROLL_CONSTANTS.MANDATORY_OT_HOURS_PER_SHIFT * OT_RATE_1_5X;

/**
 * Rest Day 12-hour call-in shift pay:
 * 2 days' ORP (for normal 8 hrs on rest day) + 3 hrs OT @ 2.0x HRP = ~RM 200.96/shift.
 */
export const REST_DAY_SHIFT_PAY =
  2 * STATUTORY_ORP +
  PAYROLL_CONSTANTS.MANDATORY_OT_HOURS_PER_SHIFT * STATUTORY_HRP * 2.0;

/**
 * Public Holiday 12-hour call-in shift pay:
 * 2 days' ORP (extra statutory pay on PH) + 3 hrs OT @ 3.0x HRP = ~RM 228.37/shift.
 */
export const PUBLIC_HOLIDAY_SHIFT_PAY =
  2 * STATUTORY_ORP +
  PAYROLL_CONSTANTS.MANDATORY_OT_HOURS_PER_SHIFT * STATUTORY_HRP * 3.0;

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
 * Computes full itemized payslip breakdown under Malaysian Employment Act 1955.
 *
 * @param {Object} config - Shift and schedule configuration
 * @param {'shift12' | 'normal85'} config.scheduleMode
 * @param {boolean} config.isNovProrated - Nov 10 – Nov 30 proration (21/30 days)
 * @param {number} config.dayShifts - Day shifts in 12h mode (0–31)
 * @param {number} config.nightShifts - Night shifts in 12h mode (0–31)
 * @param {number} config.normalWorkDays - Work days in normal 8–5 mode (0–31)
 * @param {number} config.voluntaryOtHours - Voluntary OT hours in 8–5 mode (0–104)
 * @param {number} config.normalMealRate - Daily meal subsidy in 8–5 mode (0, 5, or 8)
 * @param {boolean} config.normalShiftAllowanceEnabled - Optional RM 10/day allowance in 8–5 mode
 * @param {number} config.restDayShifts - Extra 12h Rest Day call-in shifts (0–10)
 * @param {number} config.publicHolidayShifts - Extra 12h Public Holiday call-in shifts (0–6)
 * @returns {Object} Detailed payroll & payslip summary
 */
export function calculatePayroll(config) {
  const scheduleMode = config.scheduleMode === 'normal85' ? 'normal85' : 'shift12';
  const isNovProrated = Boolean(config.isNovProrated);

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

  // 1. Basic Salary & Fixed Transport Allowance (with optional Nov 10–30 proration)
  const prorationFactor = isNovProrated
    ? PAYROLL_CONSTANTS.PRORATION_WORK_DAYS / PAYROLL_CONSTANTS.PRORATION_MONTH_DAYS
    : 1;

  const basicSalary = roundSen(PAYROLL_CONSTANTS.BASE_SALARY * prorationFactor);
  const transportAllowance = roundSen(
    PAYROLL_CONSTANTS.TRANSPORT_ALLOWANCE * prorationFactor
  );

  // 2. Schedule-Mode Specific Earnings (Normal OT, Shift Allowances, Meal Subsidy)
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
    normalOtPay = roundSen(regularWorkDays * MANDATORY_OT_PER_SHIFT);
  } else {
    regularWorkDays = normalWorkDays;
    dayShiftAllowance = normalShiftAllowanceEnabled
      ? roundSen(normalWorkDays * PAYROLL_CONSTANTS.NORMAL_SHIFT_ALLOWANCE_RATE)
      : 0;
    nightShiftAllowance = 0;
    shiftAllowance = dayShiftAllowance;
    mealSubsidy = roundSen(normalWorkDays * normalMealRate);
    normalOtHours = voluntaryOtHours;
    normalOtPay = roundSen(voluntaryOtHours * OT_RATE_1_5X);
  }

  // 3. Extra Call-In Shifts (Available in both schedule modes)
  const restDayPay = roundSen(restDayShifts * REST_DAY_SHIFT_PAY);
  const publicHolidayPay = roundSen(
    publicHolidayShifts * PUBLIC_HOLIDAY_SHIFT_PAY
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
  // EPF (11% Employee): Applies to Basic + Normal OT + Rest Day Pay + Public Holiday Pay
  // Excludes Transport, Shift, and Meal allowances per contractual payroll rule.
  const epfEligibleWage = roundSen(
    basicSalary + normalOtPay + restDayPay + publicHolidayPay
  );
  const epfEmployee = roundSen(
    epfEligibleWage * PAYROLL_CONSTANTS.EPF_EMPLOYEE_RATE
  );

  // SOCSO & EIS combined estimate (~0.7% of Gross Earnings)
  const socsoEis = roundSen(
    grossEarnings * PAYROLL_CONSTANTS.SOCSO_EIS_ESTIMATE_RATE
  );

  const totalDeductions = roundSen(epfEmployee + socsoEis);
  const netTakeHome = roundSen(Math.max(0, grossEarnings - totalDeductions));

  return {
    scheduleMode,
    isNovProrated,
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

    // Statutory reference rates
    rates: {
      orp: STATUTORY_ORP,
      hrp: STATUTORY_HRP,
      ot15x: OT_RATE_1_5X,
      mandatoryOtPerShift: MANDATORY_OT_PER_SHIFT,
      restDayPerShift: REST_DAY_SHIFT_PAY,
      publicHolidayPerShift: PUBLIC_HOLIDAY_SHIFT_PAY,
    },

    // Itemized Earnings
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

    // Statutory Deductions & Net Bank-In
    epfEligibleWage,
    epfEmployee,
    socsoEis,
    totalDeductions,
    netTakeHome,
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

  // Estimated months to reach target at full max save capacity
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
