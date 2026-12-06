import { useMemo, useState } from 'react';
import {
  Briefcase,
  TrendingUp,
  TrendingDown,
  PlusCircle,
  Trash2,
  Sparkles,
  FileSpreadsheet,
  Pencil,
  Check,
  X,
  ArrowUpCircle,
  AlertTriangle,
  Landmark,
  Layers,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  INVESTMENT_QUICK_TEMPLATES,
  INVESTMENT_TYPES,
  INVESTMENT_TYPE_MAP,
  RISK_LEVELS,
  RISK_LEVEL_MAP,
  calculatePortfolioProjection,
  calculatePortfolioSummary,
  evaluateHolding,
} from '../utils/investments.js';
import { formatPercent, formatRM } from '../utils/formatters.js';

function PortfolioTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="bg-slate-900 text-white px-3 py-2 rounded-xl shadow-xl border border-slate-700 text-xs space-y-1">
      {label && <p className="font-bold text-slate-200">{label}</p>}
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span
              className="w-2 h-2 rounded-full inline-block"
              style={{ backgroundColor: entry.color || entry.payload?.color }}
            />
            {entry.name}
          </span>
          <span className="font-mono font-bold tabular-nums text-white">
            {formatRM(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function InvestmentsTab({
  investments,
  savingsBudgetTarget,
  onAddInvestment,
  onUpdateInvestment,
  onDeleteInvestment,
  onExportInvestmentsCSV,
}) {
  // Add form state
  const [name, setName] = useState('');
  const [type, setType] = useState('asb');
  const [riskLevel, setRiskLevel] = useState('low');
  const [platform, setPlatform] = useState('myASNB');
  const [investedAmount, setInvestedAmount] = useState('');
  const [currentValue, setCurrentValue] = useState('');
  const [monthlyContribution, setMonthlyContribution] = useState('300');
  const [expectedReturnPct, setExpectedReturnPct] = useState('5.25');
  const [certificateAmount, setCertificateAmount] = useState('50000');
  const [financingRatePct, setFinancingRatePct] = useState('4.35');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Filters & inline edit state
  const [riskFilter, setRiskFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [editingValue, setEditingValue] = useState('');
  const [projectionYears, setProjectionYears] = useState(5);

  const summary = useMemo(
    () => calculatePortfolioSummary(investments),
    [investments]
  );

  const projection = useMemo(
    () => calculatePortfolioProjection(investments, projectionYears),
    [investments, projectionYears]
  );

  const filteredHoldings = useMemo(
    () =>
      investments.filter((item) => {
        if (riskFilter !== 'all' && item.riskLevel !== riskFilter) return false;
        if (typeFilter !== 'all' && item.type !== typeFilter) return false;
        return true;
      }),
    [investments, riskFilter, typeFilter]
  );

  const handleTypeChange = (nextType) => {
    setType(nextType);
    const meta = INVESTMENT_TYPE_MAP[nextType];
    if (meta) {
      setRiskLevel(meta.defaultRisk);
      setExpectedReturnPct(String(meta.defaultReturnPct));
      setPlatform(meta.defaultPlatform);
      if (nextType === 'asbf') {
        setFinancingRatePct(String(meta.defaultFinancingRatePct ?? 4.35));
        if (!certificateAmount || Number(certificateAmount) <= 0) {
          setCertificateAmount('50000');
        }
      }
    }
  };

  const applyTemplate = (tpl) => {
    setName(tpl.preset.name);
    setType(tpl.preset.type);
    setRiskLevel(tpl.preset.riskLevel);
    setPlatform(tpl.preset.platform);
    setExpectedReturnPct(String(tpl.preset.expectedReturnPct));
    setMonthlyContribution(String(tpl.preset.monthlyContribution));
    setCertificateAmount(String(tpl.preset.certificateAmount || 0));
    setFinancingRatePct(String(tpl.preset.financingRatePct || 0));
    setFormError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const invNum = Math.max(0, Number(investedAmount) || 0);
    const currNum =
      currentValue === '' ? invNum : Math.max(0, Number(currentValue) || 0);
    const monthlyNum = Math.max(0, Number(monthlyContribution) || 0);
    const retNum = Number(expectedReturnPct);

    if (!name.trim()) {
      setFormError('Please enter an investment name (e.g. ASB Utama, Public Gold GAP).');
      return;
    }
    if (invNum <= 0 && currNum <= 0 && monthlyNum <= 0) {
      setFormError('Enter an invested amount, current value, or monthly contribution.');
      return;
    }

    onAddInvestment({
      name: name.trim(),
      type,
      riskLevel,
      platform: platform.trim() || INVESTMENT_TYPE_MAP[type]?.defaultPlatform || 'Other',
      investedAmount: invNum,
      currentValue: currNum,
      monthlyContribution: monthlyNum,
      expectedReturnPct: Number.isFinite(retNum) ? retNum : 5,
      certificateAmount:
        type === 'asbf' ? Math.max(0, Number(certificateAmount) || 0) : 0,
      financingRatePct:
        type === 'asbf' ? Math.max(0, Number(financingRatePct) || 0) : 0,
      notes: notes.trim(),
    });

    setName('');
    setInvestedAmount('');
    setCurrentValue('');
    setNotes('');
    setFormError('');
  };

  const startInlineEdit = (holding) => {
    setEditingId(holding.id);
    setEditingValue(String(holding.currentValue ?? 0));
  };

  const commitInlineEdit = (holding) => {
    const nextVal = Math.max(0, Number(editingValue) || 0);
    onUpdateInvestment(holding.id, {
      ...holding,
      currentValue: Math.round(nextVal * 100) / 100,
    });
    setEditingId(null);
  };

  const handleQuickMonthlyDeposit = (holding) => {
    const deposit = Math.max(0, Number(holding.monthlyContribution) || 0);
    if (deposit <= 0) return;
    onUpdateInvestment(holding.id, {
      ...holding,
      investedAmount: Math.round(((Number(holding.investedAmount) || 0) + deposit) * 100) / 100,
      currentValue: Math.round(((Number(holding.currentValue) || 0) + deposit) * 100) / 100,
    });
  };

  const highRiskEntry = summary.byRisk.find((r) => r.id === 'high');
  const budgetCoverageDiff =
    (Number(savingsBudgetTarget) || 0) - summary.totalMonthlyCommitment;

  return (
    <div className="space-y-6">
      {/* 4 Executive Portfolio KPI Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Total Portfolio Value */}
        <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-md border border-slate-800 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                Total Portfolio Value
              </p>
              <p className="mt-2 text-2xl font-extrabold font-mono tracking-tight tabular-nums text-white">
                {formatRM(summary.totalCurrentValue)}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-400">
              <Briefcase className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>{summary.count} active holdings</span>
            {summary.totalAsbfCertificateExposure > 0 ? (
              <span className="text-teal-300 font-semibold tabular-nums">
                +{formatRM(summary.totalAsbfCertificateExposure, 0)} ASB-F Cert
              </span>
            ) : (
              <span className="text-emerald-400 font-semibold tabular-nums">
                ~{formatPercent(summary.weightedAvgYieldPct)} avg yield
              </span>
            )}
          </div>
        </div>

        {/* Card 2: Total Capital Invested */}
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Total Capital Invested
              </p>
              <p className="mt-2 text-2xl font-extrabold font-mono tracking-tight tabular-nums text-slate-900">
                {formatRM(summary.totalInvested)}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Cost basis contributed</span>
            <span className="font-semibold text-slate-700 tabular-nums">
              {formatRM(summary.totalMonthlyCommitment)}/mo DCA
            </span>
          </div>
        </div>

        {/* Card 3: Total Profit / Loss */}
        <div
          className={`rounded-2xl p-5 shadow-xs border flex flex-col justify-between ${
            summary.totalProfitLoss >= 0
              ? 'bg-emerald-50/70 border-emerald-200/90'
              : 'bg-rose-50/80 border-rose-200/90'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p
                className={`text-xs font-semibold uppercase tracking-wider ${
                  summary.totalProfitLoss >= 0
                    ? 'text-emerald-800'
                    : 'text-rose-800'
                }`}
              >
                Total Profit / Loss
              </p>
              <p
                className={`mt-2 text-2xl font-extrabold font-mono tracking-tight tabular-nums ${
                  summary.totalProfitLoss >= 0
                    ? 'text-emerald-700'
                    : 'text-rose-700'
                }`}
              >
                {summary.totalProfitLoss >= 0 ? '+' : ''}
                {formatRM(summary.totalProfitLoss)}
              </p>
            </div>
            <div
              className={`p-2.5 rounded-xl ${
                summary.totalProfitLoss >= 0
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-rose-100 text-rose-700'
              }`}
            >
              {summary.totalProfitLoss >= 0 ? (
                <TrendingUp className="w-5 h-5" />
              ) : (
                <TrendingDown className="w-5 h-5" />
              )}
            </div>
          </div>
          <div
            className={`mt-4 pt-3 border-t flex items-center justify-between text-xs ${
              summary.totalProfitLoss >= 0
                ? 'border-emerald-200/70 text-emerald-800'
                : 'border-rose-200/70 text-rose-800'
            }`}
          >
            <span>Overall ROI</span>
            <span className="font-bold font-mono tabular-nums">
              {summary.totalRoiPct >= 0 ? '+' : ''}
              {formatPercent(summary.totalRoiPct)}
            </span>
          </div>
        </div>

        {/* Card 4: Projected Annual Passive Income & Budget Sync */}
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Est. Annual Dividend / Gain
              </p>
              <p className="mt-2 text-2xl font-extrabold font-mono tracking-tight tabular-nums text-sky-700">
                +{formatRM(summary.totalExpectedAnnualReturn)}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
              <Landmark className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">vs Savings Budget</span>
            <span
              className={`font-bold tabular-nums ${
                budgetCoverageDiff >= 0 ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {budgetCoverageDiff >= 0
                ? `${formatRM(budgetCoverageDiff)} unallocated`
                : `Over by ${formatRM(Math.abs(budgetCoverageDiff))}`}
            </span>
          </div>
        </div>
      </section>

      {/* Quick-Add Investment Holding Form */}
      <section className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <PlusCircle className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-bold">Add Investment Holding</h2>
              <p className="text-xs text-slate-400">
                Track ASB, ASB-F Financing, Gold, Tabung Haji, Bursa/US Stocks,
                Crypto, or Active Trades
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {/* Quick Malaysian Templates */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Quick Templates:
            </span>
            {INVESTMENT_QUICK_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className="px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-50 hover:bg-slate-900 hover:text-white text-slate-700 border border-slate-200 transition cursor-pointer"
              >
                + {tpl.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Investment Name
              </label>
              <input
                type="text"
                placeholder="e.g. ASB Utama, Maybank ASB-F, VOO"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 text-sm outline-none"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Asset Type
              </label>
              <select
                value={type}
                onChange={(e) => handleTypeChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 text-sm font-medium outline-none cursor-pointer"
              >
                {INVESTMENT_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Risk Level
              </label>
              <select
                value={riskLevel}
                onChange={(e) => setRiskLevel(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 text-sm font-medium outline-none cursor-pointer"
              >
                {RISK_LEVELS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Platform / Broker
              </label>
              <input
                type="text"
                placeholder="myASNB, Moomoo, Luno"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                maxLength={60}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 text-sm outline-none"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Est. Return (% p.a.)
              </label>
              <input
                type="number"
                step="0.25"
                min="-50"
                max="200"
                value={expectedReturnPct}
                onChange={(e) => setExpectedReturnPct(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 text-sm font-bold font-mono tabular-nums outline-none"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {type === 'asbf'
                  ? 'Total Installments Paid (RM)'
                  : 'Invested Capital (RM)'}
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={investedAmount}
                onChange={(e) => setInvestedAmount(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 text-sm font-bold font-mono tabular-nums outline-none"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {type === 'asbf'
                  ? 'Accumulated Dividends / Equity (RM)'
                  : 'Current Market Value (RM)'}
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Same as invested if blank"
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 text-sm font-bold font-mono tabular-nums outline-none"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {type === 'asbf'
                  ? 'Monthly Bank Installment (RM)'
                  : 'Monthly DCA / Top-Up (RM)'}
              </label>
              <input
                type="number"
                min="0"
                step="10"
                placeholder="0.00"
                value={monthlyContribution}
                onChange={(e) => setMonthlyContribution(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 text-sm font-bold font-mono tabular-nums outline-none"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Notes (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 5g gold, 30yr tenure, swing acct"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={160}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 text-sm outline-none"
              />
            </div>
          </div>

          {/* Dedicated ASB-F Financing Details Panel */}
          {type === 'asbf' && (
            <div className="p-4 rounded-xl bg-teal-50/80 border border-teal-200 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs font-bold text-teal-900 mb-1">
                  ASB-F Certificate Amount (RM)
                </label>
                <input
                  type="number"
                  min="0"
                  step="5000"
                  value={certificateAmount}
                  onChange={(e) => setCertificateAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-teal-300 bg-white text-sm font-bold font-mono tabular-nums outline-none focus:border-teal-700"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-teal-900 mb-1">
                  Bank Financing Rate (% p.a.)
                </label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  step="0.05"
                  value={financingRatePct}
                  onChange={(e) => setFinancingRatePct(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-teal-300 bg-white text-sm font-bold font-mono tabular-nums outline-none focus:border-teal-700"
                />
              </div>

              <div className="text-xs text-teal-900 bg-white/80 rounded-xl p-2.5 border border-teal-200/80">
                <p className="font-semibold">Est. Yearly ASB-F Dividend:</p>
                <p className="font-mono font-extrabold text-sm text-teal-700 tabular-nums mt-0.5">
                  {formatRM(
                    (Number(certificateAmount) || 0) *
                      ((Number(expectedReturnPct) || 0) / 100)
                  )}{' '}
                  <span className="text-[11px] font-normal text-slate-500">
                    vs {formatRM((Number(monthlyContribution) || 0) * 12)}/yr
                    installment
                  </span>
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            {formError ? (
              <p className="text-xs font-semibold text-rose-600">{formError}</p>
            ) : (
              <p className="text-xs text-slate-400">
                {INVESTMENT_TYPE_MAP[type]?.description}
              </p>
            )}
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold shadow-sm transition cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-emerald-400" />
              Add to Portfolio
            </button>
          </div>
        </form>
      </section>

      {/* Holdings Portfolio Table */}
      <section className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900 mr-1">
              Your Investment Holdings
            </h3>
            {['all', 'low', 'medium', 'high'].map((rk) => (
              <button
                key={rk}
                type="button"
                onClick={() => setRiskFilter(rk)}
                className={`px-2.5 py-1 rounded-full text-xs font-bold border transition cursor-pointer ${
                  riskFilter === rk
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-400'
                }`}
              >
                {rk === 'all' ? 'All Risks' : RISK_LEVEL_MAP[rk].label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter holdings by type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 outline-none cursor-pointer"
            >
              <option value="all">All Asset Types</option>
              {INVESTMENT_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => onExportInvestmentsCSV(investments)}
              disabled={investments.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              Export CSV
            </button>
          </div>
        </div>

        {filteredHoldings.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No investments match this filter. Use the form above to add ASB,
            ASB-F, Gold, Stocks, or Trading accounts.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 sm:px-5">Asset &amp; Platform</th>
                  <th className="py-3 px-3">Type / Risk</th>
                  <th className="py-3 px-3 text-right">Invested</th>
                  <th className="py-3 px-3 text-right">Current Value</th>
                  <th className="py-3 px-3 text-right">Profit / Loss</th>
                  <th className="py-3 px-3 text-right">Monthly / Yield</th>
                  <th className="py-3 px-4 sm:px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHoldings.map((item) => {
                  const typeMeta =
                    INVESTMENT_TYPE_MAP[item.type] || INVESTMENT_TYPE_MAP.custom;
                  const riskMeta =
                    RISK_LEVEL_MAP[item.riskLevel] || RISK_LEVEL_MAP.medium;
                  const metrics = evaluateHolding(item);
                  const isEditing = editingId === item.id;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 px-4 sm:px-5 min-w-[200px]">
                        <p className="font-bold text-slate-900">{item.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {item.platform}
                          {item.notes ? ` • ${item.notes}` : ''}
                        </p>
                        {metrics.isAsbf && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded bg-teal-50 border border-teal-200 text-teal-800 text-[10px] font-bold tabular-nums">
                            Cert: {formatRM(metrics.certAmount, 0)} @{' '}
                            {metrics.financingRatePct}% • Est. Div{' '}
                            {formatRM(metrics.expectedAnnualDividend, 0)}/yr
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${typeMeta.badgeClass}`}
                          >
                            {typeMeta.shortLabel}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${riskMeta.badgeClass}`}
                          >
                            {riskMeta.label}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono font-medium tabular-nums text-slate-700 whitespace-nowrap">
                        {formatRM(metrics.invested)}
                      </td>

                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={editingValue}
                              onChange={(e) => setEditingValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitInlineEdit(item);
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              autoFocus
                              className="w-24 px-2 py-1 rounded-lg border border-slate-900 bg-white text-right text-xs font-mono font-bold tabular-nums outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => commitInlineEdit(item)}
                              aria-label="Save updated value"
                              className="p-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              aria-label="Cancel edit"
                              className="p-1 rounded-lg bg-slate-200 text-slate-700 hover:bg-slate-300 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startInlineEdit(item)}
                            title="Click to update latest market value"
                            className="inline-flex items-center gap-1 font-mono font-extrabold tabular-nums text-slate-900 hover:text-emerald-700 cursor-pointer group"
                          >
                            <span>{formatRM(metrics.current)}</span>
                            <Pencil className="w-3 h-3 text-slate-400 group-hover:text-emerald-600" />
                          </button>
                        )}
                      </td>

                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <p
                          className={`font-mono font-bold tabular-nums ${
                            metrics.profitLoss >= 0
                              ? 'text-emerald-700'
                              : 'text-rose-600'
                          }`}
                        >
                          {metrics.profitLoss >= 0 ? '+' : ''}
                          {formatRM(metrics.profitLoss)}
                        </p>
                        <p
                          className={`text-[11px] font-semibold tabular-nums ${
                            metrics.roiPct >= 0
                              ? 'text-emerald-600'
                              : 'text-rose-500'
                          }`}
                        >
                          {metrics.roiPct >= 0 ? '+' : ''}
                          {formatPercent(metrics.roiPct)}
                        </p>
                      </td>

                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <p className="font-mono font-semibold tabular-nums text-slate-800">
                          {formatRM(metrics.monthly)}/mo
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          Est. {metrics.returnPct}% ({formatRM(metrics.expectedAnnualDividend, 0)}/yr)
                        </p>
                      </td>

                      <td className="py-3.5 px-4 sm:px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {metrics.monthly > 0 && (
                            <button
                              type="button"
                              onClick={() => handleQuickMonthlyDeposit(item)}
                              title={`Log 1 monthly deposit (+${formatRM(metrics.monthly)})`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold transition cursor-pointer"
                            >
                              <ArrowUpCircle className="w-3.5 h-3.5" />
                              +{formatRM(metrics.monthly, 0)}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteInvestment(item.id)}
                            aria-label={`Delete ${item.name}`}
                            title="Delete holding"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Bottom Visual Analytics: Allocation & Risk + Multi-Asset Growth Forecast */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Asset Allocation Donut + Risk Exposure */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200/90 space-y-5">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Asset Allocation &amp; Risk Mix
            </h3>
            <p className="text-xs text-slate-500">
              Diversification across low-risk capital, hedges, and high-risk growth
            </p>
          </div>

          {summary.byType.length > 0 ? (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={summary.byType}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {summary.byType.map((entry) => (
                      <Cell key={entry.id} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip content={<PortfolioTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-44 flex items-center justify-center text-xs text-slate-400">
              Add holdings with current values to visualize allocation
            </div>
          )}

          {/* Risk Breakdown Bars */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            {summary.byRisk.map((r) => (
              <div key={r.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">{r.label}</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {formatRM(r.value)}{' '}
                    <span className="text-slate-400 font-normal">
                      ({formatPercent(r.pct, 0)})
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${r.barClass}`}
                    style={{ width: `${Math.min(100, r.pct)}%` }}
                  />
                </div>
              </div>
            ))}

            {highRiskEntry && highRiskEntry.pct > 40 && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>
                  High-risk exposure is{' '}
                  <strong>{formatPercent(highRiskEntry.pct, 0)}</strong>. Keep an
                  emergency buffer in ASB / Tabung Haji before sizing up active
                  trades.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Multi-Asset Compounding Projection (1Y / 3Y / 5Y / 10Y) */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200/90 flex flex-col justify-between space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Multi-Asset Portfolio Compounding Projection
              </h3>
              <p className="text-xs text-slate-500">
                Each holding compounds at its own expected % return + monthly DCA
              </p>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
              {[1, 3, 5, 10].map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setProjectionYears(yr)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    projectionYears === yr
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {yr}Y
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <p className="text-[10px] font-bold uppercase text-emerald-800">
                {projectionYears}-Yr Projected Value
              </p>
              <p className="mt-1 text-base sm:text-lg font-extrabold font-mono text-emerald-700 tabular-nums">
                {formatRM(projection.endingValue)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-[10px] font-bold uppercase text-slate-500">
                Total Contributed
              </p>
              <p className="mt-1 text-base sm:text-lg font-extrabold font-mono text-slate-900 tabular-nums">
                {formatRM(projection.endingContributed)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200">
              <p className="text-[10px] font-bold uppercase text-sky-900">
                Compounded Gain
              </p>
              <p className="mt-1 text-base sm:text-lg font-extrabold font-mono text-sky-700 tabular-nums">
                +{formatRM(projection.endingGain)}
              </p>
            </div>
          </div>

          <div className="h-64 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={projection.yearlyPoints}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="invValGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.03} />
                  </linearGradient>
                  <linearGradient id="invContribGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0f172a" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#0f172a" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#e2e8f0"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) =>
                    v >= 1000 ? `RM${(v / 1000).toFixed(0)}k` : `RM${v}`
                  }
                />
                <Tooltip content={<PortfolioTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Area
                  type="monotone"
                  dataKey="projectedValue"
                  name="Projected Portfolio Value"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#invValGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="totalContributed"
                  name="Total Capital Contributed"
                  stroke="#0f172a"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  fill="url(#invContribGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
}
