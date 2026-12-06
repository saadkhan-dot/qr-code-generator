import { describe, expect, it } from 'vitest';
import type { VcardInput } from '../../types/qr';
import { escapeVcardValue, validateVcardInput } from './vcard';

const EMPTY_VCARD: VcardInput = {
  firstName: '',
  lastName: '',
  phone: '',
  email: '',
  organization: '',
  jobTitle: '',
  website: '',
};

describe('escapeVcardValue', () => {
  it('escapes backslashes, commas, semicolons, and newlines', () => {
    expect(escapeVcardValue('a\\b;c,d\ne\r\nf')).toBe('a\\\\b\\;c\\,d\\ne\\nf');
  });
});

describe('validateVcardInput', () => {
  it('handles completely empty form', () => {
    const result = validateVcardInput(EMPTY_VCARD);
    expect(result.isValid).toBe(false);
    expect(result.isEmpty).toBe(true);
  });

  it('builds a full vCard 3.0 payload with CRLF line endings', () => {
    const result = validateVcardInput({
      firstName: 'Jane',
      lastName: 'Doe',
      phone: '+1 (555) 123-4567',
      email: 'jane@example.com',
      organization: 'Acme Corp',
      jobTitle: 'Designer',
      website: 'example.com',
    });

    expect(result.isValid).toBe(true);
    expect(result.normalizedValue).toBe(
      [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'N:Doe;Jane;;;',
        'FN:Jane Doe',
        'ORG:Acme Corp',
        'TITLE:Designer',
        'TEL;TYPE=CELL:+1 (555) 123-4567',
        'EMAIL;TYPE=INTERNET:jane@example.com',
        'URL:https://example.com',
        'END:VCARD',
      ].join('\r\n')
    );
  });

  it('accepts only first name or only last name and omits empty optional fields', () => {
    const firstOnly = validateVcardInput({ ...EMPTY_VCARD, firstName: 'Jane' });
    expect(firstOnly.isValid).toBe(true);
    expect(firstOnly.normalizedValue).toBe('BEGIN:VCARD\r\nVERSION:3.0\r\nN:;Jane;;;\r\nFN:Jane\r\nEND:VCARD');

    const lastOnly = validateVcardInput({ ...EMPTY_VCARD, lastName: 'Doe' });
    expect(lastOnly.isValid).toBe(true);
    expect(lastOnly.normalizedValue).toBe('BEGIN:VCARD\r\nVERSION:3.0\r\nN:Doe;;;;\r\nFN:Doe\r\nEND:VCARD');
  });

  it('requires first name or last name when other fields are filled', () => {
    const result = validateVcardInput({ ...EMPTY_VCARD, email: 'jane@example.com' });
    expect(result.isValid).toBe(false);
    expect(result.fieldErrors?.name).toBeTruthy();
  });

  it('rejects invalid email and invalid website', () => {
    const badEmail = validateVcardInput({ ...EMPTY_VCARD, firstName: 'Jane', email: 'not-an-email' });
    expect(badEmail.isValid).toBe(false);
    expect(badEmail.fieldErrors?.email).toBeTruthy();

    const badWebsite = validateVcardInput({ ...EMPTY_VCARD, firstName: 'Jane', website: 'not a url' });
    expect(badWebsite.isValid).toBe(false);
    expect(badWebsite.fieldErrors?.website).toBeTruthy();
  });

  it('escapes special characters and multiline values in vCard fields', () => {
    const result = validateVcardInput({
      ...EMPTY_VCARD,
      firstName: 'Jane',
      organization: 'Smith, Jones; Co\\LLC',
      jobTitle: 'Lead\nEngineer',
    });
    expect(result.isValid).toBe(true);
    expect(result.normalizedValue).toContain('ORG:Smith\\, Jones\\; Co\\\\LLC');
    expect(result.normalizedValue).toContain('TITLE:Lead\\nEngineer');
  });
});
