import { useMemo } from 'react';
import {
  Layers,
  PiggyBank,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { LIVING_CATEGORIES, SAVINGS_CATEGORIES } from '../data/defaults';
import { formatRM, formatPercent } from '../utils/formatters';

export default function BudgetTab({
  payroll,
  budgets,
  onUpdateBudget,
  onSyncMaxSaveToBudget,
}) {
  const livingMonthlyTotal = useMemo(
    () =>
      LIVING_CATEGORIES.reduce(
        (sum, cat) => sum + (Number(budgets[cat.id]) || 0),
        0
      ),
    [budgets]
  );

  const savingsMonthlyTotal = useMemo(
    () =>
      SAVINGS_CATEGORIES.reduce(
        (sum, cat) => sum + (Number(budgets[cat.id]) || 0),
        0
      ),
    [budgets]
  );

  const maxSaveCapacity = Math.max(0, payroll.netTakeHome - livingMonthlyTotal);
  const totalAllocated = livingMonthlyTotal + savingsMonthlyTotal;
  const unallocatedBalance = payroll.netTakeHome - totalAllocated;

  const handleInputChange = (categoryId, rawValue) => {
    const num = Math.max(0, Number(rawValue) || 0);
    onUpdateBudget(categoryId, num);
  };

  return (
    <div className="space-y-6">
      {/* Top Blueprint Overview Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 text-white rounded-2xl p-4 border border-slate-800">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Simulated Net Take-Home
          </p>
          <p className="mt-1.5 text-xl font-extrabold font-mono tabular-nums">
            {formatRM(payroll.netTakeHome)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Annualized: {formatRM(payroll.netTakeHome * 12)}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Living Expenses Blueprint
          </p>
          <p className="mt-1.5 text-xl font-extrabold font-mono tabular-nums text-slate-900">
            {formatRM(livingMonthlyTotal)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Annualized: {formatRM(livingMonthlyTotal * 12)}
          </p>
        </div>

        <div className="bg-emerald-50/70 rounded-2xl p-4 border border-emerald-200/90">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
            Planned Savings Target
          </p>
          <p className="mt-1.5 text-xl font-extrabold font-mono tabular-nums text-emerald-700">
            {formatRM(savingsMonthlyTotal)}
          </p>
          <p className="text-[11px] text-emerald-800/80 mt-1">
            Annualized: {formatRM(savingsMonthlyTotal * 12)}
          </p>
        </div>

        <div
          className={`rounded-2xl p-4 border ${
            unallocatedBalance >= -0.01
              ? 'bg-white border-slate-200/90'
              : 'bg-rose-50 border-rose-200'
          }`}
        >
          <p
            className={`text-[11px] font-semibold uppercase tracking-wider ${
              unallocatedBalance >= -0.01 ? 'text-slate-500' : 'text-rose-700'
            }`}
          >
            {unallocatedBalance >= -0.01 ? 'Unallocated Buffer' : 'Over-Allocated'}
          </p>
          <p
            className={`mt-1.5 text-xl font-extrabold font-mono tabular-nums ${
              unallocatedBalance >= -0.01 ? 'text-slate-900' : 'text-rose-700'
            }`}
          >
            {formatRM(unallocatedBalance)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            {unallocatedBalance >= -0.01 ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Balanced within net pay
              </>
            ) : (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                Exceeds net take-home
              </>
            )}
          </p>
        </div>
      </section>

      {/* Section 1: Living Categories Blueprint */}
      <section className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="text-base font-bold">
                Living Expenses Blueprint (6 Core Categories)
              </h2>
              <p className="text-xs text-slate-400">
                Strictly separated from savings so living costs and save capacity never double-count
              </p>
            </div>
          </div>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-200 tabular-nums self-start sm:self-auto">
            {payroll.netTakeHome > 0
              ? formatPercent((livingMonthlyTotal / payroll.netTakeHome) * 100)
              : '0.0%'}{' '}
            of Net Pay
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-5">Living Category</th>
                <th className="py-3 px-4 w-52">Monthly Target (RM)</th>
                <th className="py-3 px-4 text-right">Share of Net</th>
                <th className="py-3 px-5 text-right">
                  Annualized (12-Month) Projection
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {LIVING_CATEGORIES.map((cat) => {
                const monthly = Number(budgets[cat.id]) || 0;
                const annualized = monthly * 12;
                const sharePct =
                  payroll.netTakeHome > 0
                    ? (monthly / payroll.netTakeHome) * 100
                    : 0;
                return (
                  <tr key={cat.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-4 px-5">
                      <div className="flex items-start gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full mt-1 shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {cat.name}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {cat.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="relative max-w-[180px]">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                          RM
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="10"
                          aria-label={`${cat.name} monthly target`}
                          value={monthly}
                          onChange={(e) =>
                            handleInputChange(cat.id, e.target.value)
                          }
                          className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 text-sm font-bold font-mono tabular-nums outline-none"
                        />
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right text-xs font-semibold text-slate-600 tabular-nums whitespace-nowrap">
                      {formatPercent(sharePct)}
                    </td>
                    <td className="py-4 px-5 text-right text-sm font-bold font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {formatRM(annualized)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100/80 border-t-2 border-slate-200 font-bold">
                <td className="py-3.5 px-5 text-sm text-slate-900">
                  Total Monthly Living Expenses
                </td>
                <td className="py-3.5 px-4 text-sm font-mono tabular-nums text-slate-900">
                  {formatRM(livingMonthlyTotal)} / mo
                </td>
                <td className="py-3.5 px-4 text-right text-xs font-bold text-slate-700 tabular-nums">
                  {payroll.netTakeHome > 0
                    ? formatPercent(
                        (livingMonthlyTotal / payroll.netTakeHome) * 100
                      )
                    : '0.0%'}
                </td>
                <td className="py-3.5 px-5 text-right text-sm font-extrabold font-mono tabular-nums text-slate-900">
                  {formatRM(livingMonthlyTotal * 12)} / yr
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Section 2: Savings & Investment Allocation */}
      <section className="bg-white rounded-2xl shadow-xs border-2 border-emerald-200 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 bg-emerald-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <PiggyBank className="w-5 h-5 text-emerald-300" />
            <div>
              <h2 className="text-base font-bold">
                Savings &amp; Investment Allocation
              </h2>
              <p className="text-xs text-emerald-200/80">
                Max Monthly Save Capacity based on your current shift schedule:{' '}
                <strong className="text-white tabular-nums">
                  {formatRM(maxSaveCapacity)}/mo
                </strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onSyncMaxSaveToBudget(Math.round(maxSaveCapacity * 100) / 100)
            }
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold shadow-sm transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Set to Max Capacity ({formatRM(maxSaveCapacity)})
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-emerald-50/70 border-b border-emerald-100 text-[11px] font-bold uppercase tracking-wider text-emerald-900/70">
                <th className="py-3 px-5">Wealth Category</th>
                <th className="py-3 px-4 w-52">Monthly Target (RM)</th>
                <th className="py-3 px-4 text-right">Share of Net</th>
                <th className="py-3 px-5 text-right">
                  Annualized (12-Month) Projection
                </th>
              </tr>
            </thead>
            <tbody>
              {SAVINGS_CATEGORIES.map((cat) => {
                const monthly = Number(budgets[cat.id]) || 0;
                const annualized = monthly * 12;
                const sharePct =
                  payroll.netTakeHome > 0
                    ? (monthly / payroll.netTakeHome) * 100
                    : 0;
                return (
                  <tr key={cat.id} className="bg-emerald-50/20">
                    <td className="py-4 px-5">
                      <div className="flex items-start gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full mt-1 shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {cat.name}
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {cat.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="relative max-w-[180px]">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-600">
                          RM
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="25"
                          aria-label={`${cat.name} monthly target`}
                          value={monthly}
                          onChange={(e) =>
                            handleInputChange(cat.id, e.target.value)
                          }
                          className="w-full pl-9 pr-3 py-2 rounded-xl border border-emerald-300 bg-white focus:border-emerald-700 focus:ring-2 focus:ring-emerald-600/15 text-sm font-bold font-mono tabular-nums text-emerald-900 outline-none"
                        />
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right text-xs font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                      {formatPercent(sharePct)}
                    </td>
                    <td className="py-4 px-5 text-right text-base font-extrabold font-mono tabular-nums text-emerald-700 whitespace-nowrap">
                      {formatRM(annualized)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
