import type { QrType, ValidationResult } from '../types/qr';

const HAS_SCHEME_REGEX = /^[a-zA-Z][a-zA-Z\d+\-.]*:/;
const IPV4_REGEX = /^(?:\d{1,3}\.){3}\d{1,3}$/;

function isValidHostname(hostname: string): boolean {
  if (!hostname || hostname.includes('..')) {
    return false;
  }
  if (hostname === 'localhost') {
    return true;
  }
  if (IPV4_REGEX.test(hostname)) {
    return hostname.split('.').every((octet) => Number(octet) <= 255);
  }
  const parts = hostname.split('.');
  if (parts.length < 2) {
    return false;
  }
  const tld = parts[parts.length - 1];
  if (!/^[a-zA-Z]{2,}$/.test(tld)) {
    return false;
  }
  return parts.every((part) => /^[a-zA-Z0-9-]+$/.test(part) && !part.startsWith('-') && !part.endsWith('-'));
}

export function validateUrlInput(raw: string): ValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      isValid: false,
      isEmpty: true,
      normalizedValue: '',
    };
  }

  if (/\s/.test(trimmed)) {
    return {
      isValid: false,
      isEmpty: false,
      normalizedValue: '',
      error: 'URLs cannot contain spaces.',
    };
  }

  const hadProtocol = HAS_SCHEME_REGEX.test(trimmed);
  const candidate = hadProtocol ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        isValid: false,
        isEmpty: false,
        normalizedValue: '',
        error: 'Only http:// and https:// URLs are supported.',
      };
    }

    if (!isValidHostname(parsed.hostname)) {
      return {
        isValid: false,
        isEmpty: false,
        normalizedValue: '',
        error: 'Enter a valid domain name (for example, example.com).',
      };
    }

    return {
      isValid: true,
      isEmpty: false,
      normalizedValue: candidate,
      notice: hadProtocol ? undefined : 'Added https:// automatically',
    };
  } catch {
    return {
      isValid: false,
      isEmpty: false,
      normalizedValue: '',
      error: 'Enter a valid URL (for example, https://example.com).',
    };
  }
}

export function validateTextInput(raw: string): ValidationResult {
  if (raw.trim().length === 0) {
    return {
      isValid: false,
      isEmpty: true,
      normalizedValue: '',
    };
  }

  return {
    isValid: true,
    isEmpty: false,
    normalizedValue: raw,
  };
}

export function validateQrInput(type: Extract<QrType, 'url' | 'text'>, raw: string): ValidationResult {
  return type === 'url' ? validateUrlInput(raw) : validateTextInput(raw);
}

function slugify(value: string, maxLength = 28): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, maxLength);
}

export function buildDownloadFilename(type: QrType, value: string, label?: string): string {
  if (type === 'url') {
    try {
      const host = new URL(value).hostname.replace(/^www\./, '');
      const slug = slugify(host, 32);
      return slug ? `qr-url-${slug}` : 'qr-url';
    } catch {
      return 'qr-url';
    }
  }

  if (type === 'upi') {
    const slug = slugify(label ?? '');
    return slug ? `qr-upi-${slug}` : 'qr-upi';
  }

  if (type === 'google-review') {
    return 'qr-google-review';
  }

  if (type === 'wifi') {
    const slug = slugify(label ?? '');
    return slug ? `qr-wifi-${slug}` : 'qr-wifi';
  }

  if (type === 'vcard') {
    const slug = slugify(label ?? '');
    return slug ? `qr-vcard-${slug}` : 'qr-vcard';
  }

  const slug = slugify(value, 24);
  return slug ? `qr-text-${slug}` : 'qr-text';
}
