import type { UpiInput, ValidationResult } from '../../types/qr';

export const MAX_UPI_NOTE_LENGTH = 80;

const UPI_VPA_REGEX = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z0-9]{2,64}$/;
const UPI_AMOUNT_REGEX = /^\d+(?:\.\d{1,2})?$/;

export function isValidUpiVpa(vpa: string): boolean {
  return UPI_VPA_REGEX.test(vpa.trim());
}

export function validateUpiAmount(rawAmount: string): { valid: boolean; normalized?: string; error?: string } {
  const trimmed = rawAmount.trim();
  if (!trimmed) {
    return { valid: true };
  }

  if (!UPI_AMOUNT_REGEX.test(trimmed)) {
    return {
      valid: false,
      error: 'Enter a positive amount with up to 2 decimal places (e.g., 100 or 49.50).',
    };
  }

  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return {
      valid: false,
      error: 'Amount must be greater than 0.',
    };
  }

  return { valid: true, normalized: trimmed };
}

export function buildUpiPayload(input: UpiInput): string {
  const params = new URLSearchParams();
  params.set('pa', input.vpa.trim());
  params.set('pn', input.payeeName.trim());

  const amount = input.amount.trim();
  if (amount) {
    params.set('am', amount);
  }

  params.set('cu', 'INR');

  const note = input.note.trim();
  if (note) {
    params.set('tn', note);
  }

  return `upi://pay?${params.toString()}`;
}

export function validateUpiInput(input: UpiInput): ValidationResult {
  const allEmpty = Object.values(input).every((v) => v.trim() === '');
  if (allEmpty) {
    return {
      isValid: false,
      isEmpty: true,
      normalizedValue: '',
    };
  }

  const fieldErrors: Record<string, string> = {};

  const trimmedVpa = input.vpa.trim();
  if (!trimmedVpa) {
    fieldErrors.vpa = 'UPI ID (VPA) is required.';
  } else if (!isValidUpiVpa(trimmedVpa)) {
    fieldErrors.vpa = 'Enter a valid UPI ID format (e.g., name@bank).';
  }

  if (!input.payeeName.trim()) {
    fieldErrors.payeeName = 'Payee / Business Name is required.';
  }

  const amountCheck = validateUpiAmount(input.amount);
  if (!amountCheck.valid && amountCheck.error) {
    fieldErrors.amount = amountCheck.error;
  }

  if (input.note.trim().length > MAX_UPI_NOTE_LENGTH) {
    fieldErrors.note = `Transaction note must be ${MAX_UPI_NOTE_LENGTH} characters or fewer.`;
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      isValid: false,
      isEmpty: false,
      normalizedValue: '',
      fieldErrors,
      error: Object.values(fieldErrors)[0],
    };
  }

  return {
    isValid: true,
    isEmpty: false,
    normalizedValue: buildUpiPayload(input),
  };
}
