import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import Header from './components/Header';
import DashboardTab from './components/DashboardTab';
import ShiftCalcTab from './components/ShiftCalcTab';
import ExpenseLogTab from './components/ExpenseLogTab';
import BudgetTab from './components/BudgetTab';
import { calculatePayroll } from './utils/payroll';
import {
  loadAppState,
  saveAppState,
  sanitizeImportedState,
  exportExpensesToCSV,
  exportBackupJSON,
} from './utils/storage';
import { getDefaultAppState } from './data/defaults';
import { formatRM } from './utils/formatters';

export default function App() {
  const [appState, setAppState] = useState(() => loadAppState());
  const [activeTab, setActiveTab] = useState('dashboard');
  const [toast, setToast] = useState(null);

  // Auto-save every state change to localStorage
  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

  // Auto-dismiss notification toast
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = (message, tone = 'success') => {
    setToast({ message, tone, id: Date.now() });
  };

  // Live Malaysian Employment Act 1955 payroll computation
  const payroll = useMemo(
    () => calculatePayroll(appState.payrollConfig),
    [appState.payrollConfig]
  );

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

  const handleExportAllCSV = () => {
    exportExpensesToCSV(appState.expenses, 'all');
    showToast(`Exported ${appState.expenses.length} expenses to CSV`);
  };

  const handleExportFilteredCSV = (filteredList, label) => {
    exportExpensesToCSV(filteredList, label);
    showToast(`Exported ${filteredList.length} filtered rows to CSV`);
  };

  const handleExportJSON = () => {
    exportBackupJSON(appState);
    showToast('Downloaded full JSON backup');
  };

  const handleImportJSON = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const restored = sanitizeImportedState(parsed);
        setAppState(restored);
        showToast(
          `Restored backup (${restored.expenses.length} expense records)`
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
      'Reset shift settings, budget targets, savings goals, and expense log back to default values?'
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
        payroll={payroll}
        onExportCSV={handleExportAllCSV}
        onExportJSON={handleExportJSON}
        onImportJSON={handleImportJSON}
        onResetDemo={handleResetDemo}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'dashboard' && (
          <DashboardTab
            payroll={payroll}
            budgets={appState.budgets}
            expenses={appState.expenses}
            savingsGoal={appState.savingsGoal}
            onSavingsGoalChange={handleSavingsGoalChange}
            onSyncMaxSaveToBudget={handleSyncMaxSaveToBudget}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'calculator' && (
          <ShiftCalcTab
            payrollConfig={appState.payrollConfig}
            payroll={payroll}
            onUpdateConfig={handleUpdatePayrollConfig}
            onApplyPreset={handleApplyRosterPreset}
          />
        )}

        {activeTab === 'expenses' && (
          <ExpenseLogTab
            expenses={appState.expenses}
            onAddExpense={handleAddExpense}
            onDeleteExpense={handleDeleteExpense}
            onExportFilteredCSV={handleExportFilteredCSV}
          />
        )}

        {activeTab === 'budget' && (
          <BudgetTab
            payroll={payroll}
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
