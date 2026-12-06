import type { ValidationResult, VcardInput } from '../../types/qr';

interface VcardFormProps {
  value: VcardInput;
  validation: ValidationResult;
  onChange: (next: VcardInput) => void;
  onClear: () => void;
}

export function VcardForm({ value, validation, onChange, onClear }: VcardFormProps) {
  const hasAnyInput = Object.values(value).some((v) => v.length > 0);
  const nameError = validation.fieldErrors?.name;

  function updateField(field: keyof VcardInput, fieldValue: string) {
    onChange({ ...value, [field]: fieldValue });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">Contact Details (vCard 3.0)</span>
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

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="vcard-first-name" className="block text-sm font-medium text-slate-700 mb-1">
            First Name
          </label>
          <input
            id="vcard-first-name"
            type="text"
            value={value.firstName}
            onChange={(e) => updateField('firstName', e.target.value)}
            placeholder="Jane"
            aria-invalid={Boolean(nameError)}
            className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              nameError
                ? 'border-red-400 focus:ring-red-200'
                : 'border-slate-300 focus:border-slate-900 focus:ring-slate-200'
            }`}
          />
        </div>

        <div>
          <label htmlFor="vcard-last-name" className="block text-sm font-medium text-slate-700 mb-1">
            Last Name
          </label>
          <input
            id="vcard-last-name"
            type="text"
            value={value.lastName}
            onChange={(e) => updateField('lastName', e.target.value)}
            placeholder="Doe"
            aria-invalid={Boolean(nameError)}
            className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              nameError
                ? 'border-red-400 focus:ring-red-200'
                : 'border-slate-300 focus:border-slate-900 focus:ring-slate-200'
            }`}
          />
        </div>
      </div>

      {nameError && (
        <p role="alert" className="-mt-2 text-xs text-red-600">
          {nameError}
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="vcard-phone" className="block text-sm font-medium text-slate-700 mb-1">
            Phone
          </label>
          <input
            id="vcard-phone"
            type="tel"
            value={value.phone}
            onChange={(e) => updateField('phone', e.target.value)}
            placeholder="+1 (555) 234-5678"
            aria-invalid={Boolean(validation.fieldErrors?.phone)}
            className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              validation.fieldErrors?.phone
                ? 'border-red-400 focus:ring-red-200'
                : 'border-slate-300 focus:border-slate-900 focus:ring-slate-200'
            }`}
          />
          {validation.fieldErrors?.phone && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {validation.fieldErrors.phone}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="vcard-email" className="block text-sm font-medium text-slate-700 mb-1">
            Email
          </label>
          <input
            id="vcard-email"
            type="email"
            value={value.email}
            onChange={(e) => updateField('email', e.target.value)}
            placeholder="jane@example.com"
            aria-invalid={Boolean(validation.fieldErrors?.email)}
            className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              validation.fieldErrors?.email
                ? 'border-red-400 focus:ring-red-200'
                : 'border-slate-300 focus:border-slate-900 focus:ring-slate-200'
            }`}
          />
          {validation.fieldErrors?.email && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {validation.fieldErrors.email}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="vcard-org" className="block text-sm font-medium text-slate-700 mb-1">
            Organization
          </label>
          <input
            id="vcard-org"
            type="text"
            value={value.organization}
            onChange={(e) => updateField('organization', e.target.value)}
            placeholder="Acme Corp"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-200"
          />
        </div>

        <div>
          <label htmlFor="vcard-title" className="block text-sm font-medium text-slate-700 mb-1">
            Job Title
          </label>
          <input
            id="vcard-title"
            type="text"
            value={value.jobTitle}
            onChange={(e) => updateField('jobTitle', e.target.value)}
            placeholder="Product Designer"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-200"
          />
        </div>
      </div>

      <div>
        <label htmlFor="vcard-website" className="block text-sm font-medium text-slate-700 mb-1">
          Website
        </label>
        <input
          id="vcard-website"
          type="url"
          value={value.website}
          onChange={(e) => updateField('website', e.target.value)}
          placeholder="https://example.com"
          aria-invalid={Boolean(validation.fieldErrors?.website)}
          className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
            validation.fieldErrors?.website
              ? 'border-red-400 focus:ring-red-200'
              : 'border-slate-300 focus:border-slate-900 focus:ring-slate-200'
          }`}
        />
        {validation.fieldErrors?.website && (
          <p role="alert" className="mt-1 text-xs text-red-600">
            {validation.fieldErrors.website}
          </p>
        )}
      </div>
    </div>
  );
}
