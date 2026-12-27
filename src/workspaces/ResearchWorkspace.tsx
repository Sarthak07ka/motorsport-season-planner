import React, { useMemo, useState } from 'react';
import { BookOpen, ExternalLink, Search, ShieldCheck, AlertOctagon } from 'lucide-react';
import { CHAMPIONSHIP_BENCHMARKS, SOURCE_REGISTRY } from '../data/sourceRegistry';
import { ProvenanceBadge } from '../components/ProvenanceBadge';

type SourceFilter =
  | 'All'
  | 'Regulatory PDF'
  | 'Statutory Filing'
  | 'Policy Document'
  | 'Peer-Reviewed Paper'
  | 'Industry Benchmark';

const SOURCE_FILTERS: SourceFilter[] = [
  'All',
  'Regulatory PDF',
  'Statutory Filing',
  'Policy Document',
  'Peer-Reviewed Paper',
  'Industry Benchmark'
];

export const ResearchWorkspace: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('All');

  const filteredSources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SOURCE_REGISTRY.filter((entry) => {
      if (sourceFilter !== 'All' && entry.sourceType !== sourceFilter) return false;
      if (!q) return true;
      return (
        entry.id.toLowerCase().includes(q) ||
        entry.title.toLowerCase().includes(q) ||
        entry.publisher.toLowerCase().includes(q) ||
        entry.keyFigures.toLowerCase().includes(q) ||
        entry.categories.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, sourceFilter]);

  return (
    <div className="space-y-6">
      {/* Research Synthesis Header */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-signal" />
            <h2 className="font-display text-lg font-semibold text-paper">
              Primary Regulatory Matrix, Quantitative Methodology &amp; Citation Registry
            </h2>
          </div>
          <ProvenanceBadge tag="sourced" />
        </div>
        <p className="text-xs leading-relaxed text-mist max-w-4xl">
          Every cost cap, tyre allocation lock, claims cap, and stochastic risk estimator in this
          workstation traces to verified 2025–2026 FIA/SRO/WSC regulations, UK Companies House FY2025
          team statutory filings, track insurance conditions, and peer-reviewed operations research
          literature. Synthetic case studies are tagged separately as <span className="font-mono text-paper">ILLUSTRATIVE</span>.
        </p>

        {/* Critical Methodology Distinction: Rejected vs Adopted */}
        <div className="grid grid-cols-1 gap-3 pt-1 lg:grid-cols-3">
          <div className="rounded-[2px] border border-rose-500/30 bg-ink p-3 space-y-1">
            <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase text-rose-300">
              <AlertOctagon className="h-3.5 w-3.5" />
              Why Altman Z-Score &amp; Baumol EOQ Are Rejected
            </div>
            <p className="text-xs text-mist leading-relaxed">
              Altman (1968) Z-Score and Ohlson O-Score require public equity capitalisation (X4) and
              heavy owned asset ratios unavailable in leased-chassis private motorsport SPVs. Baumol
              (1952) assumes uniform continuous cash burn, missing discrete 10-day tyre &amp; entry cliffs.
            </p>
          </div>
          <div className="rounded-[2px] border border-emerald-500/30 bg-ink p-3 space-y-1">
            <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Correlated Iman-Conover + Coherent CVaR95
            </div>
            <p className="text-xs text-mist leading-relaxed">
              Implements Richards &amp; Laughlin (1980) working-capital lag on a daily dated ledger,
              paired with Iman-Conover (1982) Cholesky rank correlation, Gullwing 50% labour-capped
              insurance reimbursement lag (SRC-09), and coherent CVaR95 + 95% Wilson bounds (SRC-10/13).
            </p>
          </div>
          <div className="rounded-[2px] border border-sky-500/30 bg-ink p-3 space-y-1">
            <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase text-sky-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Exact Bertsimas-Sim (2004) &amp; Rhoades HHI
            </div>
            <p className="text-xs text-mist leading-relaxed">
              Tab <span className="font-mono text-paper">10 / Robust MILP</span> protects calendars
              against any Γ simultaneous cost shocks via exact branch-and-bound (`SRC-11`). Revenue
              intelligence tracks Rhoades (1993) counterparty HHI on a 0–10,000 scale (`SRC-15`).
            </p>
          </div>
        </div>
      </section>

      {/* 10-Series Verified 2026 Regulatory Benchmark Matrix */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-paper">
              10-Series Verified 2026 Motorsport Economic &amp; Regulatory Benchmark Matrix
            </h3>
            <p className="text-xs text-mist">
              Cross-category comparison of chassis/cost caps, tyre allocation rules, test bans, and track insurance norms.
            </p>
          </div>
          <span className="font-mono text-[11px] text-mist">
            {CHAMPIONSHIP_BENCHMARKS.length} Verified Categories
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line text-[11px] uppercase text-mist">
              <tr>
                <th className="py-2 pr-3">Championship</th>
                <th className="py-2 pr-3">Body</th>
                <th className="py-2 pr-3">Season Budget / Cap Benchmark</th>
                <th className="py-2 pr-3">Entry Fee Rule</th>
                <th className="py-2 pr-3">Tyre Allocation Cap</th>
                <th className="py-2 pr-3">Testing &amp; Insurance Standard</th>
                <th className="py-2">Sources</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {CHAMPIONSHIP_BENCHMARKS.map((row) => (
                <tr key={row.id} className="align-top text-slate-200">
                  <td className="py-2.5 pr-3 font-medium text-paper">
                    <div>{row.name}</div>
                    <div className="font-mono text-[10px] text-mist">{row.category} · {row.currency}</div>
                  </td>
                  <td className="py-2.5 pr-3 text-mist">{row.organizer}</td>
                  <td className="py-2.5 pr-3 font-mono-num text-[11px] text-amber-200">
                    {row.seasonBudgetRange}
                  </td>
                  <td className="py-2.5 pr-3 text-[11px]">{row.entryFeeBenchmark}</td>
                  <td className="py-2.5 pr-3 text-[11px] text-slate-300">{row.tyreAllocationRule}</td>
                  <td className="py-2.5 pr-3 text-[11px] text-mist">
                    <div>{row.testingRestriction}</div>
                    <div className="mt-0.5 text-emerald-300/90">{row.insuranceStandard}</div>
                  </td>
                  <td className="py-2.5 font-mono text-[10px] text-signal">
                    {row.sourceIds.join(', ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Primary Source Registry with Filtering */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-semibold text-paper">
              Primary Evidence &amp; Literature Registry ({filteredSources.length} / {SOURCE_REGISTRY.length})
            </h3>
            <p className="text-xs text-mist">
              Every figure cites primary documentation alongside explicit scope limitations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-mist" />
              <input
                type="search"
                aria-label="Filter source registry"
                placeholder="Search SRC-01, FIA, CVaR..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="min-h-9 rounded-[2px] border border-slate-700 bg-ink pl-8 pr-3 text-xs text-paper placeholder:text-mist/70 focus-visible:outline-paper"
              />
            </div>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Source type filter">
          {SOURCE_FILTERS.map((filter) => {
            const active = sourceFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                onClick={() => setSourceFilter(filter)}
                className={`rounded-[2px] border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'border-signal bg-signal text-paper'
                    : 'border-line bg-ink text-mist hover:text-paper'
                }`}
              >
                {filter}
              </button>
            );
          })}
        </div>

        {/* Registry Cards */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredSources.map((src) => (
            <article
              key={src.id}
              className="rounded-[2px] border border-line bg-ink p-3 space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] font-semibold text-signal">
                      {src.id}
                    </span>
                    {src.sourceType && (
                      <span className="rounded-[2px] border border-slate-700 bg-ink-2 px-1.5 py-0.5 font-mono text-[10px] text-mist">
                        {src.sourceType}
                      </span>
                    )}
                    <span className="font-mono text-[10px] text-mist">{src.publicationDate}</span>
                  </div>
                  <h4 className="text-xs font-semibold text-paper">{src.title}</h4>
                  <div className="text-[11px] text-mist">{src.publisher}</div>
                </div>
                <a
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open external source ${src.id}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-[2px] border border-slate-700 px-2 py-1 text-[10px] font-mono text-mist hover:border-paper hover:text-paper"
                >
                  <span>Source</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <p className="text-[11px] text-slate-200 leading-relaxed">{src.keyFigures}</p>
              <p className="text-[10px] text-amber-300/80 leading-relaxed">
                <strong>Limitation:</strong> {src.limitations}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
