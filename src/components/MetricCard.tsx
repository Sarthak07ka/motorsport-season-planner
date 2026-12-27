import React, { useState } from 'react';
import { HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';
import type { ProvenanceTag } from '../engine/types';
import { ProvenanceBadge } from './ProvenanceBadge';

export interface MetricCardProps {
  label: string;
  value: string;
  sublabel?: string;
  tone?: 'default' | 'positive' | 'negative' | 'warning' | 'info';
  meaning: string;
  formula: string;
  provenance?: ProvenanceTag;
  testId?: string;
  featured?: boolean;
}

const TONE_VALUE_CLS: Record<NonNullable<MetricCardProps['tone']>, string> = {
  default: 'text-paper',
  positive: 'text-emerald-400',
  negative: 'text-signal',
  warning: 'text-amber-300',
  info: 'text-sky-300'
};

const TONE_BORDER_CLS: Record<NonNullable<MetricCardProps['tone']>, string> = {
  default: 'border-line',
  positive: 'border-emerald-500/25',
  negative: 'border-rose-500/40',
  warning: 'border-amber-500/35',
  info: 'border-sky-500/25'
};

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  sublabel,
  tone = 'default',
  meaning,
  formula,
  provenance = 'calculated',
  testId,
  featured = false
}) => {
  const detailsId = React.useId();
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      data-testid={testId}
      className={`rounded-[2px] border bg-ink-2 p-3.5 transition-colors ${TONE_BORDER_CLS[tone]}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-mist">
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          <ProvenanceBadge tag={provenance} compact />
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-controls={detailsId}
            aria-label={`Explain ${label}`}
            title={`${meaning} | Formula: ${formula}`}
            className="inline-flex items-center gap-0.5 min-h-11 min-w-11 justify-center sm:min-h-7 sm:min-w-7 rounded-[2px] text-slate-500 hover:bg-slate-800 hover:text-slate-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        </div>
      </div>

      <div className={`mt-1.5 font-mono-num ${featured ? 'text-2xl' : 'text-xl'} font-semibold leading-tight ${TONE_VALUE_CLS[tone]}`}>
        {value}
      </div>

      {sublabel && <div className="mt-1 text-xs text-mist leading-snug">{sublabel}</div>}

      {expanded && (
        <div id={detailsId} className="mt-2.5 rounded-[2px] border border-line bg-ink p-2.5 text-[11px] leading-relaxed text-slate-300">
          <p>
            <span className="font-semibold text-slate-200">Meaning:</span> {meaning}
          </p>
          <p className="mt-1 font-mono text-[10px] text-amber-300/90">
            <span className="font-semibold text-mist">Formula:</span> {formula}
          </p>
        </div>
      )}
    </div>
  );
};
