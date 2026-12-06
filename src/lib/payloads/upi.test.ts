import { describe, expect, it } from 'vitest';
import type { UpiInput } from '../../types/qr';
import { buildDownloadFilename } from '../validators';
import { buildUpiPayload, MAX_UPI_NOTE_LENGTH, validateUpiInput } from './upi';

const BASE_UPI: UpiInput = {
  vpa: 'merchant@upi',
  payeeName: 'Acme Coffee',
  amount: '',
  note: '',
};

describe('validateUpiInput & buildUpiPayload', () => {
  it('handles completely empty form', () => {
    const res = validateUpiInput({ vpa: '', payeeName: '', amount: '', note: '' });
    expect(res.isValid).toBe(false);
    expect(res.isEmpty).toBe(true);
  });

  it('builds valid UPI URI without amount or note', () => {
    const res = validateUpiInput(BASE_UPI);
    expect(res.isValid).toBe(true);
    const parsed = new URL(res.normalizedValue);
    expect(parsed.protocol).toBe('upi:');
    expect(parsed.searchParams.get('pa')).toBe('merchant@upi');
    expect(parsed.searchParams.get('pn')).toBe('Acme Coffee');
    expect(parsed.searchParams.get('cu')).toBe('INR');
    expect(parsed.searchParams.has('am')).toBe(false);
    expect(parsed.searchParams.has('tn')).toBe(false);
  });

  it('includes integer (100) and decimal (49.50) amounts', () => {
    const intRes = validateUpiInput({ ...BASE_UPI, amount: '100' });
    expect(intRes.isValid).toBe(true);
    expect(new URL(intRes.normalizedValue).searchParams.get('am')).toBe('100');

    const decRes = validateUpiInput({ ...BASE_UPI, amount: '49.50' });
    expect(decRes.isValid).toBe(true);
    expect(new URL(decRes.normalizedValue).searchParams.get('am')).toBe('49.50');
  });

  it('rejects invalid UPI ID formats and missing payee name', () => {
    for (const badVpa of ['merchant', 'bad vpa@upi', '@bank', 'user@', 'a@b']) {
      const res = validateUpiInput({ ...BASE_UPI, vpa: badVpa });
      expect(res.isValid).toBe(false);
      expect(res.fieldErrors?.vpa).toBeTruthy();
    }

    const noPayee = validateUpiInput({ ...BASE_UPI, payeeName: '   ' });
    expect(noPayee.isValid).toBe(false);
    expect(noPayee.fieldErrors?.payeeName).toBeTruthy();
  });

  it('rejects negative, zero, non-numeric, and >2 decimal place amounts', () => {
    for (const badAmt of ['-50', '0', '0.00', '10.123', 'abc']) {
      const res = validateUpiInput({ ...BASE_UPI, amount: badAmt });
      expect(res.isValid).toBe(false);
      expect(res.fieldErrors?.amount).toBeTruthy();
    }
  });

  it('preserves Unicode business names and special characters in transaction note', () => {
    const res = validateUpiInput({
      vpa: 'chai.shop@okicici',
      payeeName: 'Chai & Café ☕',
      amount: '250.75',
      note: 'Order #104 & tip!',
    });
    expect(res.isValid).toBe(true);
    const parsed = new URL(res.normalizedValue);
    expect(parsed.searchParams.get('pn')).toBe('Chai & Café ☕');
    expect(parsed.searchParams.get('tn')).toBe('Order #104 & tip!');
  });

  it('rejects transaction notes exceeding max length', () => {
    const res = validateUpiInput({
      ...BASE_UPI,
      note: 'x'.repeat(MAX_UPI_NOTE_LENGTH + 1),
    });
    expect(res.isValid).toBe(false);
    expect(res.fieldErrors?.note).toBeTruthy();
  });

  it('builds clean download filename from payee name', () => {
    expect(buildDownloadFilename('upi', buildUpiPayload(BASE_UPI), BASE_UPI.payeeName)).toBe('qr-upi-acme-coffee');
  });
});
