import React from 'react';

export const SliderField: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step = 0.01, unit = '', onChange }) => {
  const display =
    step >= 1 ? Math.round(value).toString() : value.toFixed(step < 0.05 ? 2 : 1);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-slate-300 font-medium">{label}</span>
        <span className="font-mono-num text-amber-300/90 bg-white/[0.04] px-1.5 py-0.5 rounded border border-white/[0.06]">
          {display}
          {unit}
        </span>
      </div>
      <input
        type="range"
        className="studio-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
};

export const ToggleSwitch: React.FC<{
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = ({ label, description, checked, onChange }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className="w-full flex items-center justify-between gap-3 rounded-lg bg-white/[0.03] hover:bg-white/[0.05] border border-white/[0.06] px-3 py-2 text-right transition-colors cursor-pointer"
  >
    <div className="min-w-0">
      <div className="text-xs font-semibold text-slate-100">{label}</div>
      {description && (
        <div className="text-[10px] text-slate-400 mt-0.5 truncate">{description}</div>
      )}
    </div>
    <div
      className={`relative shrink-0 w-9 h-5 rounded-full transition-colors ${
        checked ? 'bg-amber-500' : 'bg-white/15'
      }`}
    >
      <span
        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
          checked ? 'right-0.5' : 'right-4.5'
        }`}
      />
    </div>
  </button>
);

export const STUDIO_SWATCHES = [
  '#ffd166',
  '#f59e0b',
  '#ef4444',
  '#ec4899',
  '#a855f7',
  '#3b82f6',
  '#06b6d4',
  '#10b981',
  '#f8fafc',
  '#181a24',
];

export const ColorField: React.FC<{
  label: string;
  value: string;
  onChange: (hex: string) => void;
  showSwatches?: boolean;
}> = ({ label, value, onChange, showSwatches = true }) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] font-medium text-slate-300">{label}</span>
      <label className="flex items-center gap-1.5 rounded-md bg-white/[0.04] border border-white/10 px-2 py-1 cursor-pointer hover:border-amber-400/50 transition-colors">
        <span
          className="h-3.5 w-3.5 rounded-sm border border-white/25"
          style={{ backgroundColor: value }}
        />
        <span className="font-mono-num text-[10px] uppercase text-slate-300">{value}</span>
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="sr-only"
        />
      </label>
    </div>
    {showSwatches && (
      <div className="grid grid-cols-10 gap-1">
        {STUDIO_SWATCHES.map((hex) => (
          <button
            key={hex}
            type="button"
            title={hex}
            onClick={() => onChange(hex)}
            className={`h-4.5 rounded-sm border transition-transform hover:scale-110 cursor-pointer ${
              value.toLowerCase() === hex.toLowerCase()
                ? 'border-amber-300 ring-1 ring-amber-400/80 scale-105'
                : 'border-white/15'
            }`}
            style={{ backgroundColor: hex }}
          />
        ))}
      </div>
    )}
  </div>
);

export const ProBadge: React.FC<{
  unlocked?: boolean;
  size?: 'xs' | 'sm';
  className?: string;
}> = ({ unlocked = false, size = 'xs', className = '' }) => {
  if (unlocked) return null;
  return (
    <span
      className={`pro-badge-red inline-flex items-center justify-center font-mono-num font-black uppercase tracking-wider bg-gradient-to-r from-red-600 to-rose-600 text-white border border-red-400/60 shadow-[0_0_10px_rgba(239,68,68,0.45)] rounded ${
        size === 'xs' ? 'text-[8.5px] px-1.5 py-[1px] leading-tight' : 'text-[10px] px-2 py-0.5 leading-tight'
      } ${className}`}
    >
      PRO
    </span>
  );
};

export const SectionCard: React.FC<{
  title: string;
  badge?: string;
  isProBadge?: boolean;
  proUnlocked?: boolean;
  children: React.ReactNode;
}> = ({ title, badge, isProBadge = false, proUnlocked = false, children }) => (
  <div className="studio-card rounded-xl border p-3 space-y-3 transition-colors">
    <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] pb-2">
      <h4 className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
        <span>{title}</span>
        {isProBadge && <ProBadge unlocked={proUnlocked} />}
      </h4>
      {badge && (
        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/25 shrink-0">
          {badge}
        </span>
      )}
    </div>
    {children}
  </div>
);
