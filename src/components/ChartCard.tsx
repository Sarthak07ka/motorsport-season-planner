import React from 'react';
import { Info } from 'lucide-react';

export interface ChartCardProps {
  title: string;
  questionAnswered: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  footerNote?: string;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  questionAnswered,
  rightSlot,
  children,
  footerNote
}) => {
  return (
    <section className="rounded-[2px] border border-line bg-ink-2 p-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-paper">{title}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-mist">
            <Info className="h-3.5 w-3.5 shrink-0 text-amber-400/80" />
            <span>{questionAnswered}</span>
          </p>
        </div>
        {rightSlot && <div className="flex items-center gap-2">{rightSlot}</div>}
      </div>
      <div className="w-full">{children}</div>
      {footerNote && (
        <div className="mt-2.5 border-t border-line pt-2 text-[11px] text-slate-500">
          {footerNote}
        </div>
      )}
    </section>
  );
};
