import { useState } from 'react';
import type { ValidationResult, WifiInput, WifiSecurity } from '../../types/qr';

interface WifiFormProps {
  value: WifiInput;
  validation: ValidationResult;
  onChange: (next: WifiInput) => void;
  onClear: () => void;
}

const SECURITY_OPTIONS: { value: WifiSecurity; label: string }[] = [
  { value: 'WPA', label: 'WPA / WPA2' },
  { value: 'WEP', label: 'WEP' },
  { value: 'nopass', label: 'None (Open)' },
];

export function WifiForm({ value, validation, onChange, onClear }: WifiFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isOpen = value.security === 'nopass';
  const hasAnyInput = value.ssid.length > 0 || value.password.length > 0 || value.hidden;

  function handleSecurityChange(security: WifiSecurity) {
    onChange({
      ...value,
      security,
      password: security === 'nopass' ? '' : value.password,
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">Wi-Fi Network Details</span>
        {hasAnyInput && (
          <button
            type="button"
            onClick={onClear}
            className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      <div>
        <label htmlFor="wifi-ssid" className="block text-sm font-medium text-slate-700 mb-1.5">
          Network Name (SSID) <span className="text-red-500">*</span>
        </label>
        <input
          id="wifi-ssid"
          type="text"
          value={value.ssid}
          onChange={(e) => onChange({ ...value, ssid: e.target.value })}
          placeholder="e.g., Guest_WiFi"
          aria-invalid={Boolean(validation.fieldErrors?.ssid)}
          className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
            validation.fieldErrors?.ssid
              ? 'border-red-400 focus:ring-red-200'
              : 'border-slate-300 focus:border-slate-900 focus:ring-slate-200'
          }`}
        />
        {validation.fieldErrors?.ssid && (
          <p role="alert" className="mt-1.5 text-xs text-red-600">
            {validation.fieldErrors.ssid}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="wifi-security" className="block text-sm font-medium text-slate-700 mb-1.5">
          Security Type
        </label>
        <select
          id="wifi-security"
          value={value.security}
          onChange={(e) => handleSecurityChange(e.target.value as WifiSecurity)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-200"
        >
          {SECURITY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {!isOpen && (
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="wifi-password" className="block text-sm font-medium text-slate-700">
              Password <span className="text-red-500">*</span>
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          <input
            id="wifi-password"
            type={showPassword ? 'text' : 'password'}
            value={value.password}
            onChange={(e) => onChange({ ...value, password: e.target.value })}
            placeholder="Enter network password"
            autoComplete="off"
            aria-invalid={Boolean(validation.fieldErrors?.password)}
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              validation.fieldErrors?.password
                ? 'border-red-400 focus:ring-red-200'
                : 'border-slate-300 focus:border-slate-900 focus:ring-slate-200'
            }`}
          />
          {validation.fieldErrors?.password && (
            <p role="alert" className="mt-1.5 text-xs text-red-600">
              {validation.fieldErrors.password}
            </p>
          )}
        </div>
      )}

      <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={value.hidden}
          onChange={(e) => onChange({ ...value, hidden: e.target.checked })}
          className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400"
        />
        Hidden network
      </label>
    </div>
  );
}
