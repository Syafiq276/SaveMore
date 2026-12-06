import { useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Paintbrush,
  Sparkles,
  Copy,
  Trash2,
  TrendingUp,
  Wallet,
  PiggyBank,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  SlidersHorizontal,
  Scissors,
  ArrowRight,
  Flag,
  CalendarPlus,
  CloudDownload,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  CALENDAR_SHIFT_MAP,
  CALENDAR_SHIFT_TYPES,
  LIVING_CATEGORIES,
  generateNormalMonFriMonth,
  generateRotating5253Month,
  getShiftStreakMapForMonth,
} from '../data/defaults.js';
import {
  MALAYSIA_STATES,
  exportMonthRosterToICS,
  fetchGoogleMalaysiaHolidays,
  getHolidaysForState,
} from '../data/malaysiaHolidays.js';
import {
  calculateCalendarMonthPayroll,
  calculateMultiYearProjection,
  clampNumber,
} from '../utils/payroll.js';
import {
  formatMonthLabel,
  formatRM,
  getCurrentMonthKey,
  getTodayISO,
} from '../utils/formatters.js';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HORIZON_OPTIONS = [
  { years: 1, label: '1 Year', sub: '12 months' },
  { years: 2, label: '2 Years', sub: '24 months' },
  { years: 3, label: '3 Years', sub: '36 months' },
  { years: 5, label: '5 Years', sub: '60 months' },
];

