import React from 'react';
import type { ProvenanceTag } from '../engine/types';

const TAG_STYLES: Record<ProvenanceTag, { label: string; cls: string }> = {
  sourced: {
    label: 'SOURCED',
    cls: 'border-sky-500/30 bg-sky-500/10 text-sky-300'
  },
  user_entered: {
    label: 'USER INPUT',
    cls: 'border-violet-500/30 bg-violet-500/10 text-violet-300'
  },
  calculated: {
    label: 'CALCULATED',
    cls: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
  },
  illustrative: {
    label: 'ILLUSTRATIVE',
    cls: 'border-amber-500/30 bg-amber-500/10 text-amber-300'
  }
};

export const ProvenanceBadge: React.FC<{ tag: ProvenanceTag; compact?: boolean }> = ({
  tag,
  compact
}) => {
  const style = TAG_STYLES[tag];
  return (
    <span
      className={`inline-flex items-center rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider ${style.cls}`}
      title={
        tag === 'sourced'
          ? 'Calibrated from verified public motorsport documentation'
          : tag === 'illustrative'
          ? 'Synthetic educational case-study benchmark (not real team confidential data)'
          : tag === 'calculated'
          ? 'Deterministically derived by the financial engine'
          : 'Operator-entered or edited value'
      }
    >
      {compact ? style.label.slice(0, 4) : style.label}
    </span>
  );
};
