import {
  Sun,
  Moon,
  Clock,
  CalendarDays,
  Sparkles,
  Minus,
  Plus,
  FileText,
  Zap,
  Shield,
  Utensils,
  Award,
} from 'lucide-react';
import {
  ROSTER_PRESETS,
  SHIFT_12H_QUICK_TOTALS,
  NORMAL_85_QUICK_DAYS,
} from '../data/defaults';
import { clampNumber, PAYROLL_CONSTANTS } from '../utils/payroll';
import { formatRM } from '../utils/formatters';

function NumericStepper({
  label,
  subtitle,
  value,
  min,
  max,
  step = 1,
  unit = '',
  icon: Icon,
  accentClass = 'text-slate-700 bg-slate-100',
  onChange,
}) {
  const handleStep = (delta) => {
    const next = clampNumber((Number(value) || 0) + delta, min, max);
    onChange(next);
  };

  return (
    <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-900">{label}</p>
          {subtitle && (
            <p className="text-xs text-slate-500 mt-0.5 leading-snug">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div className={`p-2 rounded-lg shrink-0 ${accentClass}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => handleStep(-step)}
          disabled={value <= min}
          aria-label={`Decrease ${label}`}
          className="h-10 w-10 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-slate-700 transition cursor-pointer shrink-0"
        >
          <Minus className="w-4 h-4" />
        </button>

        <div className="relative flex-1">
          <input
            type="number"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === '') {
                onChange(min);
                return;
              }
              onChange(clampNumber(Number(raw), min, max));
            }}
            className="w-full h-10 text-center rounded-xl border border-slate-300 bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 text-sm font-extrabold tabular-nums text-slate-900 outline-none"
          />
          {unit && (
            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-400">
              {unit}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => handleStep(step)}
          disabled={value >= max}
          aria-label={`Increase ${label}`}
          className="h-10 w-10 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-slate-700 transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function ShiftCalcTab({
  payrollConfig,
  payroll,
  onUpdateConfig,
  onApplyPreset,
}) {
  const isShift12 = payrollConfig.scheduleMode === 'shift12';

  const setField = (key, value) => {
    onUpdateConfig({ ...payrollConfig, [key]: value });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Controls & Roster Configuration */}
      <div className="lg:col-span-7 space-y-5">
        {/* Quick Roster Presets */}
        <section className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-900">
              Quick Roster Presets
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {ROSTER_PRESETS.map((preset) => {
              const isMatch = Object.entries(preset.config).every(
                ([k, v]) => payrollConfig[k] === v
              );
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset)}
                  className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                    isMatch
                      ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                      : 'bg-slate-50/70 hover:bg-white text-slate-800 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-bold leading-tight">
                      {preset.name}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                        isMatch
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      {preset.badge}
                    </span>
                  </div>
                  <p
                    className={`text-[11px] mt-1 ${
                      isMatch ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {preset.summary}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Schedule Mode + Nov Proration */}
        <section className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">
            Schedule Mode &amp; Contract Basis
          </h2>

          {/* Mode Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setField('scheduleMode', 'shift12')}
              className={`p-4 rounded-xl border-2 text-left transition cursor-pointer ${
                isShift12
                  ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                  : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-slate-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">12-Hour Rotating Shifts</span>
                <Clock
                  className={`w-4 h-4 ${
                    isShift12 ? 'text-emerald-400' : 'text-slate-400'
                  }`}
                />
              </div>
              <p
                className={`text-xs mt-1 ${
                  isShift12 ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                5/2 &amp; 5/3 roster • 8am–8pm / 8pm–8am • 3h auto-OT @ 1.5x
              </p>
            </button>

            <button
              type="button"
              onClick={() => setField('scheduleMode', 'normal85')}
              className={`p-4 rounded-xl border-2 text-left transition cursor-pointer ${
                !isShift12
                  ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                  : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-slate-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">Normal Working Hours</span>
                <CalendarDays
                  className={`w-4 h-4 ${
                    !isShift12 ? 'text-emerald-400' : 'text-slate-400'
                  }`}
                />
              </div>
              <p
                className={`text-xs mt-1 ${
                  !isShift12 ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                8am–5pm office/lab hours • 0 auto-OT • Voluntary OT up to 104h
              </p>
            </button>
          </div>

          {/* November Start Date Proration Toggle + 30/31-Day Basic & 18th OT Cut-Off Controls */}
          <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-bold text-slate-900">
                    November Start Date Proration (Nov 10 – Nov 30)
                  </p>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900">
                    21 / 30 days
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Prorates Basic Salary to{' '}
                  <strong className="tabular-nums">RM 1,330.00</strong> and Fixed
                  Transport Allowance to{' '}
                  <strong className="tabular-nums">RM 77.00</strong>. Statutory
                  ORP/HRP stays anchored to full RM 1,900 contract base.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={payrollConfig.isNovProrated}
                onClick={() =>
                  setField('isNovProrated', !payrollConfig.isNovProrated)
                }
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition cursor-pointer ${
                  payrollConfig.isNovProrated ? 'bg-slate-900' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                    payrollConfig.isNovProrated ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Custom 30/31-Day Basic Proration & 18th OT Cut-Off Reference */}
            {!payrollConfig.isNovProrated && (
              <div className="pt-3 border-t border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="text-slate-700">
                  <p className="font-bold text-slate-900">
                    Basic Proration Basis (30th / 31st) &amp; 18th OT Cut-Off
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    OT cuts off on the <strong>18th</strong> (Prev 19th – Curr 18th);
                    Basic &amp; Transport prorate to month-end (30d or 31d).
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    aria-label="Month length for basic proration"
                    value={payrollConfig.basicMonthDays ?? 30}
                    onChange={(e) => {
                      const days = Number(e.target.value);
                      onUpdateConfig({
                        ...payrollConfig,
                        basicMonthDays: days,
                        basicActiveDays: Math.min(
                          payrollConfig.basicActiveDays ?? days,
                          days
                        ),
                      });
                    }}
                    className="px-2 py-1.5 rounded-lg border border-amber-300 bg-white text-xs font-bold text-slate-800 outline-none cursor-pointer"
                  >
                    <option value={30}>30-day mo</option>
                    <option value={31}>31-day mo</option>
                    <option value={28}>28-day mo</option>
                    <option value={29}>29-day mo</option>
                  </select>

                  <div className="flex items-center gap-1 bg-white border border-amber-300 rounded-lg px-2 py-1">
                    <input
                      type="number"
                      min={1}
                      max={payrollConfig.basicMonthDays ?? 30}
                      aria-label="Active calendar days for basic salary"
                      value={
                        payrollConfig.basicActiveDays ??
                        payrollConfig.basicMonthDays ??
                        30
                      }
                      onChange={(e) =>
                        setField(
                          'basicActiveDays',
                          clampNumber(
                            Math.round(Number(e.target.value) || 1),
                            1,
                            payrollConfig.basicMonthDays ?? 30
                          )
                        )
                      }
                      className="w-10 text-center text-xs font-extrabold tabular-nums text-slate-900 outline-none"
                    />
                    <span className="text-[11px] font-semibold text-slate-500">
                      / {payrollConfig.basicMonthDays ?? 30}d
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Mode-Specific Controls */}
        {isShift12 ? (
          <section className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  12-Hour Shift Roster Controls
                </h2>
                <p className="text-xs text-slate-500">
                  Each shift auto-adds 3h mandatory OT @ 1.5x (
                  {formatRM(payroll.rates.mandatoryOtPerShift)}) + RM 8.00 meal
                  subsidy
                </p>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-semibold text-slate-500 mr-0.5">
                  Split Preset:
                </span>
                {SHIFT_12H_QUICK_TOTALS.map((q) => {
                  const isActive =
                    payrollConfig.dayShifts === q.day &&
                    payrollConfig.nightShifts === q.night;
                  return (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() =>
                        onUpdateConfig({
                          ...payrollConfig,
                          dayShifts: q.day,
                          nightShifts: q.night,
                        })
                      }
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                        isActive
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {q.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <NumericStepper
                label="Day Shifts (8am – 8pm)"
                subtitle="RM 10.00 shift allowance + RM 8.00 meal + 3h OT"
                value={payrollConfig.dayShifts}
                min={0}
                max={31}
                unit="shifts"
                icon={Sun}
                accentClass="bg-amber-100 text-amber-700"
                onChange={(val) => setField('dayShifts', val)}
              />
              <NumericStepper
                label="Night Shifts (8pm – 8am)"
                subtitle="RM 15.00 shift allowance + RM 8.00 meal + 3h OT"
                value={payrollConfig.nightShifts}
                min={0}
                max={31}
                unit="shifts"
                icon={Moon}
                accentClass="bg-indigo-100 text-indigo-700"
                onChange={(val) => setField('nightShifts', val)}
              />
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                Regular Shifts:{' '}
                <strong className="text-slate-900 tabular-nums">
                  {payroll.regularWorkDays} shifts
                </strong>{' '}
                ({payroll.normalOtHours}h mandatory OT)
              </span>
              <span>
                Meal Subsidy:{' '}
                <strong className="text-emerald-700 tabular-nums">
                  {formatRM(payroll.mealSubsidy)}
                </strong>{' '}
                (RM 3 B&apos;fast + RM 5 Lunch/Dinner)
              </span>
            </div>
          </section>
        ) : (
          <section className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Normal Working Hours (8am – 5pm)
                </h2>
                <p className="text-xs text-slate-500">
                  Zero automatic OT — configure working days, voluntary OT, and
                  daily meal subsidy
                </p>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {NORMAL_85_QUICK_DAYS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setField('normalWorkDays', d)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                      payrollConfig.normalWorkDays === d
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {d}d
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <NumericStepper
                label="Working Days"
                subtitle="Standard 8-hour days (0 auto-OT)"
                value={payrollConfig.normalWorkDays}
                min={0}
                max={31}
                unit="days"
                icon={CalendarDays}
                accentClass="bg-sky-100 text-sky-700"
                onChange={(val) => setField('normalWorkDays', val)}
              />

              <NumericStepper
                label="Voluntary OT Hours"
                subtitle={`1.5x HRP (${formatRM(payroll.rates.ot15x)}/hr) • Max ${PAYROLL_CONSTANTS.MAX_VOLUNTARY_OT_HOURS}h/mo`}
                value={payrollConfig.voluntaryOtHours}
                min={0}
                max={PAYROLL_CONSTANTS.MAX_VOLUNTARY_OT_HOURS}
                step={1}
                unit="hrs"
                icon={Zap}
                accentClass="bg-amber-100 text-amber-700"
                onChange={(val) => setField('voluntaryOtHours', val)}
              />
            </div>

            {/* Voluntary OT Range Slider */}
            <div className="px-1">
              <div className="flex justify-between text-[11px] font-medium text-slate-500 mb-1">
                <span>0h OT</span>
                <span className="text-slate-900 font-bold tabular-nums">
                  {payrollConfig.voluntaryOtHours}h Voluntary OT ={' '}
                  {formatRM(payroll.normalOtPay)}
                </span>
                <span>104h EA Cap</span>
              </div>
              <input
                type="range"
                min={0}
                max={PAYROLL_CONSTANTS.MAX_VOLUNTARY_OT_HOURS}
                value={payrollConfig.voluntaryOtHours}
                onChange={(e) =>
                  setField('voluntaryOtHours', Number(e.target.value))
                }
                className="w-full accent-slate-900 cursor-pointer"
              />
            </div>

            {/* Meal Subsidy Dropdown + Optional Shift Allowance Toggle */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80">
                <label
                  htmlFor="normal-meal-rate"
                  className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-2"
                >
                  <Utensils className="w-3.5 h-3.5 text-slate-500" />
                  Daily Meal Subsidy
                </label>
                <select
                  id="normal-meal-rate"
                  value={payrollConfig.normalMealRate}
                  onChange={(e) =>
                    setField('normalMealRate', Number(e.target.value))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-900 outline-none focus:border-slate-900 cursor-pointer"
                >
                  <option value={5}>RM 5.00 / day (Lunch Only)</option>
                  <option value={8}>RM 8.00 / day (Breakfast + Lunch)</option>
                  <option value={0}>RM 0.00 / day (None)</option>
                </select>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Optional Shift Allowance
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Add RM 10.00/day ({formatRM(payrollConfig.normalWorkDays * 10)})
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={payrollConfig.normalShiftAllowanceEnabled}
                  onClick={() =>
                    setField(
                      'normalShiftAllowanceEnabled',
                      !payrollConfig.normalShiftAllowanceEnabled
                    )
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition cursor-pointer ${
                    payrollConfig.normalShiftAllowanceEnabled
                      ? 'bg-emerald-600'
                      : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition ${
                      payrollConfig.normalShiftAllowanceEnabled
                        ? 'translate-x-6'
                        : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Extra Call-In Shifts (Both Modes) */}
        <section className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Extra Call-In Shifts (12-Hour Statutory Multipliers)
            </h2>
            <p className="text-xs text-slate-500">
              Available in both schedule modes • Subject to 11% EPF &amp; SOCSO/EIS
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumericStepper
              label="Rest Day Shifts (2.0x)"
              subtitle={`(2 × ORP) + (3 × HRP × 2.0) = ${formatRM(payroll.rates.restDayPerShift)}/shift`}
              value={payrollConfig.restDayShifts}
              min={0}
              max={10}
              unit="shifts"
              icon={Award}
              accentClass="bg-emerald-100 text-emerald-700"
              onChange={(val) => setField('restDayShifts', val)}
            />

            <NumericStepper
              label="Public Holiday Shifts (3.0x)"
              subtitle={`(2 × ORP) + (3 × HRP × 3.0) = ${formatRM(payroll.rates.publicHolidayPerShift)}/shift`}
              value={payrollConfig.publicHolidayShifts}
              min={0}
              max={6}
              unit="shifts"
              icon={Shield}
              accentClass="bg-rose-100 text-rose-700"
              onChange={(val) => setField('publicHolidayShifts', val)}
            />
          </div>
        </section>
      </div>

      {/* Right Column: Sticky Dark-Themed Itemized Payslip Preview Card */}
      <div className="lg:col-span-5 lg:sticky lg:top-28">
        <div className="bg-slate-900 text-white rounded-2xl shadow-xl border border-slate-800 overflow-hidden">
          {/* Payslip Header */}
          <div className="px-6 py-5 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 border-b border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold tracking-tight">
                    Itemized Payslip Preview
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Malaysian Employment Act 1955 Simulation
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-semibold text-emerald-400">
                {payroll.isNovProrated ? 'Nov Prorated' : 'Full Month'}
              </span>
            </div>

            {/* Statutory Hourly Rates Reference Bar */}
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-2">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">
                  ORP / Day
                </p>
                <p className="text-xs font-bold font-mono text-slate-100 tabular-nums mt-0.5">
                  RM {payroll.rates.orp.toFixed(2)}
                </p>
              </div>
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-2">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">
                  HRP / Hr
                </p>
                <p className="text-xs font-bold font-mono text-slate-100 tabular-nums mt-0.5">
                  RM {payroll.rates.hrp.toFixed(3)}
                </p>
              </div>
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-2">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">
                  OT 1.5x / Hr
                </p>
                <p className="text-xs font-bold font-mono text-emerald-400 tabular-nums mt-0.5">
                  RM {payroll.rates.ot15x.toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          {/* Itemized Earnings */}
          <div className="px-6 py-5 space-y-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                Earnings Breakdown
              </p>
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-slate-200 font-medium">Basic Salary</span>
                    {payroll.isBasicProrated && (
                      <span className="ml-1.5 text-[11px] text-amber-400">
                        ({payroll.basicActiveDays}/{payroll.basicMonthDays}d)
                      </span>
                    )}
                  </div>
                  <span className="font-mono font-semibold tabular-nums text-white">
                    {formatRM(payroll.basicSalary)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-300">
                    Fixed Transport Allowance
                    <span className="ml-1 text-[10px] text-slate-500">
                      (non-EPF)
                    </span>
                  </span>
                  <span className="font-mono font-medium tabular-nums text-slate-200">
                    {formatRM(payroll.transportAllowance)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-slate-300">Shift Allowances</span>
                    <span className="block text-[11px] text-slate-500">
                      {isShift12
                        ? `${payroll.dayShifts}D × RM10 + ${payroll.nightShifts}N × RM15`
                        : payroll.normalShiftAllowanceEnabled
                          ? `${payroll.normalWorkDays}d × RM10`
                          : 'Not enabled'}
                    </span>
                  </div>
                  <span className="font-mono font-medium tabular-nums text-slate-200">
                    {formatRM(payroll.shiftAllowance)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-slate-300">Meal Subsidy</span>
                    <span className="block text-[11px] text-slate-500">
                      {isShift12
                        ? `${payroll.regularWorkDays} shifts × RM 8.00`
                        : `${payroll.normalWorkDays} days × RM ${payroll.normalMealRate.toFixed(2)}`}
                    </span>
                  </div>
                  <span className="font-mono font-medium tabular-nums text-slate-200">
                    {formatRM(payroll.mealSubsidy)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-sky-300 font-medium">
                      {isShift12 ? 'Mandatory Shift OT (1.5x)' : 'Voluntary OT (1.5x)'}
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      {payroll.normalOtHours} hrs @ RM {payroll.rates.ot15x.toFixed(2)}/hr
                    </span>
                  </div>
                  <span className="font-mono font-semibold tabular-nums text-sky-300">
                    {formatRM(payroll.normalOtPay)}
                  </span>
                </div>

                {payroll.restDayShifts > 0 && (
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-emerald-300 font-medium">
                        Rest Day Call-In (2.0x)
                      </span>
                      <span className="block text-[11px] text-slate-500">
                        {payroll.restDayShifts} × RM{' '}
                        {payroll.rates.restDayPerShift.toFixed(2)}
                      </span>
                    </div>
                    <span className="font-mono font-semibold tabular-nums text-emerald-300">
                      {formatRM(payroll.restDayPay)}
                    </span>
                  </div>
                )}

                {payroll.publicHolidayShifts > 0 && (
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-amber-300 font-medium">
                        Public Holiday Call-In (3.0x)
                      </span>
                      <span className="block text-[11px] text-slate-500">
                        {payroll.publicHolidayShifts} × RM{' '}
                        {payroll.rates.publicHolidayPerShift.toFixed(2)}
                      </span>
                    </div>
                    <span className="font-mono font-semibold tabular-nums text-amber-300">
                      {formatRM(payroll.publicHolidayPay)}
                    </span>
                  </div>
                )}
              </div>

              {/* Gross Earnings Row */}
              <div className="mt-4 pt-3.5 border-t border-slate-700/80 flex items-center justify-between">
                <span className="text-sm font-bold text-white">Gross Earnings</span>
                <span className="text-base font-extrabold font-mono tabular-nums text-white">
                  {formatRM(payroll.grossEarnings)}
                </span>
              </div>
            </div>

            {/* Statutory Deductions */}
            <div className="pt-4 border-t border-slate-800">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                Statutory Deductions
              </p>
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-slate-300">EPF (Employee 11%)</span>
                    <span className="block text-[11px] text-slate-500">
                      11% of {formatRM(payroll.epfEligibleWage)} eligible wages
                    </span>
                  </div>
                  <span className="font-mono font-semibold tabular-nums text-rose-400">
                    −{formatRM(payroll.epfEmployee)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-slate-300">SOCSO &amp; EIS (~0.7%)</span>
                    <span className="block text-[11px] text-slate-500">
                      Estimated statutory protection on gross
                    </span>
                  </div>
                  <span className="font-mono font-semibold tabular-nums text-rose-400">
                    −{formatRM(payroll.socsoEis)}
                  </span>
                </div>
              </div>
            </div>

            {/* Estimated Net Bank-In Highlight */}
            <div className="rounded-2xl bg-gradient-to-r from-emerald-500/20 via-emerald-500/15 to-teal-500/10 border border-emerald-500/35 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    Estimated Net Bank-In
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Total worked: {payroll.totalShiftsWorked}{' '}
                    {isShift12 ? 'shifts' : 'days'}
                  </p>
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight tabular-nums text-emerald-400">
                  {formatRM(payroll.netTakeHome)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
