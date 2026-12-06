import { MAX_UPI_NOTE_LENGTH } from '../../lib/payloads/upi';
import type { UpiInput, ValidationResult } from '../../types/qr';

interface UpiFormProps {
  value: UpiInput;
  validation: ValidationResult;
  onChange: (next: UpiInput) => void;
  onClear: () => void;
}

export function UpiForm({ value, validation, onChange, onClear }: UpiFormProps) {
  const hasAnyInput = Object.values(value).some((v) => v.length > 0);

  function updateField(field: keyof UpiInput, fieldValue: string) {
    onChange({ ...value, [field]: fieldValue });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">Static UPI Payment (INR)</span>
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

      <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
        Customers can scan this static QR code to initiate a UPI payment in a compatible app. Syntax validation does not verify UPI ID ownership.
      </p>

      <div>
        <label htmlFor="upi-vpa" className="block text-sm font-medium text-slate-700 mb-1">
          UPI ID (VPA) <span className="text-red-500">*</span>
        </label>
        <input
          id="upi-vpa"
          type="text"
          value={value.vpa}
          onChange={(e) => updateField('vpa', e.target.value)}
          placeholder="merchant@upi"
          aria-invalid={Boolean(validation.fieldErrors?.vpa)}
          className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
            validation.fieldErrors?.vpa
              ? 'border-red-400 focus:ring-red-200'
              : 'border-slate-300 focus:border-slate-900 focus:ring-slate-200'
          }`}
        />
        {validation.fieldErrors?.vpa && (
          <p role="alert" className="mt-1 text-xs text-red-600">
            {validation.fieldErrors.vpa}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="upi-payee" className="block text-sm font-medium text-slate-700 mb-1">
          Payee / Business Name <span className="text-red-500">*</span>
        </label>
        <input
          id="upi-payee"
          type="text"
          value={value.payeeName}
          onChange={(e) => updateField('payeeName', e.target.value)}
          placeholder="Acme Coffee"
          aria-invalid={Boolean(validation.fieldErrors?.payeeName)}
          className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
            validation.fieldErrors?.payeeName
              ? 'border-red-400 focus:ring-red-200'
              : 'border-slate-300 focus:border-slate-900 focus:ring-slate-200'
          }`}
        />
        {validation.fieldErrors?.payeeName && (
          <p role="alert" className="mt-1 text-xs text-red-600">
            {validation.fieldErrors.payeeName}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="upi-amount" className="block text-sm font-medium text-slate-700 mb-1">
            Amount (₹) <span className="text-xs font-normal text-slate-400">(optional)</span>
          </label>
          <input
            id="upi-amount"
            type="text"
            inputMode="decimal"
            value={value.amount}
            onChange={(e) => updateField('amount', e.target.value)}
            placeholder="100.00"
            aria-invalid={Boolean(validation.fieldErrors?.amount)}
            className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              validation.fieldErrors?.amount
                ? 'border-red-400 focus:ring-red-200'
                : 'border-slate-300 focus:border-slate-900 focus:ring-slate-200'
            }`}
          />
          {validation.fieldErrors?.amount && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {validation.fieldErrors.amount}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="upi-note" className="block text-sm font-medium text-slate-700">
              Note <span className="text-xs font-normal text-slate-400">(optional)</span>
            </label>
            <span className="text-[11px] text-slate-400">
              {value.note.trim().length}/{MAX_UPI_NOTE_LENGTH}
            </span>
          </div>
          <input
            id="upi-note"
            type="text"
            value={value.note}
            onChange={(e) => updateField('note', e.target.value)}
            placeholder="Order #104"
            aria-invalid={Boolean(validation.fieldErrors?.note)}
            className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              validation.fieldErrors?.note
                ? 'border-red-400 focus:ring-red-200'
                : 'border-slate-300 focus:border-slate-900 focus:ring-slate-200'
            }`}
          />
          {validation.fieldErrors?.note && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {validation.fieldErrors.note}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
