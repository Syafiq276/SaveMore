import { useMemo, useRef, useState } from 'react';
import {
  FileUp,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ClipboardPaste,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  Lock,
  Eye,
} from 'lucide-react';
import {
  LIVING_CATEGORIES,
  PAYMENT_METHODS,
  SAVINGS_CATEGORIES,
} from '../data/defaults.js';
import {
  parseBankStatementAuto,
  parsePDFStatementFile,
} from '../utils/statementParser.js';
import { formatRM, formatShortDate } from '../utils/formatters.js';

const DEMO_STATEMENT_CSV = `Date,Description,Debit,Credit
2026-12-01,DUITNOW TRANSFER - ROOM RENTAL SEWA,450.00,
2026-12-02,PETRONAS SETEL RON95,45.00,
2026-12-03,99 SPEEDMART GROCERIES,62.40,
2026-12-04,CELCOMDIGI POSTPAID FPX,55.00,
2026-12-05,ASNB MYASNB ASB TOPUP,350.00,
2026-12-05,ZUS COFFEE MYDEBIT,14.90,
2026-12-06,SALARY PAYROLL CREDIT QC TECH,,2850.00`;

export default function BankStatementImporter({
  existingExpenses,
  onImportParsed,
}) {
  const fileRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [inputTab, setInputTab] = useState('upload');
  const [pastedText, setPastedText] = useState('');
  const [parsedRows, setParsedRows] = useState([]);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Password-protected PDF support (common for Bank Islam / Maybank / CIMB)
  const [pendingPdfFile, setPendingPdfFile] = useState(null);
  const [pdfPassword, setPdfPassword] = useState('');
  const [extractedPreview, setExtractedPreview] = useState('');
  const [showExtracted, setShowExtracted] = useState(false);

  const summary = useMemo(() => {
    let selectedExpensesCount = 0;
    let selectedExpensesTotal = 0;
    let selectedIncomeCount = 0;
    let selectedIncomeTotal = 0;
    let duplicatesCount = 0;

    for (const row of parsedRows) {
      if (row.isDuplicate) duplicatesCount += 1;
      if (!row.selected) continue;
      if (row.flow === 'income') {
        selectedIncomeCount += 1;
        selectedIncomeTotal += row.amount;
      } else {
        selectedExpensesCount += 1;
        selectedExpensesTotal += row.amount;
      }
    }
    return {
      selectedExpensesCount,
      selectedExpensesTotal,
      selectedIncomeCount,
      selectedIncomeTotal,
      duplicatesCount,
    };
  }, [parsedRows]);

  const runParse = (rawText, sourceLabel) => {
    setErrorMessage('');
    const results = parseBankStatementAuto(rawText, existingExpenses);
    setParsedRows(results);
    if (results.length === 0) {
      setErrorMessage(
        `No transactions detected from ${sourceLabel}. Check the date & amount format or paste the extracted lines in the Paste Statement Text tab.`
      );
      setStatusMessage('');
    } else {
      setStatusMessage(
        `Parsed ${results.length} transactions from ${sourceLabel}. Review & adjust slots below before importing.`
      );
    }
  };

  const processPdfFile = async (file, password = '') => {
    setBusy(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const { transactions, rawText, pageCount } = await parsePDFStatementFile(
        file,
        existingExpenses,
        password
      );
      setPendingPdfFile(null);
      setPdfPassword('');
      setExtractedPreview(rawText);
      setParsedRows(transactions);

      if (transactions.length === 0) {
        setErrorMessage(
          `Read ${pageCount} PDF page(s) from "${file.name}" but could not match transaction rows automatically. Click "View Extracted Text" below to inspect or copy it into the Paste tab.`
        );
      } else {
        setStatusMessage(
          `Parsed ${transactions.length} transactions across ${pageCount} PDF page(s) from "${file.name}". Review & adjust slots below before importing.`
        );
      }
    } catch (err) {
      if (err?.code === 'PASSWORD_REQUIRED') {
        setPendingPdfFile(file);
        setErrorMessage(err.message);
      } else {
        setErrorMessage(
          err?.message ||
            `Could not parse "${file.name}". Try exporting as CSV or copy-pasting the text into the Paste Statement Text tab.`
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setPendingPdfFile(null);
    setPdfPassword('');
    setExtractedPreview('');
    setShowExtracted(false);

    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith('.pdf')) {
      await processPdfFile(file, '');
      return;
    }

    setBusy(true);
    try {
      const text = await file.text();
      runParse(text, file.name);
    } catch (err) {
      setErrorMessage(err?.message || 'Could not read the uploaded statement file.');
    } finally {
      setBusy(false);
    }
  };

  const handleUnlockPdf = async (e) => {
    e.preventDefault();
    if (!pendingPdfFile || !pdfPassword) return;
    await processPdfFile(pendingPdfFile, pdfPassword);
  };

  const handleRowChange = (id, patch) => {
    setParsedRows((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const next = { ...row, ...patch };
        if (patch.category === 'salary_income' || patch.category === 'other_income') {
          next.flow = 'income';
        } else if (patch.category) {
          next.flow = 'expense';
        }
        return next;
      })
    );
  };

  const handleToggleAll = (checked) => {
    setParsedRows((prev) => prev.map((r) => ({ ...r, selected: checked })));
  };

  const handleConfirmImport = () => {
    const chosen = parsedRows.filter((r) => r.selected);
    if (chosen.length === 0) return;

    const expenseEntries = chosen
      .filter((r) => r.flow === 'expense')
      .map((r) => ({
        date: r.date,
        category: r.category,
        description: r.description,
        paymentMethod: r.paymentMethod,
        amount: r.amount,
      }));

    const incomeEntries = chosen
      .filter((r) => r.flow === 'income')
      .map((r) => ({
        date: r.date,
        category: r.category,
        description: r.description,
        paymentMethod: r.paymentMethod,
        amount: r.amount,
      }));

    onImportParsed({ expenses: expenseEntries, incomes: incomeEntries });
    setParsedRows([]);
    setPastedText('');
    setStatusMessage('');
    setExtractedPreview('');
    setShowExtracted(false);
    setIsOpen(false);
  };

  return (
    <section className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden">
      {/* Header Toggle Bar */}
      <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-slate-900 via-slate-900 to-slate-800 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400 shrink-0">
            <FileUp className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold">
              Smart Bank Statement Importer (MY Banks &amp; eWallets)
            </h2>
            <p className="text-xs text-slate-400">
              Upload Bank Islam / Maybank / CIMB / RHB PDF or CSV, or paste text
              — auto-sorts Incomes, Spendings &amp; Savings locally
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shadow-sm transition cursor-pointer self-start sm:self-auto"
        >
          {isOpen ? (
            <>
              <X className="w-3.5 h-3.5" /> Close Importer
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" /> Upload / Parse Statement
            </>
          )}
        </button>
      </div>

      {isOpen && (
        <div className="p-5 sm:p-6 space-y-5">
          {/* Input Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setInputTab('upload')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  inputTab === 'upload'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Upload PDF / CSV / TXT
              </button>
              <button
                type="button"
                onClick={() => setInputTab('paste')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  inputTab === 'paste'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                Paste Statement Text
              </button>
            </div>

            <div className="flex items-center gap-3">
              {extractedPreview && (
                <button
                  type="button"
                  onClick={() => setShowExtracted((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  {showExtracted ? 'Hide Extracted Text' : 'View Extracted Text'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setInputTab('paste');
                  setPastedText(DEMO_STATEMENT_CSV);
                  runParse(DEMO_STATEMENT_CSV, 'Sample Malaysian Bank Statement');
                }}
                className="text-xs font-semibold text-sky-700 hover:text-sky-900 underline underline-offset-2 cursor-pointer"
              >
                Try Sample MY Bank CSV
              </button>
            </div>
          </div>

          {inputTab === 'upload' ? (
            <div
              onClick={() => fileRef.current?.click()}
              className="border-2 border-dashed border-slate-300 hover:border-slate-900 rounded-2xl p-6 sm:p-8 text-center bg-slate-50/70 hover:bg-slate-50 transition cursor-pointer"
            >
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.csv,.tsv,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-2xl bg-slate-900 text-emerald-400 flex items-center justify-center mx-auto mb-3">
                <FileUp className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-900">
                {busy
                  ? 'Parsing statement with PDF.js...'
                  : 'Click to upload Bank Islam, Maybank, CIMB, Public Bank, RHB, or TnG e-Statement'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Supports native <strong>.PDF</strong> (including password-protected
                e-Statements), <strong>.CSV</strong> &amp; <strong>.TXT</strong> •
                100% private in your browser
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <textarea
                rows={6}
                placeholder={`Paste CSV or copied lines from your Bank Islam/Maybank/CIMB/TnG PDF statement here...\nExample:\n05/12/2026 PETRONAS SETEL RON95 45.00 DR\n06/12/2026 SALARY PAYROLL CREDIT 2,850.00 CR`}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                className="w-full p-3.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-slate-900 text-xs font-mono outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => runParse(pastedText, 'Pasted Statement')}
                  disabled={!pastedText.trim()}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold transition cursor-pointer"
                >
                  Parse Transactions
                </button>
              </div>
            </div>
          )}

          {/* Password Prompt for Password-Protected Bank PDFs */}
          {pendingPdfFile && (
            <form
              onSubmit={handleUnlockPdf}
              className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center gap-3"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-amber-950 shrink-0">
                <Lock className="w-4 h-4 text-amber-600" />
                Unlock &ldquo;{pendingPdfFile.name}&rdquo;:
              </div>
              <input
                type="password"
                placeholder="Enter PDF password (e.g. IC / DDMMYYYY)"
                value={pdfPassword}
                onChange={(e) => setPdfPassword(e.target.value)}
                autoFocus
                className="flex-1 px-3 py-2 rounded-lg border border-amber-300 bg-white text-xs outline-none focus:border-slate-900"
              />
              <button
                type="submit"
                disabled={busy || !pdfPassword}
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold transition cursor-pointer shrink-0"
              >
                {busy ? 'Unlocking...' : 'Unlock & Parse'}
              </button>
            </form>
          )}

          {/* Feedback Alerts */}
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {statusMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Optional Extracted Text Debug Viewer */}
          {showExtracted && extractedPreview && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                <span>Raw text extracted from PDF:</span>
                <button
                  type="button"
                  onClick={() => {
                    setInputTab('paste');
                    setPastedText(extractedPreview);
                  }}
                  className="text-sky-700 hover:underline cursor-pointer"
                >
                  Copy to Paste Editor
                </button>
              </div>
              <pre className="p-3 rounded-xl bg-slate-950 text-slate-200 text-[11px] font-mono max-h-48 overflow-auto whitespace-pre-wrap">
                {extractedPreview}
              </pre>
            </div>
          )}

          {/* Parsed Transactions Preview & Slot Assignment Table */}
          {parsedRows.length > 0 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-900 text-white flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <ArrowUpRight className="w-4 h-4 text-rose-400" />
                    Selected Spendings ({summary.selectedExpensesCount})
                  </span>
                  <span className="font-mono font-extrabold tabular-nums">
                    {formatRM(summary.selectedExpensesTotal)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-emerald-800 font-semibold">
                    <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                    Selected Incomes ({summary.selectedIncomeCount})
                  </span>
                  <span className="font-mono font-extrabold text-emerald-700 tabular-nums">
                    +{formatRM(summary.selectedIncomeTotal)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="text-slate-600 font-medium">
                    Duplicate Check
                  </span>
                  <span className="font-bold text-slate-800 tabular-nums">
                    {summary.duplicatesCount} auto-unchecked
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto max-h-80 overflow-y-auto rounded-xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-100 z-10 border-b border-slate-200">
                    <tr className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      <th className="py-2.5 px-3">
                        <input
                          type="checkbox"
                          aria-label="Select all parsed transactions"
                          checked={parsedRows.every((r) => r.selected)}
                          onChange={(e) => handleToggleAll(e.target.checked)}
                          className="accent-slate-900 cursor-pointer"
                        />
                      </th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Description</th>
                      <th className="py-2.5 px-3">Dedicated Slot</th>
                      <th className="py-2.5 px-3">Payment Method</th>
                      <th className="py-2.5 px-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedRows.map((row) => (
                      <tr
                        key={row.id}
                        className={`${
                          row.selected ? 'bg-white' : 'bg-slate-50/70 opacity-60'
                        }`}
                      >
                        <td className="py-2.5 px-3">
                          <input
                            type="checkbox"
                            checked={row.selected}
                            onChange={(e) =>
                              handleRowChange(row.id, {
                                selected: e.target.checked,
                              })
                            }
                            className="accent-slate-900 cursor-pointer"
                          />
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-slate-600">
                          {formatShortDate(row.date)}
                        </td>
                        <td className="py-2.5 px-3 min-w-[180px]">
                          <span className="font-semibold text-slate-900">
                            {row.description}
                          </span>
                          {row.isDuplicate && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                              Duplicate?
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <select
                            value={row.category}
                            onChange={(e) =>
                              handleRowChange(row.id, {
                                category: e.target.value,
                              })
                            }
                            className={`px-2 py-1 rounded-lg border text-xs font-semibold outline-none cursor-pointer ${
                              row.flow === 'income'
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                : 'bg-slate-50 border-slate-200 text-slate-800'
                            }`}
                          >
                            <optgroup label="Income / Credits">
                              <option value="salary_income">
                                Income — Salary / Payroll
                              </option>
                              <option value="other_income">
                                Income — Dividend / Other
                              </option>
                            </optgroup>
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
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <select
                            value={row.paymentMethod}
                            onChange={(e) =>
                              handleRowChange(row.id, {
                                paymentMethod: e.target.value,
                              })
                            }
                            className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 outline-none cursor-pointer"
                          >
                            {PAYMENT_METHODS.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                            row.flow === 'income'
                              ? 'text-emerald-700'
                              : 'text-slate-900'
                          }`}
                        >
                          {row.flow === 'income' ? '+' : '−'}
                          {formatRM(row.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setParsedRows([]);
                    setStatusMessage('');
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer self-start"
                >
                  Clear Preview
                </button>
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  disabled={
                    summary.selectedExpensesCount + summary.selectedIncomeCount === 0
                  }
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Import {summary.selectedExpensesCount} Spendings &amp;{' '}
                  {summary.selectedIncomeCount} Incomes
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
