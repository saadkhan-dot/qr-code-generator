import { describe, expect, it } from 'vitest';
import {
  buildDownloadFilename,
  validateQrInput,
  validateTextInput,
  validateUrlInput,
} from './validators';

describe('validateUrlInput', () => {
  it('handles empty and whitespace-only input', () => {
    expect(validateUrlInput('')).toEqual({
      isValid: false,
      isEmpty: true,
      normalizedValue: '',
    });
    expect(validateUrlInput('   ')).toEqual({
      isValid: false,
      isEmpty: true,
      normalizedValue: '',
    });
  });

  it('auto-prepends https:// when protocol is omitted', () => {
    const result = validateUrlInput('example.com/menu');
    expect(result.isValid).toBe(true);
    expect(result.isEmpty).toBe(false);
    expect(result.normalizedValue).toBe('https://example.com/menu');
    expect(result.notice).toBeTruthy();
  });

  it('accepts valid http and https URLs without notice', () => {
    const result = validateUrlInput('https://openai.com/research?q=1');
    expect(result.isValid).toBe(true);
    expect(result.normalizedValue).toBe('https://openai.com/research?q=1');
    expect(result.notice).toBeUndefined();
  });

  it('accepts localhost and valid IPv4 addresses', () => {
    expect(validateUrlInput('http://localhost:5173').isValid).toBe(true);
    expect(validateUrlInput('192.168.1.1').isValid).toBe(true);
  });

  it('rejects malformed URLs and unsupported schemes', () => {
    expect(validateUrlInput('not a url').isValid).toBe(false);
    expect(validateUrlInput('example').isValid).toBe(false);
    expect(validateUrlInput('https://.com').isValid).toBe(false);
    expect(validateUrlInput('javascript:alert(1)').isValid).toBe(false);
    expect(validateUrlInput('ftp://files.example.com').isValid).toBe(false);
  });
});

describe('validateTextInput', () => {
  it('handles empty input', () => {
    expect(validateTextInput('')).toEqual({
      isValid: false,
      isEmpty: true,
      normalizedValue: '',
    });
    expect(validateTextInput('   \n  ')).toEqual({
      isValid: false,
      isEmpty: true,
      normalizedValue: '',
    });
  });

  it('preserves multiline text', () => {
    const multiline = 'Line 1\nLine 2\nLine 3';
    const result = validateTextInput(multiline);
    expect(result.isValid).toBe(true);
    expect(result.normalizedValue).toBe(multiline);
  });
});

describe('validateQrInput & buildDownloadFilename', () => {
  it('dispatches by QR type', () => {
    expect(validateQrInput('url', 'example.com').normalizedValue).toBe('https://example.com');
    expect(validateQrInput('text', 'hello\nworld').normalizedValue).toBe('hello\nworld');
  });

  it('builds clean filenames and never includes Wi-Fi password', () => {
    expect(buildDownloadFilename('url', 'https://www.example.com/test')).toBe('qr-url-example-com');
    expect(buildDownloadFilename('text', 'Hello World!')).toBe('qr-text-hello-world');

    const wifiFilename = buildDownloadFilename('wifi', 'WIFI:T:WPA;S:GuestNet;P:SuperSecret99;H:false;;', 'GuestNet');
    expect(wifiFilename).toBe('qr-wifi-guestnet');
    expect(wifiFilename).not.toContain('SuperSecret99');

    expect(buildDownloadFilename('vcard', 'BEGIN:VCARD...', 'Jane Doe')).toBe('qr-vcard-jane-doe');
  });
});
