import type { QrType, UpiInput, ValidationResult, VcardInput, WifiInput } from '../types/qr';
import { UpiForm } from './forms/UpiForm';
import { VcardForm } from './forms/VcardForm';
import { WifiForm } from './forms/WifiForm';

interface InputPanelProps {
  qrType: QrType;
  textValue: string;
  wifiValue: WifiInput;
  vcardValue: VcardInput;
  upiValue: UpiInput;
  validation: ValidationResult;
  onTypeChange: (type: QrType) => void;
  onTextChange: (value: string) => void;
  onWifiChange: (value: WifiInput) => void;
  onVcardChange: (value: VcardInput) => void;
  onUpiChange: (value: UpiInput) => void;
  onClearStructured: () => void;
}

const QR_TABS: { id: QrType; label: string }[] = [
  { id: 'url', label: 'URL' },
  { id: 'text', label: 'Plain Text' },
  { id: 'wifi', label: 'Wi-Fi' },
  { id: 'vcard', label: 'vCard' },
  { id: 'google-review', label: 'Google Review' },
  { id: 'upi', label: 'UPI Payment' },
];

export function InputPanel({
  qrType,
  textValue,
  wifiValue,
  vcardValue,
  upiValue,
  validation,
  onTypeChange,
  onTextChange,
  onWifiChange,
  onVcardChange,
  onUpiChange,
  onClearStructured,
}: InputPanelProps) {
  return (
    <section className="space-y-4">
      <div>
        <span className="block text-xs font-medium uppercase tracking-wider text-slate-500 mb-2">
          QR Type
        </span>
        <div
          role="tablist"
          aria-label="QR Code Type"
          className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 border border-slate-200"
        >
          {QR_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={qrType === tab.id}
              onClick={() => onTypeChange(tab.id)}
              className={`flex-1 min-w-[76px] px-2.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                qrType === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {(qrType === 'url' || qrType === 'text' || qrType === 'google-review') && (
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="qr-content-input" className="block text-sm font-medium text-slate-700">
              {qrType === 'url'
                ? 'Website URL'
                : qrType === 'google-review'
                  ? 'Google Review Link'
                  : 'Text Content'}
            </label>
            {textValue.length > 0 && (
              <button
                type="button"
                onClick={() => onTextChange('')}
                className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {qrType === 'url' || qrType === 'google-review' ? (
            <input
              id="qr-content-input"
              type="url"
              value={textValue}
              onChange={(e) => onTextChange(e.target.value)}
              placeholder={
                qrType === 'google-review'
                  ? 'https://g.page/r/your-business/review'
                  : 'https://example.com'
              }
              autoComplete="url"
              aria-invalid={!validation.isEmpty && !validation.isValid}
              className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                !validation.isEmpty && !validation.isValid
                  ? 'border-red-400 focus:ring-red-200'
                  : 'border-slate-300 focus:border-slate-900 focus:ring-slate-200'
              }`}
            />
          ) : (
            <textarea
              id="qr-content-input"
              rows={5}
              value={textValue}
              onChange={(e) => onTextChange(e.target.value)}
              placeholder="Enter text or multiline message..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-200 resize-y"
            />
          )}

          <div className="mt-2 min-h-5 text-xs">
            {!validation.isEmpty && validation.error && (
              <p role="alert" className="text-red-600">
                {validation.error}
              </p>
            )}
            {validation.isValid && validation.notice && (
              <p className="text-slate-500">{validation.notice}</p>
            )}
            {qrType === 'text' && !validation.isEmpty && (
              <p className="text-slate-500">{textValue.length} characters</p>
            )}
          </div>

          {qrType === 'google-review' && (
            <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              How to get your link: Open your <strong>Google Business Profile</strong> in Google Search or Maps, click <strong>Ask for reviews</strong>, and paste the review link here.
            </p>
          )}
        </div>
      )}

      {qrType === 'wifi' && (
        <WifiForm
          value={wifiValue}
          validation={validation}
          onChange={onWifiChange}
          onClear={onClearStructured}
        />
      )}

      {qrType === 'vcard' && (
        <VcardForm
          value={vcardValue}
          validation={validation}
          onChange={onVcardChange}
          onClear={onClearStructured}
        />
      )}

      {qrType === 'upi' && (
        <UpiForm
          value={upiValue}
          validation={validation}
          onChange={onUpiChange}
          onClear={onClearStructured}
        />
      )}

      {(qrType === 'wifi' || qrType === 'vcard' || qrType === 'upi') &&
        !validation.isEmpty &&
        validation.error &&
        !validation.fieldErrors && (
          <p role="alert" className="text-xs text-red-600">
            {validation.error}
          </p>
        )}
    </section>
  );
}
