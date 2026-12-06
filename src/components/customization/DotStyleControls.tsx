import { DOT_STYLE_OPTIONS } from '../../lib/customization';
import type { SupportedDotStyle } from '../../types/customization';

interface DotStyleControlsProps {
  value: SupportedDotStyle;
  onChange: (style: SupportedDotStyle) => void;
}

export function DotStyleControls({ value, onChange }: DotStyleControlsProps) {
  return (
    <div>
      <span className="block text-xs font-medium uppercase tracking-wider text-slate-500 mb-2">
        Dot Style
      </span>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="QR Dot Style">
        {DOT_STYLE_OPTIONS.map((option) => {
          const isSelected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onChange(option.value)}
              className={`rounded-lg border px-2 py-2 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                isSelected
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