function shiftMonthKey(monthKey, delta) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function ProjectionTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  return (
    <div className="bg-slate-900 text-white px-3.5 py-2.5 rounded-xl shadow-xl border border-slate-700 text-xs space-y-1">
      <div className="flex items-center justify-between gap-4 border-b border-slate-700/80 pb-1">
        <span className="font-bold text-white">{label}</span>
        <span
          className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
            row?.source === 'calendar'
              ? 'bg-emerald-500/20 text-emerald-300'
              : 'bg-slate-700 text-slate-300'
          }`}
        >
          {row?.source === 'calendar' ? 'Calendar' : 'Baseline'}
        </span>
      </div>
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span
              className="w-2 h-2 rounded-full inline-block"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}
          </span>
          <span className="font-mono font-bold tabular-nums text-white">
            {formatRM(entry.value)}
          </span>
        </div>
      ))}
      {row && (
        <div className="pt-1 border-t border-slate-800 flex items-center justify-between gap-4 text-[11px] text-slate-400">
          <span>Monthly Net / Saved</span>
          <span className="font-mono text-emerald-300 tabular-nums">
            {formatRM(row.netIncome)} / {formatRM(row.monthlySavings)}
          </span>
        </div>
      )}
    </div>
  );
}

export default function CalendarProjectionTab({
  activeCalendarMonth,
  onChangeActiveMonth,
  calendarRosters,
  onUpdateMonthRoster,
  onBulkUpdateRosters,
  holidayState,
  onChangeHolidayState,
  customHolidays,
  onSaveCustomHolidays,
  useCalendarForLivePayroll,
  onToggleUseCalendarLive,
  payrollConfig,
  onUpdatePayrollConfig,
  budgets,
  projectionSettings,
  onUpdateProjectionSettings,
}) {
  const todayISO = getTodayISO();
  const [activeBrush, setActiveBrush] = useState('day12');
  const [brushOtHours, setBrushOtHours] = useState(2);
  const [selectedDayISO, setSelectedDayISO] = useState(null);
  const [showMonthlyTable, setShowMonthlyTable] = useState(false);
  const [showGooglePanel, setShowGooglePanel] = useState(false);
  const [googleApiKey, setGoogleApiKey] = useState('');
  const [googleSyncBusy, setGoogleSyncBusy] = useState(false);
  const [googleSyncMsg, setGoogleSyncMsg] = useState('');

  const monthEntries = calendarRosters[activeCalendarMonth] || {};
  const useOtCutOff = payrollConfig.useOtCutOff !== false;
  const otCutOffDay = payrollConfig.otCutOffDay ?? 18;

  // Malaysian holidays (built-in 2025-2028 + any Google Calendar synced holidays)
  const holidayMap = useMemo(
    () => getHolidaysForState(holidayState || 'selangor', customHolidays),
    [holidayState, customHolidays]
  );

  const monthHolidays = useMemo(
    () =>
      Object.values(holidayMap)
        .filter((h) => h.date.startsWith(activeCalendarMonth))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [holidayMap, activeCalendarMonth]
  );

  // Continuous shift numbering continuing seamlessly from previous month's final days!
  const streakMap = useMemo(
    () => getShiftStreakMapForMonth(calendarRosters, activeCalendarMonth),
    [calendarRosters, activeCalendarMonth]
  );

  // Build calendar grid cells (Monday-first)
  const calendarCells = useMemo(() => {
    const [year, month] = activeCalendarMonth.split('-').map(Number);
    const firstDate = new Date(year, month - 1, 1);
    const daysInMonth = new Date(year, month, 0).getDate();
    // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
    const leadingBlanks = (firstDate.getDay() + 6) % 7;

    const cells = [];
    for (let i = 0; i < leadingBlanks; i++) {
      cells.push({ empty: true, key: `blank-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${activeCalendarMonth}-${String(day).padStart(2, '0')}`;
      const dow = new Date(year, month - 1, day).getDay();
      cells.push({
        empty: false,
        key: iso,
        day,
        iso,
        isWeekend: dow === 0 || dow === 6,
        isToday: iso === todayISO,
        entry: monthEntries[iso] || null,
      });
    }
    return cells;
  }, [activeCalendarMonth, monthEntries, todayISO]);

  // Payroll summary for the currently viewed calendar month (with 18th OT Cut-Off + 30/31d Basic)
  const calendarMonthPayroll = useMemo(
    () =>
      calculateCalendarMonthPayroll(calendarRosters, {
        isFullRostersMap: true,
        monthKey: activeCalendarMonth,
        useOtCutOff,
        otCutOffDay,
        isNovProrated:
          payrollConfig.isNovProrated && activeCalendarMonth.endsWith('-11'),
        normalMealRate: payrollConfig.normalMealRate,
        normalShiftAllowanceEnabled: payrollConfig.normalShiftAllowanceEnabled,
      }),
    [calendarRosters, activeCalendarMonth, useOtCutOff, otCutOffDay, payrollConfig]
  );

  const plannedLivingExpenses = useMemo(
    () =>
      LIVING_CATEGORIES.reduce(
        (sum, cat) => sum + (Number(budgets[cat.id]) || 0),
        0
      ),
    [budgets]
  );

  // Multi-year financial & savings projection (1 to 5 years)
  const projection = useMemo(
    () =>
      calculateMultiYearProjection({
        startMonthKey: activeCalendarMonth,
        years: projectionSettings.years,
        basePayrollConfig: payrollConfig,
        calendarRosters,
        plannedLivingExpenses,
        projectionSettings,
      }),
    [
      activeCalendarMonth,
      projectionSettings,
      payrollConfig,
      calendarRosters,
      plannedLivingExpenses,
    ]
  );

  const handleDayClick = (iso) => {
    setSelectedDayISO(iso);
    const next = { ...monthEntries };
    const existing = next[iso];

    if (activeBrush === 'off') {
      delete next[iso];
    } else if (
      existing &&
      existing.type === activeBrush &&
      (activeBrush !== 'normal85' || Number(existing.otHours || 0) === Number(brushOtHours))
    ) {
      // Clicking an identical day toggles it off cleanly
      delete next[iso];
    } else {
      next[iso] = {
        type: activeBrush,
        otHours: activeBrush === 'normal85' ? clampNumber(brushOtHours, 0, 12) : 0,
      };
    }

    onUpdateMonthRoster(activeCalendarMonth, next);
  };

  const handleSelectedDayEdit = (iso, patch) => {
    const next = { ...monthEntries };
    const current = next[iso] || { type: 'normal85', otHours: 0 };
    const merged = { ...current, ...patch };
    if (merged.type === 'off') {
      delete next[iso];
    } else {
      next[iso] = {
        type: merged.type,
        otHours:
          merged.type === 'rest' || merged.type === 'ph'
            ? 0
            : clampNumber(merged.otHours ?? 0, 0, 12),
      };
    }
    onUpdateMonthRoster(activeCalendarMonth, next);
  };

  const handleCopyPreviousMonth = () => {
    const prevKey = shiftMonthKey(activeCalendarMonth, -1);
    const prevEntries = calendarRosters[prevKey];
    if (!prevEntries || Object.keys(prevEntries).length === 0) return;

    const [year, month] = activeCalendarMonth.split('-').map(Number);
    const daysInTarget = new Date(year, month, 0).getDate();
    const copied = {};
    for (const [prevIso, entry] of Object.entries(prevEntries)) {
      const dayNum = Number(prevIso.slice(8, 10));
      if (dayNum <= daysInTarget) {
        const targetIso = `${activeCalendarMonth}-${String(dayNum).padStart(2, '0')}`;
        copied[targetIso] = { ...entry };
      }
    }
    onUpdateMonthRoster(activeCalendarMonth, copied);
  };

  const handleFillNext12MonthsContinuous = () => {
    const updated = { ...calendarRosters };
    // Ensure active month has a starting pattern first if empty
    const currentHasShifts = Object.values(updated[activeCalendarMonth] || {}).some(
      (e) => e && e.type && e.type !== 'off'
    );
    if (!currentHasShifts) {
      updated[activeCalendarMonth] = generateRotating5253Month(
        activeCalendarMonth,
        { calendarRosters: updated }
      );
    }
    let cursor = activeCalendarMonth;
    for (let i = 1; i <= 11; i++) {
      cursor = shiftMonthKey(cursor, 1);
      updated[cursor] = generateRotating5253Month(cursor, {
        calendarRosters: updated,
      });
    }
    onBulkUpdateRosters(updated, 'Filled 12 continuous 5/2 & 5/3 months');
  };

  const handleStampHolidaysAsPH = () => {
    if (monthHolidays.length === 0) return;
    const next = { ...monthEntries };
    for (const hol of monthHolidays) {
      next[hol.date] = { type: 'ph', otHours: 0 };
    }
    onUpdateMonthRoster(activeCalendarMonth, next);
  };

  const handleGoogleSync = async () => {
    setGoogleSyncBusy(true);
    setGoogleSyncMsg('');
    try {
      const synced = await fetchGoogleMalaysiaHolidays({ apiKey: googleApiKey });
      const count = Object.keys(synced).length;
      onSaveCustomHolidays(synced);
      setGoogleSyncMsg(`Synced ${count} Malaysian holidays from Google Calendar!`);
    } catch (err) {
      setGoogleSyncMsg(err?.message || 'Failed to fetch Google Calendar holidays.');
    } finally {
      setGoogleSyncBusy(false);
    }
  };

  const prevMonthKey = shiftMonthKey(activeCalendarMonth, -1);
  const hasPrevMonthData =
    calendarRosters[prevMonthKey] &&
    Object.keys(calendarRosters[prevMonthKey]).length > 0;

  const selectedEntry = selectedDayISO ? monthEntries[selectedDayISO] || null : null;

  const setProjField = (key, value) => {
    onUpdateProjectionSettings({
      ...projectionSettings,
      [key]: value,
    });
  };

  return (
    <div className="space-y-8">
      {/* ===================================================================== */}
      {/* SECTION 1: INTERACTIVE SHIFT ROSTER CALENDAR                          */}
      {/* ===================================================================== */}
      <section className="space-y-4">
        {/* Top Header + Live Payroll Sync Banner */}
        <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-md border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-400 shrink-0">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-tight">
                Interactive Shift Roster Calendar
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Paint Morning 12h, Night 12h, Normal 8–5 (+ daily OT hours), Rest
                Day, or Public Holiday directly on each day of the month.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 bg-slate-800/80 border border-slate-700/80 rounded-xl px-4 py-2.5">
            <div className="min-w-0">
              <p className="text-xs font-bold text-white">
                Use Calendar for Live Dashboard &amp; Budget
              </p>
              <p className="text-[11px] text-slate-400">
                {useCalendarForLivePayroll
                  ? `Active: ${formatMonthLabel(activeCalendarMonth)} (${formatRM(calendarMonthPayroll.netTakeHome)} net)`
                  : 'Off: Dashboard uses Shift & Payslip simulator'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={useCalendarForLivePayroll}
              onClick={() => onToggleUseCalendarLive(!useCalendarForLivePayroll)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition cursor-pointer ${
                useCalendarForLivePayroll ? 'bg-emerald-500' : 'bg-slate-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition ${
                  useCalendarForLivePayroll ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Main Calendar + Live Month Payslip Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Calendar Column */}
          <div className="lg:col-span-8 bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden">
            {/* Month Switcher + Quick Fill Toolbar */}
            <div className="p-4 sm:p-5 border-b border-slate-200/80 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Month Navigator */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeActiveMonth(shiftMonthKey(activeCalendarMonth, -1))
                    }
                    aria-label="Previous month"
                    className="h-9 w-9 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-700 transition cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-[165px] text-center">
                    <h3 className="text-base font-extrabold text-slate-900">
                      {formatMonthLabel(activeCalendarMonth)}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeActiveMonth(shiftMonthKey(activeCalendarMonth, 1))
                    }
                    aria-label="Next month"
                    className="h-9 w-9 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-700 transition cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  {activeCalendarMonth !== getCurrentMonthKey() && (
                    <button
                      type="button"
                      onClick={() => onChangeActiveMonth(getCurrentMonthKey())}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                    >
                      Today
                    </button>
                  )}
                </div>

                {/* Auto-Fill Actions */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateMonthRoster(
                        activeCalendarMonth,
                        generateRotating5253Month(activeCalendarMonth, {
                          calendarRosters,
                        })
                      )
                    }
                    title="Auto-fill 5/2 & 5/3 continuing seamlessly from previous month's last shift"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    5/2 &amp; 5/3 Auto
                  </button>
                  <button
                    type="button"
                    onClick={handleFillNext12MonthsContinuous}
                    title="Continuously project the 5/2 & 5/3 rotating shift cycle for the next 12 months"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Fill 12 Mo
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateMonthRoster(
                        activeCalendarMonth,
                        generateNormalMonFriMonth(activeCalendarMonth, 0)
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-50 text-sky-800 border border-sky-200 hover:bg-sky-100 transition cursor-pointer"
                  >
                    Mon–Fri 8–5
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyPreviousMonth}
                    disabled={!hasPrevMonthData}
                    title="Copy shifts from previous month"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateMonthRoster(activeCalendarMonth, {})}
                    title="Clear all shifts in this month"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear
                  </button>
                </div>
              </div>

              {/* Malaysian Public Holidays & Google Calendar Sync Strip */}
              <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200/80 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-900">
                      <Flag className="w-3.5 h-3.5 text-rose-600" />
                      MY Holidays ({monthHolidays.length})
                    </span>
                    <select
                      aria-label="Select Malaysian state for holidays"
                      value={holidayState || 'selangor'}
                      onChange={(e) => onChangeHolidayState(e.target.value)}
                      className="px-2 py-1 rounded-lg border border-rose-200 bg-white text-[11px] font-semibold text-slate-700 outline-none cursor-pointer"
                    >
                      {MALAYSIA_STATES.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {monthHolidays.length > 0 && (
                      <button
                        type="button"
                        onClick={handleStampHolidaysAsPH}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold transition cursor-pointer"
                      >
                        Mark Holidays as PH 3.0x
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        exportMonthRosterToICS(
                          activeCalendarMonth,
                          monthEntries,
                          CALENDAR_SHIFT_MAP
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-[11px] font-semibold transition cursor-pointer"
                    >
                      <CalendarPlus className="w-3.5 h-3.5 text-sky-600" />
                      Export .ICS
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowGooglePanel((v) => !v)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-[11px] font-semibold transition cursor-pointer"
                    >
                      <CloudDownload className="w-3.5 h-3.5 text-emerald-600" />
                      Google Calendar API
                    </button>
                  </div>
                </div>

                {monthHolidays.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {monthHolidays.map((h) => (
                      <span
                        key={h.date}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-rose-200 text-[11px] font-semibold text-rose-800"
                      >
                        <span className="font-mono font-bold text-rose-600">
                          {Number(h.date.slice(8, 10))}
                        </span>
                        {h.name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    No gazetted Malaysian public holidays in{' '}
                    {formatMonthLabel(activeCalendarMonth)} for this state.
                  </p>
                )}

                {showGooglePanel && (
                  <div className="pt-2.5 mt-1 border-t border-rose-200/80 flex flex-col sm:flex-row sm:items-center gap-2">
                    <input
                      type="password"
                      placeholder="Optional: Paste Google Calendar API Key to sync live MY holidays"
                      value={googleApiKey}
                      onChange={(e) => setGoogleApiKey(e.target.value)}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs outline-none focus:border-slate-900"
                    />
                    <button
                      type="button"
                      disabled={googleSyncBusy}
                      onClick={handleGoogleSync}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer shrink-0"
                    >
                      {googleSyncBusy ? 'Syncing...' : 'Sync from Google'}
                    </button>
                    {googleSyncMsg && (
                      <p className="text-[11px] font-semibold text-slate-700 sm:ml-1">
                        {googleSyncMsg}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* 18th Monthly OT Cut-Off Toggle Banner */}
              <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="p-1.5 rounded-lg bg-amber-200/80 text-amber-900 shrink-0 mt-0.5">
                    <Scissors className="w-4 h-4" />
                  </div>
                  <div className="text-xs">
                    <p className="font-bold text-slate-900">
                      18th Monthly OT Cut-Off Rule{' '}
                      <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-200/90 text-amber-950 text-[10px] font-extrabold uppercase">
                        {useOtCutOff ? 'Active' : 'Off'}
                      </span>
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      Basic &amp; Transport cover{' '}
                      <strong className="text-slate-900">
                        {calendarMonthPayroll.basicPeriodLabel}
                      </strong>
                      . OT, Shift &amp; Meal pay cover{' '}
                      <strong className="text-slate-900">
                        {calendarMonthPayroll.windowLabel}
                      </strong>
                      {useOtCutOff
                        ? ` — days ${otCutOffDay + 1}–${calendarMonthPayroll.basicMonthDays} roll to ${formatMonthLabel(calendarMonthPayroll.nextMonthKey)}.`
                        : '.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={useOtCutOff}
                  aria-label="Toggle 18th monthly OT cut-off"
                  onClick={() =>
                    onUpdatePayrollConfig({
                      ...payrollConfig,
                      useOtCutOff: !useOtCutOff,
                    })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition cursor-pointer self-end sm:self-center ${
                    useOtCutOff ? 'bg-slate-900' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition ${
                      useOtCutOff ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Paint Brush Picker */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <Paintbrush className="w-3.5 h-3.5 text-slate-500" />
                    Select Shift Brush (tap any calendar day to apply):
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {CALENDAR_SHIFT_MAP[activeBrush]?.summary}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {CALENDAR_SHIFT_TYPES.map((st) => {
                    const selected = activeBrush === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setActiveBrush(st.id)}
                        className={`px-2.5 py-2 rounded-xl border text-left transition cursor-pointer ${
                          selected
                            ? 'ring-2 ring-slate-900 border-slate-900 bg-slate-900 text-white shadow-xs'
                            : `${st.chipClass} hover:opacity-90`
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{
                              backgroundColor: selected ? '#34d399' : st.dotColor,
                            }}
                          />
                          <span className="text-xs font-bold truncate">
                            {st.label}
                          </span>
                        </div>
                        <p
                          className={`text-[10px] mt-0.5 truncate ${
                            selected ? 'text-slate-300' : 'opacity-80'
                          }`}
                        >
                          {st.hours}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Inline Voluntary OT Selector when Normal 8-5 brush is active */}
                {activeBrush === 'normal85' && (
                  <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-900">
                      <Clock className="w-3.5 h-3.5 text-sky-600" />
                      Voluntary OT Hours to stamp on Normal 8–5 days:
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[0, 1, 2, 3, 4].map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => setBrushOtHours(h)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                            brushOtHours === h
                              ? 'bg-sky-600 text-white border-sky-600'
                              : 'bg-white text-slate-700 border-slate-300 hover:border-sky-500'
                          }`}
                        >
                          +{h}h
                        </button>
                      ))}
                      <input
                        type="number"
                        min={0}
                        max={12}
                        step={0.5}
                        aria-label="Custom OT hours for Normal 8-5 brush"
                        value={brushOtHours}
                        onChange={(e) =>
                          setBrushOtHours(clampNumber(e.target.value, 0, 12))
                        }
                        className="w-16 px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-bold text-center tabular-nums outline-none focus:border-sky-600"
                      />
                      <span className="text-[11px] text-slate-500">hrs</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Calendar Grid */}
            <div className="p-4 sm:p-5">
              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mb-2">
                {WEEKDAYS.map((dayName, idx) => (
                  <div
                    key={dayName}
                    className={`text-center text-[11px] font-bold uppercase tracking-wider py-1 ${
                      idx >= 5 ? 'text-rose-500' : 'text-slate-500'
                    }`}
                  >
                    {dayName}
                  </div>
                ))}
              </div>

              {/* Day Cells */}
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {calendarCells.map((cell) => {
                  if (cell.empty) {
                    return (
                      <div
                        key={cell.key}
                        className="h-16 sm:h-20 rounded-xl bg-slate-50/40"
                      />
                    );
                  }

                  const shiftMeta = cell.entry
                    ? CALENDAR_SHIFT_MAP[cell.entry.type]
                    : null;
                  const isSelected = selectedDayISO === cell.iso;
                  const otHrs = Number(cell.entry?.otHours) || 0;
                  const isCutOffDay = useOtCutOff && cell.day === otCutOffDay;
                  const isAfterCutOff = useOtCutOff && cell.day > otCutOffDay;
                  const holiday = holidayMap[cell.iso] || null;
                  const streakNum = streakMap[cell.iso] || null;
                  const shiftBadgeText =
                    shiftMeta &&
                    (cell.entry.type === 'day12' || cell.entry.type === 'night12') &&
                    streakNum
                      ? `${cell.entry.type === 'day12' ? 'M' : 'N'}${streakNum}`
                      : shiftMeta?.shortLabel;

                  return (
                    <button
                      key={cell.key}
                      type="button"
                      title={
                        holiday
                          ? `${cell.iso} — Public Holiday: ${holiday.name}`
                          : cell.iso
                      }
                      onClick={() => handleDayClick(cell.iso)}
                      className={`h-20 sm:h-24 p-1.5 sm:p-2 rounded-xl border text-left flex flex-col justify-between transition cursor-pointer relative ${
                        shiftMeta
                          ? shiftMeta.tileClass
                          : holiday
                            ? 'bg-rose-50/70 border-rose-300 text-rose-900 hover:border-rose-400'
                            : cell.isWeekend
                              ? 'bg-slate-50/90 border-slate-200/80 text-slate-500 hover:border-slate-400'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                      } ${isAfterCutOff ? 'border-dashed opacity-95' : ''} ${
                        isCutOffDay ? 'ring-1 ring-amber-500' : ''
                      } ${isSelected ? 'ring-2 ring-slate-900 ring-offset-1' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`text-xs font-extrabold tabular-nums ${
                            cell.isToday
                              ? 'px-1.5 py-0.5 rounded-md bg-slate-900 text-white'
                              : holiday
                                ? 'text-rose-700'
                                : ''
                          }`}
                        >
                          {cell.day}
                        </span>
                        <div className="flex items-center gap-0.5">
                          {isCutOffDay && (
                            <span className="px-1 py-0.5 rounded bg-amber-500 text-slate-950 text-[8px] font-extrabold uppercase leading-none">
                              Cut
                            </span>
                          )}
                          {shiftMeta && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-bold leading-none tabular-nums ${shiftMeta.badgeClass}`}
                            >
                              {shiftBadgeText}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="min-w-0 space-y-0.5">
                        {holiday && (
                          <span className="block px-1 py-0.5 rounded bg-rose-600/15 text-rose-800 text-[8px] sm:text-[9px] font-bold truncate leading-tight">
                            {holiday.name}
                          </span>
                        )}
                        {shiftMeta ? (
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-[10px] font-semibold truncate hidden sm:block">
                              {shiftMeta.label}
                            </p>
                            {otHrs > 0 && (
                              <span className="inline-block text-[9px] sm:text-[10px] font-bold px-1 rounded bg-slate-900/10 tabular-nums shrink-0">
                                +{otHrs}h
                              </span>
                            )}
                          </div>
                        ) : !holiday ? (
                          <span className="text-[10px] text-slate-400 hidden sm:inline">
                            Off
                          </span>
                        ) : null}
                        {isAfterCutOff && (
                          <span className="block text-[8px] font-bold uppercase tracking-tight text-slate-500/90 truncate">
                            Next Pay
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected Day Fine-Tune Bar */}
              {selectedDayISO && selectedDayISO.startsWith(activeCalendarMonth) && (
                <div className="mt-4 p-3.5 rounded-xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-emerald-400">
                      Fine-Tune Day: {selectedDayISO}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Override shift type or add extra voluntary OT hours for this
                      specific date
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Selected day shift type"
                      value={selectedEntry?.type || 'off'}
                      onChange={(e) =>
                        handleSelectedDayEdit(selectedDayISO, {
                          type: e.target.value,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold text-white outline-none cursor-pointer"
                    >
                      {CALENDAR_SHIFT_TYPES.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.label}
                        </option>
                      ))}
                    </select>

                    {selectedEntry &&
                      selectedEntry.type !== 'rest' &&
                      selectedEntry.type !== 'ph' && (
                        <div className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1">
                          <span className="text-[11px] text-slate-400">
                            Extra OT:
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={12}
                            step={0.5}
                            aria-label="Selected day OT hours"
                            value={selectedEntry.otHours ?? 0}
                            onChange={(e) =>
                              handleSelectedDayEdit(selectedDayISO, {
                                otHours: clampNumber(e.target.value, 0, 12),
                              })
                            }
                            className="w-12 bg-slate-950 text-white text-center text-xs font-bold rounded py-0.5 tabular-nums outline-none"
                          />
                          <span className="text-[11px] text-slate-400">hrs</span>
                        </div>
                      )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Active Calendar Month Live Payroll Summary */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-xl border border-slate-800 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    Calendar Month Projection
                  </p>
                  <h3 className="text-base font-extrabold text-white mt-0.5">
                    {formatMonthLabel(activeCalendarMonth)}
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold tabular-nums text-slate-200">
                  {calendarMonthPayroll.totalShiftsWorked} work days
                </span>
              </div>

              {/* Period Breakdown Pills (Basic 1-30/31 vs OT 19-18 Cut-Off) */}
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Basic &amp; Transport:</span>
                  <span className="font-semibold text-slate-200 tabular-nums">
                    {calendarMonthPayroll.basicPeriodLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-amber-300 font-medium">OT &amp; Shift Cut-Off:</span>
                  <span className="font-bold text-amber-300 tabular-nums">
                    {calendarMonthPayroll.windowLabel}
                  </span>
                </div>
                {useOtCutOff && (
                  <div className="pt-1.5 mt-1 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                    <span>
                      Prev ({calendarMonthPayroll.prevPartWorkDays}d) + Curr 1–
                      {otCutOffDay} ({calendarMonthPayroll.currPartWorkDays}d)
                    </span>
                    {calendarMonthPayroll.prevPartWorkDays === 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeActiveMonth(calendarMonthPayroll.prevMonthKey)
                        }
                        className="text-amber-400 hover:text-amber-300 font-bold underline cursor-pointer"
                      >
                        Plot Prev Month →
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Mix Count Pills */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                  <span className="text-amber-300 font-medium">Morning 12h</span>
                  <span className="font-mono font-bold tabular-nums">
                    {calendarMonthPayroll.dayShifts}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                  <span className="text-indigo-300 font-medium">Night 12h</span>
                  <span className="font-mono font-bold tabular-nums">
                    {calendarMonthPayroll.nightShifts}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                  <span className="text-sky-300 font-medium">Normal 8–5</span>
                  <span className="font-mono font-bold tabular-nums">
                    {calendarMonthPayroll.normalWorkDays}d
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                  <span className="text-emerald-300 font-medium">Rest / PH</span>
                  <span className="font-mono font-bold tabular-nums">
                    {calendarMonthPayroll.restDayShifts} /{' '}
                    {calendarMonthPayroll.publicHolidayShifts}
                  </span>
                </div>
              </div>

              {calendarMonthPayroll.overStatutoryOtCap && (
                <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    Total OT is{' '}
                    <strong className="tabular-nums">
                      {calendarMonthPayroll.totalMonthlyOtHours}h
                    </strong>
                    , above the EA 1955 104h monthly overtime limit.
                  </span>
                </div>
              )}

              {/* Itemized Money Breakdown */}
              <div className="space-y-2 text-xs pt-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">Basic + Transport</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatRM(
                      calendarMonthPayroll.basicSalary +
                        calendarMonthPayroll.transportAllowance
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Shift &amp; Meal Allowances</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatRM(
                      calendarMonthPayroll.shiftAllowance +
                        calendarMonthPayroll.mealSubsidy
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sky-300">
                    OT 1.5x ({calendarMonthPayroll.normalOtHours}h)
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-sky-300">
                    {formatRM(calendarMonthPayroll.normalOtPay)}
                  </span>
                </div>
                {calendarMonthPayroll.callInPay > 0 && (
                  <div className="flex justify-between">
                    <span className="text-emerald-300">Rest Day / PH Call-In</span>
                    <span className="font-mono font-semibold tabular-nums text-emerald-300">
                      {formatRM(calendarMonthPayroll.callInPay)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-slate-800 text-sm font-bold">
                  <span>Gross Earnings</span>
                  <span className="font-mono tabular-nums">
                    {formatRM(calendarMonthPayroll.grossEarnings)}
                  </span>
                </div>
                <div className="flex justify-between text-rose-400">
                  <span>EPF (11%) + SOCSO/EIS</span>
                  <span className="font-mono font-semibold tabular-nums">
                    −{formatRM(calendarMonthPayroll.totalDeductions)}
                  </span>
                </div>
              </div>

              {/* Net Take-Home & Month Save Capacity */}
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/35 p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Month Net Bank-In
                  </span>
                  <span className="text-xl font-extrabold font-mono tabular-nums text-emerald-400">
                    {formatRM(calendarMonthPayroll.netTakeHome)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-300 pt-1 border-t border-emerald-500/20">
                  <span>Est. Save Capacity (after Living)</span>
                  <span className="font-mono font-bold text-white tabular-nums">
                    {formatRM(
                      calendarMonthPayroll.netTakeHome - plannedLivingExpenses
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Rolled Forward to Next Month Card (Days 19th – 30th/31st) */}
            {useOtCutOff && (
              <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/90 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-amber-100 text-amber-800">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Rolled to {formatMonthLabel(calendarMonthPayroll.nextMonthKey)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Post-cutoff shifts ({calendarMonthPayroll.carryForward.label})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeActiveMonth(calendarMonthPayroll.nextMonthKey)
                    }
                    className="text-[11px] font-bold text-slate-700 hover:text-slate-950 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                  >
                    View Next
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-semibold uppercase text-slate-500">
                      Shifts / OT Banked
                    </p>
                    <p className="font-bold text-slate-900 tabular-nums mt-0.5">
                      {calendarMonthPayroll.carryForward.workDays}d •{' '}
                      {calendarMonthPayroll.carryForward.otHours}h OT
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80">
                    <p className="text-[10px] font-semibold uppercase text-amber-800">
                      Variable Pay Banked
                    </p>
                    <p className="font-mono font-extrabold text-amber-900 tabular-nums mt-0.5">
                      +{formatRM(calendarMonthPayroll.carryForward.totalVariablePay)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 2: MULTI-YEAR WEALTH & EARNINGS PROJECTION (1 TO 5 YEARS)     */}
      {/* ===================================================================== */}
      <section className="space-y-5">
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden">
          {/* Header + Horizon Pills */}
          <div className="px-5 sm:px-6 py-4 bg-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold">
                  Multi-Year Earnings &amp; Wealth Projection (1 – 5 Years)
                </h2>
                <p className="text-xs text-slate-400">
                  Starts from{' '}
                  <strong className="text-slate-200">
                    {formatMonthLabel(activeCalendarMonth)}
                  </strong>{' '}
                  • Automatically blends your plotted Calendar months with
                  baseline shift projections
                </p>
              </div>
            </div>

            {/* 1Y / 2Y / 3Y / 5Y Selector */}
            <div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-xl border border-slate-700 self-start md:self-auto">
              {HORIZON_OPTIONS.map((opt) => {
                const active = Number(projectionSettings.years) === opt.years;
                return (
                  <button
                    key={opt.years}
                    type="button"
                    onClick={() => setProjField('years', opt.years)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-emerald-500 text-slate-950 shadow-xs'
                        : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Projection Assumptions Controls */}
          <div className="p-5 sm:p-6 border-b border-slate-200/80 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Projection Assumptions
              </span>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={projectionSettings.useCalendarOverrides !== false}
                  onChange={(e) =>
                    setProjField('useCalendarOverrides', e.target.checked)
                  }
                  className="rounded border-slate-300 accent-slate-900 w-4 h-4 cursor-pointer"
                />
                <span>
                  Use Calendar-planned months ({projection.calendarDrivenMonths}{' '}
                  of {projection.totalMonths} mo)
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Starting Savings (RM)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={projectionSettings.startingSavings}
                  onChange={(e) =>
                    setProjField(
                      'startingSavings',
                      Math.max(0, Number(e.target.value) || 0)
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 text-sm font-bold font-mono tabular-nums outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Annual Increment (% / yr)
                </label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  step={0.5}
                  value={projectionSettings.annualIncrementPct}
                  onChange={(e) =>
                    setProjField(
                      'annualIncrementPct',
                      clampNumber(e.target.value, 0, 25)
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 text-sm font-bold font-mono tabular-nums outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Dec Bonus (Months Basic)
                </label>
                <input
                  type="number"
                  min={0}
                  max={6}
                  step={0.5}
                  value={projectionSettings.annualBonusMonths}
                  onChange={(e) =>
                    setProjField(
                      'annualBonusMonths',
                      clampNumber(e.target.value, 0, 6)
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 text-sm font-bold font-mono tabular-nums outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  ASB / Savings Yield (% p.a.)
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  step={0.25}
                  value={projectionSettings.dividendRatePct}
                  onChange={(e) =>
                    setProjField(
                      'dividendRatePct',
                      clampNumber(e.target.value, 0, 20)
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 text-sm font-bold font-mono tabular-nums outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Living Cost Inflation (% / yr)
                </label>
                <input
                  type="number"
                  min={0}
                  max={15}
                  step={0.5}
                  value={projectionSettings.livingInflationPct}
                  onChange={(e) =>
                    setProjField(
                      'livingInflationPct',
                      clampNumber(e.target.value, 0, 15)
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 text-sm font-bold font-mono tabular-nums outline-none"
                />
              </div>
            </div>
          </div>

          {/* 4 Multi-Year KPI Summary Cards */}
          <div className="p-5 sm:p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="rounded-2xl p-4 bg-emerald-50/80 border border-emerald-200">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                    {projection.years}-Yr Projected Savings
                  </span>
                  <PiggyBank className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="mt-2 text-2xl font-extrabold font-mono tabular-nums text-emerald-700">
                  {formatRM(projection.endingBalance)}
                </p>
                <p className="text-[11px] text-emerald-800/80 mt-1 tabular-nums">
                  Avg +{formatRM(projection.averageMonthlySavings)}/mo saved
                </p>
              </div>

              <div className="rounded-2xl p-4 bg-slate-900 text-white border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {projection.years}-Yr Total Net Pay
                  </span>
                  <Wallet className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="mt-2 text-2xl font-extrabold font-mono tabular-nums text-white">
                  {formatRM(projection.totalNetIncome)}
                </p>
                <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                  Avg {formatRM(projection.averageMonthlyNet)}/mo net (incl. bonus)
                </p>
              </div>

              <div className="rounded-2xl p-4 bg-sky-50/70 border border-sky-200">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-sky-900">
                    Compounding Dividends
                  </span>
                  <TrendingUp className="w-4 h-4 text-sky-600" />
                </div>
                <p className="mt-2 text-2xl font-extrabold font-mono tabular-nums text-sky-800">
                  +{formatRM(projection.totalDividendsEarned)}
                </p>
                <p className="text-[11px] text-sky-800/80 mt-1">
                  At {projectionSettings.dividendRatePct}% p.a. compounded monthly
                </p>
              </div>

              <div className="rounded-2xl p-4 bg-indigo-50/70 border border-indigo-200">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900">
                    EPF Nest Egg Added
                  </span>
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                </div>
                <p className="mt-2 text-2xl font-extrabold font-mono tabular-nums text-indigo-800">
                  {formatRM(projection.totalEpfCombined)}
                </p>
                <p className="text-[11px] text-indigo-800/80 mt-1 tabular-nums">
                  11% Self ({formatRM(projection.totalEpfEmployee)}) + 13% Emp
                </p>
              </div>
            </div>

            {/* Multi-Year Cumulative Wealth Curve */}
            <div className="rounded-2xl border border-slate-200/80 p-4 sm:p-5 bg-slate-50/40">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Cumulative Wealth Growth Curve ({projection.totalMonths} Months)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Total Savings Balance (including compounding dividends) vs.
                    Cash Principal Saved
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full self-start sm:self-auto">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Ending Wealth: {formatRM(projection.endingBalance)}
                </span>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={projection.monthlyTimeline}
                    margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="wealthGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.03} />
                      </linearGradient>
                      <linearGradient id="principalGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0f172a" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#0f172a" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#e2e8f0"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="shortLabel"
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      interval={projection.years >= 3 ? 5 : projection.years === 2 ? 2 : 0}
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
                    <Tooltip content={<ProjectionTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                    <Area
                      type="monotone"
                      dataKey="cumulativeBalance"
                      name="Total Wealth (with Dividends)"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      fill="url(#wealthGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="cumulativePrincipal"
                      name="Principal Saved"
                      stroke="#0f172a"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      fill="url(#principalGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Year-by-Year Summary Table */}
            <div className="rounded-2xl border border-slate-200/90 overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Year-by-Year Financial Projection Roadmap
                </h3>
                <span className="text-[11px] font-semibold text-slate-500">
                  Includes {projectionSettings.annualIncrementPct}% annual increment
                  &amp; {projectionSettings.annualBonusMonths}m Dec bonus
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Year</th>
                      <th className="py-3 px-4 text-right">Annual Net Pay</th>
                      <th className="py-3 px-4 text-right">Living Costs</th>
                      <th className="py-3 px-4 text-right">Net Saved</th>
                      <th className="py-3 px-4 text-right">Dividends</th>
                      <th className="py-3 px-4 text-right">EPF Added (24%)</th>
                      <th className="py-3 px-4 text-right">Ending Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {projection.yearlySummary.map((yr) => (
                      <tr key={yr.yearIndex} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                          {yr.label}
                          {yr.calendarMonthsCount > 0 && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              {yr.calendarMonthsCount}m cal
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                          {formatRM(yr.netIncome)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                          {formatRM(yr.livingExpenses)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                            yr.netSaved >= 0 ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {formatRM(yr.netSaved)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-sky-700 whitespace-nowrap">
                          +{formatRM(yr.dividendsEarned)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-indigo-700 whitespace-nowrap">
                          {formatRM(yr.epfAddedTotal)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-extrabold tabular-nums text-slate-900 whitespace-nowrap">
                          {formatRM(yr.endingBalance)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Expandable Month-by-Month Schedule */}
            <div className="rounded-2xl border border-slate-200/90 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowMonthlyTable((v) => !v)}
                className="w-full px-4 sm:px-5 py-3.5 bg-slate-50 hover:bg-slate-100/80 flex items-center justify-between text-left transition cursor-pointer"
              >
                <div>
                  <span className="text-sm font-bold text-slate-900">
                    Month-by-Month Schedule ({projection.totalMonths} Months)
                  </span>
                  <span className="block text-xs text-slate-500">
                    Inspect every projected month and click any month to jump
                    straight to its Calendar Roster
                  </span>
                </div>
                {showMonthlyTable ? (
                  <ChevronUp className="w-4 h-4 text-slate-600 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-600 shrink-0" />
                )}
              </button>

              {showMonthlyTable && (
                <div className="overflow-x-auto max-h-96 overflow-y-auto border-t border-slate-200">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-100 z-10">
                      <tr className="text-[11px] font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200">
                        <th className="py-2.5 px-4">Month</th>
                        <th className="py-2.5 px-3">OT Cut-Off Window</th>
                        <th className="py-2.5 px-3">Source</th>
                        <th className="py-2.5 px-3 text-right">Net Income</th>
                        <th className="py-2.5 px-3 text-right">Living</th>
                        <th className="py-2.5 px-3 text-right">Saved</th>
                        <th className="py-2.5 px-3 text-right">Dividend</th>
                        <th className="py-2.5 px-4 text-right">Cumul. Wealth</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {projection.monthlyTimeline.map((m) => (
                        <tr key={m.monthKey} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-semibold whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onChangeActiveMonth(m.monthKey)}
                              className="text-slate-900 hover:text-emerald-700 underline decoration-slate-300 underline-offset-2 cursor-pointer"
                            >
                              {formatMonthLabel(m.monthKey)}
                            </button>
                            {m.bonusNet > 0 && (
                              <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                                +Bonus
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap text-slate-500 tabular-nums">
                            {m.otWindowLabel}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                m.source === 'calendar'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {m.source}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                            {formatRM(m.netIncome)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                            {formatRM(m.livingExpenses)}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                              m.monthlySavings >= 0
                                ? 'text-emerald-700'
                                : 'text-rose-600'
                            }`}
                          >
                            {formatRM(m.monthlySavings)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-sky-700 whitespace-nowrap">
                            +{formatRM(m.dividendEarned)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono font-extrabold tabular-nums text-slate-900 whitespace-nowrap">
                            {formatRM(m.cumulativeBalance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
