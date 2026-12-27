import React, { useRef, useState } from 'react';
import { Download, FileSpreadsheet, FileText, FileCode, Upload, BookOpen, ExternalLink } from 'lucide-react';
import type {
  CalculatedRecommendation,
  FinancialEvaluation,
  FinancialRiskItem,
  SeasonPlan
} from '../engine/types';
import { formatMoney } from '../engine/money';
import { SOURCE_REGISTRY } from '../data/sourceRegistry';
import { generatePlanCsv } from '../exports/csvExport';
import { exportPlanJson, parseImportedPlanJson } from '../storage/indexedDb';

function triggerDownload(filename: string, data: BlobPart, mimeType: string) {
  const blob = new Blob([data], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export interface ReportsWorkspaceProps {
  plan: SeasonPlan;
  evaluation: FinancialEvaluation;
  risks: FinancialRiskItem[];
  recommendations: CalculatedRecommendation[];
  onImportPlan: (plan: SeasonPlan) => void;
}

export const ReportsWorkspace: React.FC<ReportsWorkspaceProps> = ({
  plan,
  evaluation,
  risks,
  recommendations,
  onImportPlan
}) => {
  const cur = plan.baseCurrency;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);

  const safeSlug = plan.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);

  const handleExportExcel = async () => {
    try {
      setExporting('xlsx');
      const { exportPlanToXlsxBuffer } = await import('../exports/excelExport');
      const bytes = await exportPlanToXlsxBuffer(plan, evaluation, risks, recommendations);
      triggerDownload(
        `${safeSlug || 'motorsport-season-plan'}.xlsx`,
        bytes as unknown as BlobPart,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      setStatusMsg('Exported Excel (.xlsx) workbook with live cross-sheet formulas.');
    } catch (err) {
      setStatusMsg(`Excel export failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setExporting(null);
    }
  };

  const handleExportPdf = async () => {
    try {
      setExporting('pdf');
      const { exportPlanToPdfBytes } = await import('../exports/pdfExport');
      const bytes = exportPlanToPdfBytes(plan, evaluation, risks, recommendations);
      triggerDownload(
        `${safeSlug || 'motorsport-season-plan'}.pdf`,
        bytes as unknown as BlobPart,
        'application/pdf'
      );
      setStatusMsg('Exported institutional PDF financial dossier.');
    } catch (err) {
      setStatusMsg(`PDF export failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setExporting(null);
    }
  };

  const handleExportCsv = () => {
    const csv = generatePlanCsv(plan, evaluation);
    triggerDownload(`${safeSlug || 'motorsport-season-plan'}.csv`, csv, 'text/csv;charset=utf-8');
    setStatusMsg('Exported RFC-4180 CSV summary & chronological ledger.');
  };

  const handleExportJson = () => {
    const json = exportPlanJson(plan);
    triggerDownload(`${safeSlug || 'motorsport-season-plan'}.json`, json, 'application/json');
    setStatusMsg('Exported portable JSON scenario snapshot.');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseImportedPlanJson(text);
    if (parsed.ok) {
      onImportPlan(parsed.plan);
      setStatusMsg(`Imported scenario "${parsed.plan.name}" into local workspace.`);
    } else {
      setStatusMsg(`Import rejected: ${parsed.error}`);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      {/* Export Actions Bar */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-paper">
              Reporting, Formula-Driven Workbooks &amp; Scenario Portability
            </h2>
            <p className="mt-0.5 text-xs text-mist">
              Excel workbooks include editable blue assumption cells and live <code>=SUM</code>,{' '}
              <code>=MIN</code>, and running-balance formulas rather than static screenshots.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={exporting !== null}
              data-testid="export-xlsx-btn"
              className="inline-flex items-center gap-1.5 rounded-[2px] bg-paper px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-paper-2 disabled:opacity-60"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
              {exporting === 'xlsx' ? 'Generating...' : 'Export Excel (.xlsx)'}
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exporting !== null}
              data-testid="export-pdf-btn"
              className="inline-flex items-center gap-1.5 rounded-[2px] bg-signal px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-ink hover:opacity-90 disabled:opacity-60"
            >
              <FileText className="h-4 w-4" />
              {exporting === 'pdf' ? 'Generating...' : 'Export PDF Dossier'}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              data-testid="export-csv-btn"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-ink px-3 py-2 text-xs font-medium text-slate-200 hover:border-slate-500"
            >
              <Download className="h-4 w-4 text-sky-400" />
              CSV Ledger
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              data-testid="export-json-btn"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-ink px-3 py-2 text-xs font-medium text-slate-200 hover:border-slate-500"
            >
              <FileCode className="h-4 w-4 text-violet-400" />
              Save JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-ink px-3 py-2 text-xs font-medium text-slate-200 hover:border-amber-500/50"
            >
              <Upload className="h-4 w-4 text-amber-400" />
              Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJson}
              className="hidden"
            />
          </div>
        </div>
        {statusMsg && (
          <div className="mt-3 rounded border border-emerald-500/30 bg-emerald-950/20 px-3 py-2 text-xs text-emerald-200">
            {statusMsg}
          </div>
        )}
      </section>

      {/* Executive Dossier On-Screen Preview */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-amber-400">
              {plan.templateBadge}
            </span>
            <h3 className="font-display text-base font-semibold text-slate-100">
              Executive Financial Report Preview — {plan.name}
            </h3>
          </div>
          <span className="font-mono text-xs text-slate-400">
            Base: {cur} • As Of {plan.assumptions.asOfDate}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded border border-line bg-ink p-3">
            <div className="text-[10px] uppercase text-slate-500">Total Budget (OpEx+CapEx)</div>
            <div className="mt-1 font-mono-num text-sm font-semibold text-slate-100">
              {formatMoney(evaluation.totalSeasonBudgetMinor, cur)}
            </div>
          </div>
          <div className="rounded border border-line bg-ink p-3">
            <div className="text-[10px] uppercase text-slate-500">Operating Profit (P&amp;L)</div>
            <div className={`mt-1 font-mono-num text-sm font-semibold ${evaluation.operatingProfitMinor >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {formatMoney(evaluation.operatingProfitMinor, cur, { showSign: true })}
            </div>
          </div>
          <div className="rounded border border-line bg-ink p-3">
            <div className="text-[10px] uppercase text-slate-500">Min Mid-Season Cash</div>
            <div className={`mt-1 font-mono-num text-sm font-semibold ${evaluation.minimumCashBalanceMinor < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {formatMoney(evaluation.minimumCashBalanceMinor, cur)} ({evaluation.minimumCashDate})
            </div>
          </div>
          <div className="rounded border border-line bg-ink p-3">
            <div className="text-[10px] uppercase text-slate-500">Season-End Closing Cash</div>
            <div className="mt-1 font-mono-num text-sm font-semibold text-sky-300">
              {formatMoney(evaluation.projectedSeasonEndCashMinor, cur)}
            </div>
          </div>
        </div>

        {/* FX & Assumptions Box */}
        <div className="rounded border border-line bg-ink p-3 text-xs text-slate-300">
          <strong className="text-slate-100">FX Assumptions ({plan.fxLastUpdated}):</strong>{' '}
          1 INR = {plan.fxRatesToBase.INR} {cur} • 1 USD = {plan.fxRatesToBase.USD} {cur} • 1 GBP ={' '}
          {plan.fxRatesToBase.GBP} {cur} • 1 EUR = {plan.fxRatesToBase.EUR} {cur}.{' '}
          <span className="text-slate-400">
            Limitations: Mid-market reference rates exclude bank remittance spreads (0.5%–2.5%) and local GST/VAT reclaims.
          </span>
        </div>
      </section>

      {/* Credible Public Source Registry */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4">
        <div className="mb-3 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-sky-400" />
          <h3 className="font-display text-sm font-semibold text-slate-100">
            Verified Public Motorsport Source Registry ({SOURCE_REGISTRY.length} Sources)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line text-[10px] uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-2">Source</th>
                <th className="py-2 pr-2">Date</th>
                <th className="py-2 pr-2">Categories</th>
                <th className="py-2 pr-2">Key Benchmarked Figures</th>
                <th className="py-2">Limitations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {SOURCE_REGISTRY.map((src) => (
                <tr key={src.id} className="align-top hover:bg-slate-800/30">
                  <td className="py-2 pr-2">
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-sky-300 hover:underline"
                    >
                      {src.title}
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                    <div className="text-[11px] text-slate-400">
                      {src.publisher} ({src.currencies.join(', ')})
                    </div>
                  </td>
                  <td className="py-2 pr-2 font-mono-num text-[11px] text-slate-400 whitespace-nowrap">
                    {src.publicationDate}
                  </td>
                  <td className="py-2 pr-2 text-[11px] text-slate-300">
                    {src.categories.join(', ')}
                  </td>
                  <td className="py-2 pr-2 text-[11px] text-slate-300 max-w-xs">{src.keyFigures}</td>
                  <td className="py-2 text-[11px] text-slate-400 max-w-xs">{src.limitations}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
