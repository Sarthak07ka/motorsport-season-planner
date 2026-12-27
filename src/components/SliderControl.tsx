import React from 'react';
import { RotateCcw } from 'lucide-react';

export interface SliderControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  formatValue?: (val: number) => string;
  hint?: string;
  onChange: (val: number) => void;
}

export const SliderControl: React.FC<SliderControlProps> = ({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  defaultValue,
  formatValue = (v) => String(v),
  hint,
  onChange
}) => {
  const rangeRef = React.useRef<HTMLInputElement>(null);
  const isModified = defaultValue !== undefined && value !== defaultValue;
  const pct = Math.max(0, Math.min(100, ((value - min) / Math.max(1, max - min)) * 100));

  return (
    <div className="rounded-[2px] border border-line bg-ink px-3 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-slate-200">
          {label}
        </label>
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`font-mono-num whitespace-nowrap rounded-[2px] px-1.5 py-0.5 text-[11px] font-semibold ${
              isModified
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                : 'bg-slate-800/90 text-slate-200'
            }`}
          >
            {formatValue(value)}
          </span>
          {defaultValue !== undefined && (
            <button
              type="button"
              onClick={() => {
                onChange(defaultValue);
                rangeRef.current?.focus();
              }}
              disabled={!isModified}
              aria-label={`Reset ${label} to ${formatValue(defaultValue)}`}
              title={`Reset to ${formatValue(defaultValue)}`}
              className="grid size-11 place-items-center rounded-[2px] text-mist hover:bg-paper/10 hover:text-paper disabled:invisible"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      <input
        ref={rangeRef}
        id={id}
        aria-valuetext={formatValue(value)}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ '--slider-fill': `${pct}%` } as React.CSSProperties}
        className="telemetry-slider block w-full"
      />

      <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-mono text-mist">
        <span className="shrink-0">{formatValue(min)}</span>
        <span className="shrink-0">{formatValue(max)}</span>
      </div>
      {hint && <div className="mt-0.5 text-[10px] text-mist">{hint}</div>}
    </div>
  );
};
