import React from 'react';
import { FolderOpen } from 'lucide-react';

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="flex flex-col items-center justify-center rounded-[2px] border border-dashed border-line bg-ink px-6 py-10 text-center">
    <FolderOpen className="h-8 w-8 text-slate-500" />
    <h4 className="mt-3 text-sm font-semibold text-slate-200">{title}</h4>
    <p className="mt-1 max-w-md text-xs text-mist">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 rounded-[2px] bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
      >
        {actionLabel}
      </button>
    )}
  </div>
);
