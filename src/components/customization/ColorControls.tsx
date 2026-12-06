import { useState } from 'react';
import { normalizeHexColor } from '../../lib/customization';

interface ColorFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (hex: string) => void;
}

function ColorField({ id, label, value, onChange }: ColorFieldProps) {
  const [prevValue, setPrevValue] = useState(value);
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string | null>(null);

  if (value !== prevValue) {
    setPrevValue(value);
    if (normalizeHexColor(draft) !== value) {
      setDraft(value);
      setError(null);
    }
  }

  function handlePickerChange(nextHex: string) {
    setDraft(nextHex);
    setError(null);
    onChange(nextHex);
  }

  function handleTextChange(raw: string) {
    setDraft(raw);
    const normalized = normalizeHexColor(raw);
    if (normalized) {
      setError(null);
      onChange(normalized);
    } else {
      setError('Use a valid hex color (e.g., #000000).');
    }
  }

  return (
    <div>
      <label htmlFor={`${id}-hex`} className="block text-xs font-medium text-slate-700 mb-1.5">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={`${id}-picker`}
          type="color"
          aria-label={`${label} picker`}
          value={value}
          onChange={(e) => handlePickerChange(e.target.value)}
          className="h-9 w-10 shrink-0 cursor-pointer rounded-md border border-slate-300 bg-white p-0.5"
        />
        <input
          id={`${id}-hex`}
          type="text"
          value={draft}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="#000000"
          maxLength={7}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-lg border bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 ${
            error
              ? 'border-red-400 focus:ring-red-200'
              : 'border-slate-300 focus:border-slate-900 focus:ring-slate-200'
          }`}
        />
      </div>
      {error && (
        <p role="alert" className="mt-1 text-[11px] text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

interface ColorControlsProps {
  foregroundColor: string;
  backgroundColor: string;
  onForegroundChange: (hex: string) => void;
  onBackgroundChange: (hex: string) => void;
}

export function ColorControls({
  foregroundColor,
  backgroundColor,
  onForegroundChange,
  onBackgroundChange,
}: ColorControlsProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <ColorField
        id="fg-color"
        label="Foreground"
        value={foregroundColor}
        onChange={onForegroundChange}
      />
      <ColorField
        id="bg-color"
        label="Background"
        value={backgroundColor}
        onChange={onBackgroundChange}
      />
    </div>
  );
}
