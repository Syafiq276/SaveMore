import { useMemo, useState } from 'react';
import {
  PlusCircle,
  Trash2,
  Filter,
  Search,
  FileSpreadsheet,
  ReceiptText,
  ArrowDownLeft,
} from 'lucide-react';
import BankStatementImporter from './BankStatementImporter';
import {
  BUDGET_CATEGORIES,
  CATEGORY_MAP,
  LIVING_CATEGORIES,
  PAYMENT_METHODS,
  SAVINGS_CATEGORIES,
} from '../data/defaults';
import {
  formatRM,
  formatMonthLabel,
  formatShortDate,
  getCurrentMonthKey,
  getTodayISO,
} from '../utils/formatters';

export default function ExpenseLogTab({
  expenses,
  incomeLogs = [],
  onAddExpense,
  onDeleteExpense,
  onImportParsedStatement,
  onDeleteIncomeLog,
  onExportFilteredCSV,
}) {
  const currentMonth = getCurrentMonthKey();

  // Quick-Add Form state
  const [date, setDate] = useState(getTodayISO());
  const [category, setCategory] = useState('food_dining');
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [amount, setAmount] = useState('');
  const [formError, setFormError] = useState('');

  // Filters
  const [monthFilter, setMonthFilter] = useState(currentMonth);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Dynamic month dropdown list (covers both expenses and bank-in income logs)
  const availableMonths = useMemo(() => {
    const months = new Set([currentMonth]);
    for (const exp of expenses) {
      if (exp.date && exp.date.length >= 7) {
        months.add(exp.date.slice(0, 7));
      }
    }
    for (const inc of incomeLogs) {
      if (inc.date && inc.date.length >= 7) {
        months.add(inc.date.slice(0, 7));
      }
    }
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [expenses, incomeLogs, currentMonth]);

  // Filtered and sorted transactions
  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...expenses]
      .filter((item) => {
        if (monthFilter !== 'all' && !item.date?.startsWith(monthFilter)) {
          return false;
        }
        if (categoryFilter === 'living_only') {
          if (CATEGORY_MAP[item.category]?.group !== 'living') return false;
        } else if (categoryFilter !== 'all' && item.category !== categoryFilter) {
          return false;
        }
        if (q) {
          const catName = (CATEGORY_MAP[item.category]?.name || '').toLowerCase();
          const matchDesc = (item.description || '').toLowerCase().includes(q);
          const matchMethod = (item.paymentMethod || '').toLowerCase().includes(q);
          if (!matchDesc && !matchMethod && !catName.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const cmp = (b.date || '').localeCompare(a.date || '');
        if (cmp !== 0) return cmp;
        return String(b.id).localeCompare(String(a.id));
      });
  }, [expenses, monthFilter, categoryFilter, searchQuery]);

  const filteredTotals = useMemo(() => {
    let total = 0;
    let living = 0;
    let savings = 0;
    for (const item of filteredExpenses) {
      const val = Number(item.amount) || 0;
      total += val;
      if (CATEGORY_MAP[item.category]?.group === 'savings') {
        savings += val;
      } else {
        living += val;
      }
    }
    return { total, living, savings };
  }, [filteredExpenses]);

  const filteredIncomes = useMemo(
    () =>
      [...incomeLogs]
        .filter((item) => {
          if (monthFilter !== 'all' && !item.date?.startsWith(monthFilter)) {
            return false;
          }
          return true;
        })
        .sort((a, b) => (b.date || '').localeCompare(a.date || '')),
    [incomeLogs, monthFilter]
  );

  const filteredIncomeTotal = useMemo(
    () => filteredIncomes.reduce((s, item) => s + (Number(item.amount) || 0), 0),
    [filteredIncomes]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!date) {
      setFormError('Please select a transaction date.');
      return;
    }
    if (!description.trim()) {
      setFormError('Please enter a short description or vendor name.');
      return;
    }
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setFormError('Please enter a valid amount greater than RM 0.00.');
      return;
    }

    onAddExpense({
      date,
      category,
      description: description.trim(),
      paymentMethod,
      amount: Math.round(numericAmount * 100) / 100,
    });

    // Switch filter to the newly added entry's month if currently filtered elsewhere
    if (monthFilter !== 'all' && !date.startsWith(monthFilter)) {
      setMonthFilter(date.slice(0, 7));
    }

    setDescription('');
    setAmount('');
    setFormError('');
  };

  const handleImportAndFocus = (payload) => {
    onImportParsedStatement(payload);
    const allImported = [
      ...(payload?.expenses || []),
      ...(payload?.incomes || []),
    ];
    const importedMonths = Array.from(
      new Set(
        allImported
          .map((item) => item.date?.slice(0, 7))
          .filter((m) => m && m.length === 7)
      )
    );
    if (importedMonths.length === 1) {
      setMonthFilter(importedMonths[0]);
    } else if (importedMonths.length > 1) {
      setMonthFilter('all');
    }
    setCategoryFilter('all');
    setSearchQuery('');
  };

  return (
    <div className="space-y-6">
      {/* Smart Bank Statement Upload & Auto-Parser */}
      <BankStatementImporter
        existingExpenses={expenses}
        onImportParsed={handleImportAndFocus}
      />

      {/* Quick-Add Expense Form */}
      <section className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <PlusCircle className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-bold">Quick-Add Daily Expense</h2>
              <p className="text-xs text-slate-400">
                Log shift meals, Touch &apos;n Go reloads, rent, bills, or ASB transfers
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
            {/* Date */}
            <div className="lg:col-span-2">
              <label
                htmlFor="exp-date"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Date
              </label>
              <input
                id="exp-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 text-sm font-medium outline-none"
              />
            </div>

            {/* Category */}
            <div className="lg:col-span-3">
              <label
                htmlFor="exp-category"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Category
              </label>
              <select
                id="exp-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 text-sm font-medium outline-none cursor-pointer"
              >
                <optgroup label="Living Expenses">
                  {LIVING_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Savings & Wealth">
                  {SAVINGS_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* Description / Vendor */}
            <div className="lg:col-span-3">
              <label
                htmlFor="exp-desc"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Description / Vendor
              </label>
              <input
                id="exp-desc"
                type="text"
                placeholder="e.g. Petronas RON95, Mamak Lunch, ASB"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={120}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 text-sm outline-none"
              />
            </div>

            {/* Payment Method */}
            <div className="lg:col-span-2">
              <label
                htmlFor="exp-method"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Payment Method
              </label>
              <select
                id="exp-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 text-sm font-medium outline-none cursor-pointer"
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>

            {/* Amount (RM) */}
            <div className="lg:col-span-2">
              <label
                htmlFor="exp-amount"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Amount (RM)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  RM
                </span>
                <input
                  id="exp-amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 text-sm font-bold tabular-nums outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            {formError ? (
              <p className="text-xs font-semibold text-rose-600">{formError}</p>
            ) : (
              <p className="text-xs text-slate-400">
                Auto-saved instantly to local browser storage.
              </p>
            )}
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold shadow-sm transition cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-emerald-400" />
              Log Transaction
            </button>
          </div>
        </form>
      </section>

      {/* Filter Toolbar + Transaction Table */}
      <section className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden">
        {/* Filters Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-200/80 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-bold text-slate-900">
                Transaction Ledger
              </h3>
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 tabular-nums">
                {filteredExpenses.length}{' '}
                {filteredExpenses.length === 1 ? 'row' : 'rows'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Month Filter */}
              <select
                aria-label="Filter by month"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 outline-none focus:border-slate-900 cursor-pointer"
              >
                <option value="all">All Months</option>
                {availableMonths.map((m) => (
                  <option key={m} value={m}>
                    {formatMonthLabel(m)}
                  </option>
                ))}
              </select>

              {/* Category Filter */}
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 outline-none focus:border-slate-900 cursor-pointer"
              >
                <option value="all">All Categories</option>
                <option value="living_only">Living Expenses Only</option>
                {BUDGET_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              {/* Search */}
              <div className="relative flex-1 sm:flex-initial">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search vendor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full sm:w-44 pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-slate-900 text-xs outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  onExportFilteredCSV(
                    filteredExpenses,
                    monthFilter === 'all' ? 'all' : monthFilter
                  )
                }
                disabled={filteredExpenses.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 transition cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                Export CSV
              </button>
            </div>
          </div>

          {/* Filtered Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="px-3.5 py-2.5 rounded-xl bg-slate-900 text-white flex items-center justify-between">
              <span className="text-xs text-slate-300 font-medium">
                Filtered Total
              </span>
              <span className="text-sm font-extrabold font-mono tabular-nums">
                {formatRM(filteredTotals.total)}
              </span>
            </div>
            <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
              <span className="text-xs text-slate-600 font-medium">
                Living Spending
              </span>
              <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
                {formatRM(filteredTotals.living)}
              </span>
            </div>
            <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between">
              <span className="text-xs text-emerald-800 font-medium">
                Savings Transfers
              </span>
              <span className="text-sm font-bold font-mono tabular-nums text-emerald-700">
                {formatRM(filteredTotals.savings)}
              </span>
            </div>
          </div>
        </div>

        {/* Table */}
        {filteredExpenses.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <ReceiptText className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">
              No transactions match your current filter
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Add a new expense above or switch the month/category filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 sm:px-5">Date</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Description / Vendor</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4 text-right">Amount (RM)</th>
                  <th className="py-3 px-4 sm:px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredExpenses.map((item) => {
                  const cat = CATEGORY_MAP[item.category];
                  const isSavings = cat?.group === 'savings';
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 transition group"
                    >
                      <td className="py-3.5 px-4 sm:px-5 whitespace-nowrap text-xs font-medium text-slate-600 tabular-nums">
                        {formatShortDate(item.date)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            isSavings
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: cat?.color || '#64748b' }}
                          />
                          {cat?.name || item.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-900 min-w-[180px]">
                        {item.description}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex px-2.5 py-1 rounded-lg bg-slate-100/80 text-slate-600 text-xs font-medium">
                          {item.paymentMethod}
                        </span>
                      </td>
                      <td
                        className={`py-3.5 px-4 whitespace-nowrap text-right font-mono font-bold tabular-nums ${
                          isSavings ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {formatRM(item.amount)}
                      </td>
                      <td className="py-3.5 px-4 sm:px-5 whitespace-nowrap text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteExpense(item.id)}
                          aria-label={`Delete ${item.description}`}
                          title="Delete transaction"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Logged Bank-In Income Credits (from Bank Statements) */}
      {incomeLogs.length > 0 && (
        <section className="bg-white rounded-2xl shadow-xs border border-emerald-200 overflow-hidden">
          <div className="px-5 py-3.5 bg-emerald-900 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ArrowDownLeft className="w-4 h-4 text-emerald-300" />
              <h3 className="text-sm font-bold">
                Logged Bank-In Incomes ({filteredIncomes.length})
              </h3>
            </div>
            <span className="font-mono text-sm font-extrabold text-emerald-300 tabular-nums">
              +{formatRM(filteredIncomeTotal)}
            </span>
          </div>

          {filteredIncomes.length === 0 ? (
            <p className="p-5 text-xs text-slate-500 text-center">
              No logged bank-in income records for {formatMonthLabel(monthFilter)}.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-emerald-50/70 border-b border-emerald-100 text-[11px] font-bold uppercase tracking-wider text-emerald-900/70">
                    <th className="py-2.5 px-4 sm:px-5">Date</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Description</th>
                    <th className="py-2.5 px-4 text-right">Amount (RM)</th>
                    <th className="py-2.5 px-4 sm:px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-100/70">
                  {filteredIncomes.map((inc) => (
                    <tr key={inc.id} className="hover:bg-emerald-50/40">
                      <td className="py-3 px-4 sm:px-5 whitespace-nowrap text-xs font-medium text-slate-600 tabular-nums">
                        {formatShortDate(inc.date)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                          {inc.category === 'salary_income'
                            ? 'Salary / Payroll'
                            : 'Dividend / Other'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {inc.description}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                        +{formatRM(inc.amount)}
                      </td>
                      <td className="py-3 px-4 sm:px-5 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteIncomeLog(inc.id)}
                          aria-label={`Delete ${inc.description}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
