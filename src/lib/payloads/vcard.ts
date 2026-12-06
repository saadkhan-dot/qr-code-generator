import type { ValidationResult, VcardInput } from '../../types/qr';
import { validateUrlInput } from '../validators';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_REGEX = /^[+\d\s().-]+$/;

export function escapeVcardValue(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const trimmed = phone.trim();
  if (!PHONE_CHARS_REGEX.test(trimmed)) {
    return false;
  }
  const digitCount = (trimmed.match(/\d/g) ?? []).length;
  return digitCount >= 3;
}

export function buildVcardPayload(input: VcardInput, normalizedWebsite?: string): string {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const fullName = [firstName, lastName].filter(Boolean).join(' ');

  const lines: string[] = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escapeVcardValue(lastName)};${escapeVcardValue(firstName)};;;`,
    `FN:${escapeVcardValue(fullName)}`,
  ];

  const org = input.organization.trim();
  if (org) {
    lines.push(`ORG:${escapeVcardValue(org)}`);
  }

  const title = input.jobTitle.trim();
  if (title) {
    lines.push(`TITLE:${escapeVcardValue(title)}`);
  }

  const phone = input.phone.trim();
  if (phone) {
    lines.push(`TEL;TYPE=CELL:${phone}`);
  }

  const email = input.email.trim();
  if (email) {
    lines.push(`EMAIL;TYPE=INTERNET:${escapeVcardValue(email)}`);
  }

  const website = normalizedWebsite ?? input.website.trim();
  if (website) {
    lines.push(`URL:${escapeVcardValue(website)}`);
  }

  lines.push('END:VCARD');
  return lines.join('\r\n');
}

export function validateVcardInput(input: VcardInput): ValidationResult {
  const allEmpty = Object.values(input).every((v) => v.trim() === '');
  if (allEmpty) {
    return {
      isValid: false,
      isEmpty: true,
      normalizedValue: '',
    };
  }

  const fieldErrors: Record<string, string> = {};
  const hasName = input.firstName.trim().length > 0 || input.lastName.trim().length > 0;
  if (!hasName) {
    fieldErrors.name = 'Enter at least a first name or last name.';
  }

  if (input.phone.trim() && !isValidPhone(input.phone)) {
    fieldErrors.phone = 'Enter a valid phone number (at least 3 digits).';
  }

  if (input.email.trim() && !isValidEmail(input.email)) {
    fieldErrors.email = 'Enter a valid email address.';
  }

  let normalizedWebsite = '';
  if (input.website.trim()) {
    const urlCheck = validateUrlInput(input.website);
    if (!urlCheck.isValid) {
      fieldErrors.website = urlCheck.error ?? 'Enter a valid website URL.';
    } else {
      normalizedWebsite = urlCheck.normalizedValue;
    }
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
    normalizedValue: buildVcardPayload(input, normalizedWebsite),
  };
}
