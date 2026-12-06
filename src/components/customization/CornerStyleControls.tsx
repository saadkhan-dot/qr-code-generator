import { CORNER_DOT_OPTIONS, CORNER_SQUARE_OPTIONS } from '../../lib/customization';
import type { SupportedCornerDotStyle, SupportedCornerSquareStyle } from '../../types/customization';

interface CornerStyleControlsProps {
  cornerSquareStyle: SupportedCornerSquareStyle;
  cornerDotStyle: SupportedCornerDotStyle;
  onCornerSquareChange: (style: SupportedCornerSquareStyle) => void;
  onCornerDotChange: (style: SupportedCornerDotStyle) => void;
}

export function CornerStyleControls({
  cornerSquareStyle,
  cornerDotStyle,
  onCornerSquareChange,
  onCornerDotChange,
}: CornerStyleControlsProps) {
  return (
    <div className="space-y-4">
      <div>
        <span className="block text-xs font-medium uppercase tracking-wider text-slate-500 mb-2">
          Corner Frame
        </span>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Corner Frame Style">
          {CORNER_SQUARE_OPTIONS.map((option) => {
            const isSelected = cornerSquareStyle === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onCornerSquareChange(option.value)}
                className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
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

      <div>
        <span className="block text-xs font-medium uppercase tracking-wider text-slate-500 mb-2">
          Corner Dot
        </span>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Corner Inner Dot Style">
          {CORNER_DOT_OPTIONS.map((option) => {
            const isSelected = cornerDotStyle === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onCornerDotChange(option.value)}
                className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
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
    </div>
  );
}
