import { useMemo, useState } from 'react';
import {
  Wallet,
  CreditCard,
  TrendingUp,
  Receipt,
  Target,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ArrowUpRight,
  Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  BUDGET_CATEGORIES,
  LIVING_CATEGORIES,
  SAVINGS_GOAL_PRESETS,
} from '../data/defaults';
import { calculateSavingsPlan } from '../utils/payroll';
import {
  formatRM,
  formatPercent,
  formatMonthLabel,
  getCurrentMonthKey,
} from '../utils/formatters';

function CurrencyTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="bg-slate-900 text-white px-3 py-2 rounded-xl shadow-xl border border-slate-700 text-xs">
      {label && <p className="font-semibold text-slate-200 mb-1">{label}</p>}
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span
              className="w-2 h-2 rounded-full inline-block"
              style={{ backgroundColor: entry.color || entry.payload?.fill }}
            />
            {entry.name}
          </span>
          <span className="font-mono font-semibold tabular-nums text-white">
            {formatRM(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function DashboardTab({
  payroll,
  budgets,
  expenses,
  incomeLogs = [],
  dashboardMonth,
  onDashboardMonthChange,
  savingsGoal,
  onSavingsGoalChange,
  onSyncMaxSaveToBudget,
  onNavigateTab,
}) {
  const currentMonthKey = getCurrentMonthKey();
  const [localMonth, setLocalMonth] = useState(currentMonthKey);
  const selectedMonth = dashboardMonth || localMonth;
  const setSelectedMonth = onDashboardMonthChange || setLocalMonth;

  // Available months for budget-vs-actual comparison (expenses + bank-in incomes)
  const availableMonths = useMemo(() => {
    const set = new Set([currentMonthKey]);
    for (const exp of expenses) {
      if (exp.date && exp.date.length >= 7) {
        set.add(exp.date.slice(0, 7));
      }
    }
    for (const inc of incomeLogs) {
      if (inc.date && inc.date.length >= 7) {
        set.add(inc.date.slice(0, 7));
      }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [expenses, incomeLogs, currentMonthKey]);

  // Logged Bank-In Income for selected month & all-time
  const loggedIncomeSelectedMonth = useMemo(
    () =>
      incomeLogs
        .filter((inc) => selectedMonth === 'all' || inc.date?.startsWith(selectedMonth))
        .reduce((sum, inc) => sum + (Number(inc.amount) || 0), 0),
    [incomeLogs, selectedMonth]
  );

  // Planned Monthly Living Expenses (strictly excludes Savings & Investment)
  const plannedLivingExpenses = useMemo(
    () =>
      LIVING_CATEGORIES.reduce(
        (sum, cat) => sum + (Number(budgets[cat.id]) || 0),
        0
      ),
    [budgets]
  );

  // Max Monthly Save Capacity = Net Take-Home - Living Expenses
  const maxMonthlySaveCapacity = payroll.netTakeHome - plannedLivingExpenses;
  const savingsRatePct =
    payroll.netTakeHome > 0
      ? (Math.max(0, maxMonthlySaveCapacity) / payroll.netTakeHome) * 100
      : 0;

  // Total Logged Expenses to Date (All-Time) & Active Month Totals
  const totalLoggedAllTime = useMemo(
    () => expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
    [expenses]
  );

  const monthActualByCategory = useMemo(() => {
    const map = {};
    for (const cat of BUDGET_CATEGORIES) {
      map[cat.id] = 0;
    }
    for (const exp of expenses) {
      if (selectedMonth === 'all' || exp.date?.startsWith(selectedMonth)) {
        map[exp.category] = (map[exp.category] || 0) + (Number(exp.amount) || 0);
      }
    }
    return map;
  }, [expenses, selectedMonth]);

  const totalLoggedSelectedMonth = useMemo(
    () => Object.values(monthActualByCategory).reduce((a, b) => a + b, 0),
    [monthActualByCategory]
  );

  // Savings planner live calculation
  const savingsPlan = useMemo(
    () =>
      calculateSavingsPlan({
        netTakeHome: payroll.netTakeHome,
        plannedLivingExpenses,
        targetAmount: savingsGoal.targetAmount,
        targetMonths: savingsGoal.targetMonths,
      }),
    [
      payroll.netTakeHome,
      plannedLivingExpenses,
      savingsGoal.targetAmount,
      savingsGoal.targetMonths,
    ]
  );

  // Income breakdown chart data
  const incomeBreakdownData = useMemo(() => {
    const items = [
      { name: 'Basic Salary', value: payroll.basicSalary, color: '#0f172a' },
      { name: 'Normal / Mandatory OT', value: payroll.normalOtPay, color: '#0284c7' },
      { name: 'Rest & PH Call-In', value: payroll.callInPay, color: '#f59e0b' },
      { name: 'Allowances & Meals', value: payroll.totalAllowances, color: '#10b981' },
    ];
    return items.filter((item) => item.value > 0);
  }, [payroll]);

  // Budget vs Actual bar chart data
  const budgetBarData = useMemo(
    () =>
      BUDGET_CATEGORIES.map((cat) => ({
        name: cat.name.split(' ')[0],
        fullName: cat.name,
        Target: Number(budgets[cat.id]) || 0,
        Actual: Number((monthActualByCategory[cat.id] || 0).toFixed(2)),
        group: cat.group,
      })),
    [budgets, monthActualByCategory]
  );

  const isSyncedWithBudget =
    Math.abs(
      (Number(budgets.savings_investment) || 0) -
        Math.max(0, Math.round(maxMonthlySaveCapacity * 100) / 100)
    ) < 0.01;

  return (
    <div className="space-y-6">
      {/* Executive Top Row: 4 KPI Summary Cards */}
      <section aria-label="Key Performance Indicators" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Simulated Net Take-Home */}
        <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-md border border-slate-800 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                Simulated Net Take-Home
              </p>
              <p className="mt-2 text-2xl font-extrabold tracking-tight tabular-nums text-white">
                {formatRM(payroll.netTakeHome)}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-400">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">
                Gross: <strong className="text-slate-200 tabular-nums">{formatRM(payroll.grossEarnings)}</strong>
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab('calculator')}
                className="text-emerald-400 hover:text-emerald-300 font-semibold inline-flex items-center gap-0.5 cursor-pointer"
              >
                Adjust <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {loggedIncomeSelectedMonth > 0 && (
              <div className="flex items-center justify-between text-[11px] bg-emerald-500/15 border border-emerald-500/30 rounded-lg px-2 py-1 text-emerald-300">
                <span>Bank-In ({formatMonthLabel(selectedMonth)})</span>
                <strong className="font-mono tabular-nums">
                  {formatRM(loggedIncomeSelectedMonth)}
                </strong>
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Planned Monthly Living Expenses */}
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Planned Living Expenses
              </p>
              <p className="mt-2 text-2xl font-extrabold tracking-tight tabular-nums text-slate-900">
                {formatRM(plannedLivingExpenses)}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Excludes savings target</span>
            <span className="font-semibold text-slate-700 tabular-nums">
              {payroll.netTakeHome > 0
                ? formatPercent((plannedLivingExpenses / payroll.netTakeHome) * 100)
                : '0.0%'}{' '}
              of net
            </span>
          </div>
        </div>

        {/* Card 3: Max Monthly Save Capacity */}
        <div
          className={`rounded-2xl p-5 shadow-xs border flex flex-col justify-between ${
            maxMonthlySaveCapacity >= 0
              ? 'bg-emerald-50/70 border-emerald-200/90'
              : 'bg-rose-50/80 border-rose-200/90'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p
                className={`text-xs font-semibold uppercase tracking-wider ${
                  maxMonthlySaveCapacity >= 0 ? 'text-emerald-800' : 'text-rose-800'
                }`}
              >
                Max Monthly Save Capacity
              </p>
              <p
                className={`mt-2 text-2xl font-extrabold tracking-tight tabular-nums ${
                  maxMonthlySaveCapacity >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {formatRM(maxMonthlySaveCapacity)}
              </p>
            </div>
            <div
              className={`p-2.5 rounded-xl ${
                maxMonthlySaveCapacity >= 0
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-rose-100 text-rose-700'
              }`}
            >
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div
            className={`mt-4 pt-3 border-t flex items-center justify-between text-xs ${
              maxMonthlySaveCapacity >= 0
                ? 'border-emerald-200/70 text-emerald-800'
                : 'border-rose-200/70 text-rose-800'
            }`}
          >
            <span>Net Take-Home − Living</span>
            <span className="font-bold tabular-nums">
              {formatPercent(savingsRatePct)} rate
            </span>
          </div>
        </div>

        {/* Card 4: Total Logged Expenses to Date */}
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Total Logged Expenses
              </p>
              <p className="mt-2 text-2xl font-extrabold tracking-tight tabular-nums text-slate-900">
                {formatRM(totalLoggedAllTime)}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              {expenses.length} {expenses.length === 1 ? 'entry' : 'entries'} to date
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('expenses')}
              className="text-slate-700 hover:text-slate-900 font-semibold inline-flex items-center gap-0.5 cursor-pointer"
            >
              Add log <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Targeted Savings Planner Section */}
      <section className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Targeted Savings Planner</h2>
              <p className="text-xs text-slate-400">
                Test emergency fund, motorbike, or ASB targets against your simulated shift pay
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onSyncMaxSaveToBudget(
                Math.max(0, Math.round(maxMonthlySaveCapacity * 100) / 100)
              )
            }
            className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
              isSyncedWithBudget
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-sm'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {isSyncedWithBudget
              ? 'Budget Synced with Max Capacity'
              : 'Sync Max Save Capacity to Budget'}
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Quick Goal Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 mr-1">
              Quick Goals:
            </span>
            {SAVINGS_GOAL_PRESETS.map((preset) => {
              const active =
                Number(savingsGoal.targetAmount) === preset.amount &&
                Number(savingsGoal.targetMonths) === preset.months;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    onSavingsGoalChange({
                      targetAmount: preset.amount,
                      targetMonths: preset.months,
                    })
                  }
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400 hover:bg-white'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Inputs + Live Results Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Inputs */}
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="target-savings-amount"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Target Savings Amount (RM)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    RM
                  </span>
                  <input
                    id="target-savings-amount"
                    type="number"
                    min="0"
                    step="100"
                    value={savingsGoal.targetAmount}
                    onChange={(e) =>
                      onSavingsGoalChange({
                        ...savingsGoal,
                        targetAmount: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 text-sm font-bold tabular-nums outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="target-savings-months"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Target Timeframe (Months)
                </label>
                <div className="relative">
                  <input
                    id="target-savings-months"
                    type="number"
                    min="1"
                    max="120"
                    step="1"
                    value={savingsGoal.targetMonths}
                    onChange={(e) =>
                      onSavingsGoalChange({
                        ...savingsGoal,
                        targetMonths: Math.max(
                          1,
                          Math.min(120, Math.round(Number(e.target.value) || 1))
                        ),
                      })
                    }
                    className="w-full pl-3.5 pr-16 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 text-sm font-bold tabular-nums outline-none transition"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">
                    months
                  </span>
                </div>
              </div>
            </div>

            {/* Live Calculation Output Boxes */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Required / Month
                </p>
                <p className="mt-1 text-lg font-extrabold text-slate-900 tabular-nums">
                  {formatRM(savingsPlan.requiredMonthlySavings)}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  for {savingsPlan.targetMonths}{' '}
                  {savingsPlan.targetMonths === 1 ? 'month' : 'months'}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Available Surplus
                </p>
                <p
                  className={`mt-1 text-lg font-extrabold tabular-nums ${
                    savingsPlan.availableSurplus >= 0
                      ? 'text-emerald-700'
                      : 'text-rose-600'
                  }`}
                >
                  {formatRM(savingsPlan.availableSurplus)}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  after living expenses
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Est. Time to Goal
                </p>
                <p className="mt-1 text-lg font-extrabold text-slate-900 tabular-nums">
                  {savingsPlan.estimatedMonthsExact === null
                    ? 'N/A'
                    : `${savingsPlan.estimatedMonthsExact} mo`}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {savingsPlan.estimatedMonthsCeil === null
                    ? 'Increase surplus first'
                    : `~${savingsPlan.estimatedMonthsCeil} full pay cycles`}
                </p>
              </div>
            </div>
          </div>

          {/* Status Banner: On Track vs Monthly Shortfall */}
          {savingsPlan.targetAmount > 0 && (
            <div
              className={`rounded-xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                savingsPlan.isOnTrack
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <div className="flex items-start gap-3">
                {savingsPlan.isOnTrack ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-sm font-bold">
                    {savingsPlan.isOnTrack
                      ? `On Track — Monthly Buffer of +${formatRM(savingsPlan.monthlyGap)}/mo`
                      : `Monthly Shortfall of ${formatRM(Math.abs(savingsPlan.monthlyGap))}/mo`}
                  </p>
                  <p className="text-xs opacity-85 mt-0.5">
                    {savingsPlan.isOnTrack
                      ? `At full capacity (${formatRM(savingsPlan.availableSurplus)}/mo), you can hit ${formatRM(savingsPlan.targetAmount)} in ${savingsPlan.estimatedMonthsExact} months instead of ${savingsPlan.targetMonths} months.`
                      : `Reduce living expenses by ${formatRM(Math.abs(savingsPlan.monthlyGap))}/mo, extend timeframe to ${savingsPlan.estimatedMonthsCeil ? `${savingsPlan.estimatedMonthsCeil} months` : 'a longer period'}, or simulate extra OT / Rest Day shifts.`}
                  </p>
                </div>
              </div>
              <span
                className={`self-start sm:self-center shrink-0 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${
                  savingsPlan.isOnTrack
                    ? 'bg-emerald-600 text-white'
                    : 'bg-rose-600 text-white'
                }`}
              >
                {savingsPlan.isOnTrack ? 'On Track' : 'Shortfall'}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Visual Analytics Row: Income Breakdown + Budget vs Actual Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Income Breakdown Donut */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200/90 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Gross Income Breakdown
              </h3>
              <p className="text-xs text-slate-500">
                {payroll.source === 'calendar'
                  ? `Calendar (${payroll.dayShifts}M / ${payroll.nightShifts}N / ${payroll.normalWorkDays}×8–5)`
                  : payroll.scheduleMode === 'shift12'
                    ? `12h Rotating (${payroll.dayShifts}D / ${payroll.nightShifts}N)`
                    : `Normal 8–5 (${payroll.normalWorkDays}d + ${payroll.voluntaryOtHours}h OT)`}
                {payroll.isNovProrated ? ' • Nov Prorated' : ''}
              </p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 tabular-nums">
              {formatRM(payroll.grossEarnings)}
            </span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={incomeBreakdownData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={86}
                  paddingAngle={3}
                >
                  {incomeBreakdownData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip content={<CurrencyTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
            {incomeBreakdownData.map((item) => {
              const pct =
                payroll.grossEarnings > 0
                  ? (item.value / payroll.grossEarnings) * 100
                  : 0;
              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="flex items-center gap-2 text-slate-600 font-medium">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.name}
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatRM(item.value)}{' '}
                    <span className="text-slate-400 font-normal">
                      ({formatPercent(pct, 0)})
                    </span>
                  </span>
                </div>
              );
            })}
            <div className="flex items-center justify-between text-xs pt-2 border-t border-dashed border-slate-200 text-rose-600 font-medium">
              <span>Statutory Deductions (EPF + SOCSO/EIS)</span>
              <span className="tabular-nums font-bold">
                −{formatRM(payroll.totalDeductions)}
              </span>
            </div>
          </div>
        </div>

        {/* Budget vs Actual Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200/90 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Budget vs. Actual Spending
              </h3>
              <p className="text-xs text-slate-500">
                Monthly target compared against logged transactions
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <select
                aria-label="Filter dashboard month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 outline-none focus:border-slate-900 cursor-pointer"
              >
                <option value="all">All Months</option>
                {availableMonths.map((m) => (
                  <option key={m} value={m}>
                    {formatMonthLabel(m)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="h-64 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={budgetBarData}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                barGap={4}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `RM${v}`}
                />
                <Tooltip content={<CurrencyTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar
                  dataKey="Target"
                  fill="#cbd5e1"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={24}
                />
                <Bar
                  dataKey="Actual"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={24}
                >
                  {budgetBarData.map((entry) => {
                    const isSavings = entry.group === 'savings';
                    const isOver = !isSavings && entry.Actual > entry.Target;
                    const fill = isSavings
                      ? '#10b981'
                      : isOver
                        ? '#e11d48'
                        : '#0f172a';
                    return <Cell key={entry.fullName} fill={fill} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Total logged in <strong>{formatMonthLabel(selectedMonth)}</strong>:
            </span>
            <span className="font-bold text-slate-900 tabular-nums">
              {formatRM(totalLoggedSelectedMonth)}
            </span>
          </div>
        </div>
      </section>

      {/* Budget vs. Actual Progress Bars per Category */}
      <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200/90">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Category Budget vs. Actual Progress
            </h3>
            <p className="text-xs text-slate-500">
              Showing logged activity for{' '}
              <strong className="text-slate-700">
                {formatMonthLabel(selectedMonth)}
              </strong>{' '}
              • Over-budget living categories highlight in rose; savings progress highlights in emerald.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('budget')}
            className="text-xs font-semibold text-slate-700 hover:text-slate-950 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 transition self-start sm:self-auto cursor-pointer"
          >
            Edit Budget Blueprint
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {BUDGET_CATEGORIES.map((cat) => {
            const target = Number(budgets[cat.id]) || 0;
            const actual = monthActualByCategory[cat.id] || 0;
            const isSavings = cat.group === 'savings';
            const isOverBudget = !isSavings && target > 0 && actual > target;
            const isOverWithZeroTarget = !isSavings && target === 0 && actual > 0;
            const flaggedOver = isOverBudget || isOverWithZeroTarget;
            const rawPct = target > 0 ? (actual / target) * 100 : actual > 0 ? 100 : 0;
            const clampedPct = Math.min(100, Math.max(0, rawPct));
            const diff = target - actual;

            return (
              <div
                key={cat.id}
                className={`p-4 rounded-xl border transition ${
                  isSavings
                    ? 'bg-emerald-50/50 border-emerald-200/80 md:col-span-2'
                    : flaggedOver
                      ? 'bg-rose-50/50 border-rose-200/90'
                      : 'bg-slate-50/60 border-slate-200/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-sm font-bold text-slate-900 truncate">
                      {cat.name}
                    </span>
                    {isSavings ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                        Savings
                      </span>
                    ) : flaggedOver ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-rose-100 text-rose-700">
                        Over Budget
                      </span>
                    ) : null}
                  </div>
                  <div className="text-right tabular-nums text-xs shrink-0">
                    <span
                      className={`font-bold ${
                        isSavings
                          ? 'text-emerald-700'
                          : flaggedOver
                            ? 'text-rose-700'
                            : 'text-slate-900'
                      }`}
                    >
                      {formatRM(actual)}
                    </span>
                    <span className="text-slate-400"> / {formatRM(target)}</span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-2.5 w-full bg-slate-200/80 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isSavings
                        ? 'bg-emerald-500'
                        : flaggedOver
                          ? 'bg-rose-500'
                          : rawPct >= 85
                            ? 'bg-amber-500'
                            : 'bg-slate-800'
                    }`}
                    style={{ width: `${clampedPct}%` }}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span
                    className={`font-semibold tabular-nums ${
                      isSavings
                        ? 'text-emerald-700'
                        : flaggedOver
                          ? 'text-rose-600'
                          : 'text-slate-500'
                    }`}
                  >
                    {formatPercent(rawPct, 0)} {isSavings ? 'saved' : 'used'}
                  </span>
                  <span
                    className={`font-medium tabular-nums ${
                      isSavings
                        ? actual >= target && target > 0
                          ? 'text-emerald-700 font-semibold'
                          : 'text-emerald-800/80'
                        : flaggedOver
                          ? 'text-rose-600 font-semibold'
                          : 'text-slate-500'
                    }`}
                  >
                    {isSavings
                      ? actual >= target && target > 0
                        ? `Goal met (+${formatRM(actual - target)})`
                        : `${formatRM(Math.max(0, diff))} to monthly goal`
                      : flaggedOver
                        ? `Exceeded by ${formatRM(Math.abs(diff))}`
                        : `${formatRM(diff)} remaining`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
