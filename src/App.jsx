import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import Header from './components/Header';
import DashboardTab from './components/DashboardTab';
import ShiftCalcTab from './components/ShiftCalcTab';
import CalendarProjectionTab from './components/CalendarProjectionTab';
import InvestmentsTab from './components/InvestmentsTab';
import ExpenseLogTab from './components/ExpenseLogTab';
import BudgetTab from './components/BudgetTab';
import {
  calculateCalendarMonthPayroll,
  calculatePayroll,
} from './utils/payroll';
import {
  loadAppState,
  saveAppState,
  sanitizeImportedState,
  summarizeAppState,
  exportExpensesToCSV,
  exportInvestmentsToCSV,
  exportBackupJSON,
} from './utils/storage';
import { getDefaultAppState } from './data/defaults';
import { formatMonthLabel, formatRM, getCurrentMonthKey } from './utils/formatters';

export default function App() {
  const [appState, setAppState] = useState(() => loadAppState());
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboardMonth, setDashboardMonth] = useState(() => getCurrentMonthKey());
  const [toast, setToast] = useState(null);

  // Auto-save every state change to localStorage
  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

  // Auto-dismiss notification toast
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = (message, tone = 'success') => {
    setToast({ message, tone, id: Date.now() });
  };

  // Simulator payroll (always available for Shift & Payslip Calculator)
  const simulatorPayroll = useMemo(
    () => calculatePayroll(appState.payrollConfig),
    [appState.payrollConfig]
  );

  // Active Calendar Month payroll (honors 18th Monthly OT Cut-Off + 30/31d Basic)
  const activeCalendarPayroll = useMemo(() => {
    const monthKey = appState.activeCalendarMonth;
    return calculateCalendarMonthPayroll(appState.calendarRosters, {
      isFullRostersMap: true,
      monthKey,
      useOtCutOff: appState.payrollConfig.useOtCutOff !== false,
      otCutOffDay: appState.payrollConfig.otCutOffDay ?? 18,
      isNovProrated:
        appState.payrollConfig.isNovProrated && monthKey?.endsWith('-11'),
      normalMealRate: appState.payrollConfig.normalMealRate,
      normalShiftAllowanceEnabled:
        appState.payrollConfig.normalShiftAllowanceEnabled,
    });
  }, [
    appState.activeCalendarMonth,
    appState.calendarRosters,
    appState.payrollConfig,
  ]);

  // Active live payroll driving Dashboard, Header, and Budget Blueprint
  const livePayroll = appState.useCalendarForLivePayroll
    ? activeCalendarPayroll
    : simulatorPayroll;

  const handleUpdatePayrollConfig = (nextConfig) => {
    setAppState((prev) => ({
      ...prev,
      payrollConfig: nextConfig,
    }));
  };

  const handleApplyRosterPreset = (preset) => {
    setAppState((prev) => ({
      ...prev,
      payrollConfig: {
        ...prev.payrollConfig,
        ...preset.config,
      },
    }));
    showToast(`Applied preset: ${preset.name}`);
  };

  const handleChangeActiveCalendarMonth = (monthKey) => {
    setAppState((prev) => ({
      ...prev,
      activeCalendarMonth: monthKey,
    }));
  };

  const handleUpdateMonthRoster = (monthKey, monthEntries) => {
    setAppState((prev) => ({
      ...prev,
      calendarRosters: {
        ...prev.calendarRosters,
        [monthKey]: monthEntries,
      },
    }));
  };

  const handleBulkUpdateRosters = (nextRosters, message) => {
    setAppState((prev) => ({
      ...prev,
      calendarRosters: nextRosters,
    }));
    if (message) showToast(message);
  };

  const handleChangeHolidayState = (stateId) => {
    setAppState((prev) => ({
      ...prev,
      holidayState: stateId,
    }));
  };

  const handleSaveCustomHolidays = (syncedMap) => {
    setAppState((prev) => ({
      ...prev,
      customHolidays: {
        ...(prev.customHolidays || {}),
        ...syncedMap,
      },
    }));
    showToast(`Saved ${Object.keys(syncedMap).length} Google Calendar holidays`);
  };

  const handleToggleUseCalendarLive = (enabled) => {
    setAppState((prev) => ({
      ...prev,
      useCalendarForLivePayroll: enabled,
    }));
    showToast(
      enabled
        ? `Dashboard now synced to ${formatMonthLabel(appState.activeCalendarMonth)} calendar`
        : 'Dashboard switched back to Quick Shift Simulator'
    );
  };

  const handleUpdateProjectionSettings = (nextSettings) => {
    setAppState((prev) => ({
      ...prev,
      projectionSettings: nextSettings,
    }));
  };

  const handleSavingsGoalChange = (nextGoal) => {
    setAppState((prev) => ({
      ...prev,
      savingsGoal: nextGoal,
    }));
  };

  const handleUpdateBudget = (categoryId, amount) => {
    setAppState((prev) => ({
      ...prev,
      budgets: {
        ...prev.budgets,
        [categoryId]: amount,
      },
    }));
  };

  const handleSyncMaxSaveToBudget = (capacityAmount) => {
    const safeCapacity = Math.max(0, Number(capacityAmount) || 0);
    setAppState((prev) => ({
      ...prev,
      budgets: {
        ...prev.budgets,
        savings_investment: safeCapacity,
      },
    }));
    showToast(
      `Synced Savings & Investment budget to ${formatRM(safeCapacity)}/mo`
    );
  };

  const handleAddExpense = (entry) => {
    const newItem = {
      ...entry,
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    };
    setAppState((prev) => ({
      ...prev,
      expenses: [newItem, ...prev.expenses],
    }));
    showToast(`Logged ${formatRM(entry.amount)} — ${entry.description}`);
  };

  const handleDeleteExpense = (id) => {
    setAppState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((item) => item.id !== id),
    }));
    showToast('Transaction removed from log');
  };

  const handleImportParsedStatement = ({ expenses: newExps = [], incomes: newIncs = [] }) => {
    const stampedExps = newExps.map((entry, idx) => ({
      ...entry,
      id: `exp-stmt-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    }));
    const stampedIncs = newIncs.map((entry, idx) => ({
      ...entry,
      id: `inc-stmt-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    }));

    setAppState((prev) => ({
      ...prev,
      expenses: [...stampedExps, ...(prev.expenses || [])],
      incomeLogs: [...stampedIncs, ...(prev.incomeLogs || [])],
    }));

    // Auto-focus Dashboard month filter to the imported statement's month
    const months = Array.from(
      new Set(
        [...stampedExps, ...stampedIncs]
          .map((e) => e.date?.slice(0, 7))
          .filter((m) => m && m.length === 7)
      )
    );
    if (months.length === 1) {
      setDashboardMonth(months[0]);
    } else if (months.length > 1) {
      setDashboardMonth('all');
    }

    showToast(
      `Imported ${stampedExps.length} spendings & ${stampedIncs.length} incomes from bank statement`
    );
  };

  const handleDeleteIncomeLog = (id) => {
    setAppState((prev) => ({
      ...prev,
      incomeLogs: (prev.incomeLogs || []).filter((item) => item.id !== id),
    }));
    showToast('Income record removed');
  };

  const handleAddInvestment = (entry) => {
    const newItem = {
      ...entry,
      id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    };
    setAppState((prev) => ({
      ...prev,
      investments: [newItem, ...(prev.investments || [])],
    }));
    showToast(`Added investment: ${entry.name}`);
  };

  const handleUpdateInvestment = (id, updated) => {
    setAppState((prev) => ({
      ...prev,
      investments: (prev.investments || []).map((item) =>
        item.id === id ? { ...item, ...updated, id } : item
      ),
    }));
    showToast(`Updated ${updated.name}`);
  };

  const handleDeleteInvestment = (id) => {
    setAppState((prev) => ({
      ...prev,
      investments: (prev.investments || []).filter((item) => item.id !== id),
    }));
    showToast('Investment holding removed');
  };

  const handleExportInvestmentsCSV = (list) => {
    exportInvestmentsToCSV(list);
    showToast(`Exported ${list.length} investment holdings to CSV`);
  };

  const handleExportAllCSV = () => {
    exportExpensesToCSV(appState.expenses, 'all');
    showToast(`Exported ${appState.expenses.length} expenses to CSV`);
  };

  const handleExportFilteredCSV = (filteredList, label) => {
    exportExpensesToCSV(filteredList, label);
    showToast(`Exported ${filteredList.length} filtered rows to CSV`);
  };

  const handleExportJSON = () => {
    const counts = exportBackupJSON({
      ...appState,
      dashboardMonth,
    });
    showToast(
      `Full backup saved: ${counts.expenses} expenses, ${counts.incomeLogs} incomes, ${counts.investments} investments, ${counts.calendarMonths} calendar mo & all settings`
    );
  };

  const handleImportJSON = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const restored = sanitizeImportedState(parsed);
        saveAppState(restored);
        setAppState(restored);
        if (restored.dashboardMonth) {
          setDashboardMonth(restored.dashboardMonth);
        }
        const counts = summarizeAppState(restored);
        showToast(
          `Restored full backup: ${counts.expenses} expenses, ${counts.incomeLogs} incomes, ${counts.investments} investments, ${counts.calendarMonths} calendar mo, budgets & shift settings`
        );
      } catch (err) {
        showToast(
          err?.message || 'Could not restore JSON backup. Please check file.',
          'error'
        );
      }
    };
    reader.onerror = () => {
      showToast('Failed to read backup file.', 'error');
    };
    reader.readAsText(file);
  };

  const handleResetDemo = () => {
    const confirmed = window.confirm(
      'Reset shift settings, calendar rosters, budget targets, savings goals, and expense log back to default values?'
    );
    if (!confirmed) return;
    setAppState(getDefaultAppState());
    showToast('Workspace reset to default QC Technician setup');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        payroll={livePayroll}
        onExportCSV={handleExportAllCSV}
        onExportJSON={handleExportJSON}
        onImportJSON={handleImportJSON}
        onResetDemo={handleResetDemo}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'dashboard' && (
          <DashboardTab
            payroll={livePayroll}
            budgets={appState.budgets}
            expenses={appState.expenses}
            incomeLogs={appState.incomeLogs || []}
            dashboardMonth={dashboardMonth}
            onDashboardMonthChange={setDashboardMonth}
            savingsGoal={appState.savingsGoal}
            onSavingsGoalChange={handleSavingsGoalChange}
            onSyncMaxSaveToBudget={handleSyncMaxSaveToBudget}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'calculator' && (
          <ShiftCalcTab
            payrollConfig={appState.payrollConfig}
            payroll={simulatorPayroll}
            onUpdateConfig={handleUpdatePayrollConfig}
            onApplyPreset={handleApplyRosterPreset}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarProjectionTab
            activeCalendarMonth={appState.activeCalendarMonth}
            onChangeActiveMonth={handleChangeActiveCalendarMonth}
            calendarRosters={appState.calendarRosters}
            onUpdateMonthRoster={handleUpdateMonthRoster}
            onBulkUpdateRosters={handleBulkUpdateRosters}
            holidayState={appState.holidayState}
            onChangeHolidayState={handleChangeHolidayState}
            customHolidays={appState.customHolidays}
            onSaveCustomHolidays={handleSaveCustomHolidays}
            useCalendarForLivePayroll={appState.useCalendarForLivePayroll}
            onToggleUseCalendarLive={handleToggleUseCalendarLive}
            payrollConfig={appState.payrollConfig}
            onUpdatePayrollConfig={handleUpdatePayrollConfig}
            budgets={appState.budgets}
            projectionSettings={appState.projectionSettings}
            onUpdateProjectionSettings={handleUpdateProjectionSettings}
          />
        )}

        {activeTab === 'investments' && (
          <InvestmentsTab
            investments={appState.investments || []}
            savingsBudgetTarget={appState.budgets?.savings_investment || 0}
            onAddInvestment={handleAddInvestment}
            onUpdateInvestment={handleUpdateInvestment}
            onDeleteInvestment={handleDeleteInvestment}
            onExportInvestmentsCSV={handleExportInvestmentsCSV}
          />
        )}

        {activeTab === 'expenses' && (
          <ExpenseLogTab
            expenses={appState.expenses}
            incomeLogs={appState.incomeLogs || []}
            onAddExpense={handleAddExpense}
            onDeleteExpense={handleDeleteExpense}
            onImportParsedStatement={handleImportParsedStatement}
            onDeleteIncomeLog={handleDeleteIncomeLog}
            onExportFilteredCSV={handleExportFilteredCSV}
          />
        )}

        {activeTab === 'budget' && (
          <BudgetTab
            payroll={livePayroll}
            budgets={appState.budgets}
            onUpdateBudget={handleUpdateBudget}
            onSyncMaxSaveToBudget={handleSyncMaxSaveToBudget}
          />
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white py-4 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>
            <strong className="text-slate-700">SaveMore MY</strong> • Tailored to
            Malaysian Employment Act 1955 (ORP = Base ÷ 26, HRP = ORP ÷ 8)
          </p>
          <p>All financial data is stored locally in your browser via localStorage.</p>
        </div>
      </footer>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl border text-xs sm:text-sm font-semibold transition ${
            toast.tone === 'error'
              ? 'bg-rose-950 text-rose-100 border-rose-800'
              : 'bg-slate-900 text-white border-slate-700'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
