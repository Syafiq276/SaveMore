import { useRef } from 'react';
import {
  LayoutDashboard,
  Calculator,
  CalendarRange,
  Briefcase,
  ReceiptText,
  PieChart,
  Download,
  Upload,
  FileSpreadsheet,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import { formatRM } from '../utils/formatters';

const NAV_TABS = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Dashboard', icon: LayoutDashboard },
  { id: 'calculator', label: 'Shift & Payslip', shortLabel: 'Payslip', icon: Calculator },
  { id: 'calendar', label: 'Calendar & Forecast', shortLabel: 'Calendar', icon: CalendarRange },
  { id: 'investments', label: 'Investments', shortLabel: 'Invest', icon: Briefcase },
  { id: 'expenses', label: 'Expense Log', shortLabel: 'Expenses', icon: ReceiptText },
  { id: 'budget', label: 'Budget Blueprint', shortLabel: 'Budget', icon: PieChart },
];

export default function Header({
  activeTab,
  onTabChange,
  payroll,
  onExportCSV,
  onExportJSON,
  onImportJSON,
  onResetDemo,
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    onImportJSON(file);
    event.target.value = '';
  };

  return (
    <header className="sticky top-0 z-30 bg-slate-900 text-white shadow-lg border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Row */}
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-md shadow-emerald-950/50 shrink-0">
              <ShieldCheck className="w-5 h-5 text-slate-950 stroke-[2.4]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-white truncate">
                  SaveMore <span className="text-emerald-400">MY</span>
                </h1>
                {import.meta.env.VITE_APP_ENV === 'testing' && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-400 text-slate-950">
                    Testing
                  </span>
                )}
                <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-800 text-slate-300 border border-slate-700">
                  EA 1955 • QC Tech
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate hidden sm:block">
                Shift Earnings &amp; Personal Expense Tracker
              </p>
            </div>
          </div>

          {/* Live Net Pay Pill (Desktop) */}
          <div className="hidden xl:flex items-center gap-2.5 bg-slate-800/80 border border-slate-700/80 rounded-xl px-3.5 py-1.5">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Est. Net Bank-In
            </span>
            <span className="text-sm font-bold text-emerald-400 tabular-nums">
              {formatRM(payroll.netTakeHome)}
            </span>
            <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-700 text-slate-200">
              {payroll.source === 'calendar'
                ? 'Calendar'
                : payroll.scheduleMode === 'shift12'
                  ? '12h Shift'
                  : '8–5 Normal'}
            </span>
          </div>

          {/* Data Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onExportCSV}
              title="Export Expenses to CSV"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">CSV</span>
            </button>

            <button
              type="button"
              onClick={onExportJSON}
              title="Download JSON Backup"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden md:inline">Backup</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Restore from JSON Backup"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden md:inline">Restore</span>
            </button>

            <button
              type="button"
              onClick={onResetDemo}
              title="Reset to default settings"
              className="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent hover:border-slate-700 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav
          aria-label="Primary sections"
          className="flex items-center gap-1 overflow-x-auto no-scrollbar -mb-px pt-1"
        >
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`flex items-center gap-2 px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap transition cursor-pointer ${
                  isActive
                    ? 'border-emerald-400 text-white bg-slate-800/60 rounded-t-lg'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30 rounded-t-lg'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    isActive ? 'text-emerald-400' : 'text-slate-400'
                  }`}
                />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
