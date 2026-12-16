import { IANA_DELEGATED_TLDS } from './iana-tlds.js';
import { buildUpiPayload, buildVcardPayload, buildWifiPayload } from './qr-payloads.js';

const HAS_SCHEME_REGEX = /^[a-zA-Z][a-zA-Z\d+\-.]*:/;
const IPV4_REGEX = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_REGEX = /^\+?[\d\s()-]+$/;
// VPA local part: 2-256 chars [a-zA-Z0-9._-]
const UPI_VPA_LOCAL_REGEX = /^[a-zA-Z0-9_](?:[a-zA-Z0-9._-]{0,254}[a-zA-Z0-9_])?$/;

export const SUPPORTED_UPI_HANDLES = new Set([
  // Google Pay
  'okaxis',
  'okhdfcbank',
  'okicici',
  'oksbi',
  // PhonePe
  'ybl',
  'ibl',
  'axl',
  // Paytm
  'ptaxis',
  'ptyes',
  'ptsbi',
  'pthdfc',
  // BHIM
  'upi',
]);
const UPI_AMOUNT_REGEX = /^\d+(?:\.\d{1,2})?$/;

export const MAX_UPI_PAYEE_LENGTH = 80;
export const MAX_UPI_NOTE_LENGTH = 80;

const MAX_CAPACITY_BY_EC = {
  M: { Numeric: 5596, Alphanumeric: 3391, Byte: 2331 },
  H: { Numeric: 3057, Alphanumeric: 1852, Byte: 1273 },
};

const BYTE_CAPACITY_M = [
  14, 26, 42, 62, 84, 106, 122, 152, 180, 213,
  251, 287, 331, 362, 412, 450, 504, 560, 624, 666,
  711, 779, 857, 911, 997, 1059, 1125, 1190, 1264, 1370,
  1452, 1538, 1628, 1722, 1809, 1911, 1989, 2099, 2213, 2331,
];

const BYTE_CAPACITY_H = [
  7, 14, 24, 34, 44, 58, 64, 84, 98, 119,
  137, 155, 177, 194, 220, 250, 280, 310, 338, 382,
  403, 439, 461, 511, 535, 593, 625, 658, 698, 742,
  790, 842, 898, 958, 983, 1051, 1093, 1139, 1219, 1273,
];

function isValidHostname(hostname) {
  if (!hostname || hostname.length > 253) return false;
  if (hostname.includes('..') || hostname.includes('_') || /\s/.test(hostname)) return false;
  const lower = hostname.toLowerCase();
  if (lower === 'localhost' || lower.startsWith('[') || lower.includes(':')) return false;
  if (IPV4_REGEX.test(lower)) return false;
  if (lower.startsWith('.') || lower.endsWith('.')) return false;

  const parts = lower.split('.');
  if (parts.length < 2) return false;
  if (parts.some((part) => part.length === 0 || part.length > 63)) return false;
  if (!parts.every((part) => /^[a-z0-9-]+$/.test(part) && !part.startsWith('-') && !part.endsWith('-'))) {
    return false;
  }

  const tld = parts[parts.length - 1];
  return IANA_DELEGATED_TLDS.has(tld);
}

export function validateUrlInput(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) {
    return { isValid: false, isEmpty: true, normalizedValue: '' };
  }
  if (/\s/.test(trimmed)) {
    return { isValid: false, isEmpty: false, normalizedValue: '', error: 'URLs cannot contain spaces.' };
  }
  const hadProtocol = HAS_SCHEME_REGEX.test(trimmed);
  const candidate = hadProtocol ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { isValid: false, isEmpty: false, normalizedValue: '', error: 'Only http:// and https:// URLs are supported.' };
    }
    const rawAuthority = candidate.replace(/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//, '').split(/[/?#]/)[0];
    const rawHost = rawAuthority.includes('@') ? rawAuthority.split('@').pop() : rawAuthority;
    const rawHostWithoutPort = rawHost.replace(/:\d+$/, '');
    if (rawHostWithoutPort.endsWith('.') || rawHostWithoutPort.includes('..') || rawHostWithoutPort.includes('_')) {
      return { isValid: false, isEmpty: false, normalizedValue: '', error: 'Enter a valid public domain name (for example, example.com).' };
    }
    if (!isValidHostname(parsed.hostname)) {
      return { isValid: false, isEmpty: false, normalizedValue: '', error: 'Enter a valid public domain with a recognized domain suffix (for example, example.com).' };
    }
    return {
      isValid: true,
      isEmpty: false,
      normalizedValue: candidate,
      notice: hadProtocol ? undefined : 'Added https:// automatically',
    };
  } catch {
    return { isValid: false, isEmpty: false, normalizedValue: '', error: 'Enter a valid URL (for example, https://example.com).' };
  }
}

export function validateTextInput(raw) {
  const value = String(raw ?? '');
  if (value.trim().length === 0) {
    return { isValid: false, isEmpty: true, normalizedValue: '' };
  }
  return { isValid: true, isEmpty: false, normalizedValue: value };
}

export function validateWifiInput(input) {
  const trimmedSsid = input.ssid.trim();
  const hasPassword = input.password.length > 0;
  const requiresPassword = input.security !== 'nopass';

  if (!trimmedSsid && !hasPassword) {
    return { isValid: false, isEmpty: true, normalizedValue: '' };
  }

  const fieldErrors = {};
  if (!trimmedSsid) fieldErrors.ssid = 'Network name (SSID) is required.';
  if (requiresPassword && !hasPassword) fieldErrors.password = 'Password is required for secured networks.';

  if (Object.keys(fieldErrors).length > 0) {
    return {
      isValid: false,
      isEmpty: false,
      normalizedValue: '',
      fieldErrors,
      error: fieldErrors.ssid ?? fieldErrors.password,
    };
  }

  return { isValid: true, isEmpty: false, normalizedValue: buildWifiPayload(input) };
}

export function isValidEmailAddress(rawEmail) {
  const email = String(rawEmail || '').trim();
  if (!email || /\s/.test(email)) return false;
  const parts = email.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || local.length > 64) return false;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  if (!domain || domain.length > 253) return false;
  if (domain.startsWith('.') || domain.endsWith('.') || domain.includes('..')) return false;
  const labels = domain.split('.');
  if (labels.length < 2) return false;
  const tld = labels[labels.length - 1];
  if (!/^[a-zA-Z]{2,}$/.test(tld)) return false;
  return labels.every(
    (label) => label.length > 0 && /^[a-zA-Z0-9-]+$/.test(label) && !label.startsWith('-') && !label.endsWith('-')
  );
}

export function isValidPhoneNumber(rawPhone) {
  const phone = String(rawPhone || '').trim();
  if (!phone || !PHONE_CHARS_REGEX.test(phone)) return false;
  const digits = (phone.match(/\d/g) ?? []).length;
  if (digits < 7 || digits > 15) return false;
  if (phone.endsWith('-') || /^\+?\s*-/.test(phone) || /--/.test(phone)) return false;
  if (/\(\s*\)|\(\s*-|-\s*\)/.test(phone)) return false;

  let parenDepth = 0;
  for (const ch of phone) {
    if (ch === '(') {
      parenDepth++;
      if (parenDepth > 1) return false;
    } else if (ch === ')') {
      parenDepth--;
      if (parenDepth < 0) return false;
    }
  }
  return parenDepth === 0;
}

export function isValidUpiVpa(rawVpa) {
  const value = String(rawVpa || '').trim();
  if (!value || /\s/.test(value)) return false;
  const parts = value.split('@');
  if (parts.length !== 2) return false;
  const [local, handle] = parts;
  if (!local || !handle) return false;
  if (local.includes('..')) return false;
  return UPI_VPA_LOCAL_REGEX.test(local) && SUPPORTED_UPI_HANDLES.has(handle.toLowerCase());
}

export function validateVcardInput(input) {
  const allEmpty = Object.values(input).every((v) => v.trim() === '');
  if (allEmpty) {
    return { isValid: false, isEmpty: true, normalizedValue: '' };
  }

  const fieldErrors = {};
  const trimmedFirst = input.firstName.trim();
  const trimmedLast = input.lastName.trim();
  const firstAlphaCount = (trimmedFirst.match(/\p{L}/gu) ?? []).length;
  const lastAlphaCount = (trimmedLast.match(/\p{L}/gu) ?? []).length;
  const combinedAlphaCount = firstAlphaCount + lastAlphaCount;

  if (!trimmedFirst) {
    fieldErrors.firstName = 'First Name is required.';
  } else if (firstAlphaCount === 0) {
    fieldErrors.firstName = 'First Name must contain alphabetic characters.';
  } else if (firstAlphaCount < 3) {
    fieldErrors.firstName = 'First Name must be at least 3 letters.';
  }

  if (!trimmedLast) {
    fieldErrors.lastName = 'Last Name is required.';
  } else if (lastAlphaCount === 0) {
    fieldErrors.lastName = 'Last Name must contain alphabetic characters.';
  } else if (lastAlphaCount < 3) {
    fieldErrors.lastName = 'Last Name must be at least 3 letters.';
  } else if (!fieldErrors.firstName && combinedAlphaCount < 6) {
    fieldErrors.lastName = 'Combined First and Last Name must contain at least 6 letters.';
  }

  const trimmedPhone = input.phone.trim();
  if (!trimmedPhone) {
    fieldErrors.phone = 'Phone number is required.';
  } else if (!isValidPhoneNumber(trimmedPhone)) {
    fieldErrors.phone = 'Enter a valid phone number (7–15 digits).';
  }

  const trimmedEmail = input.email.trim();
  if (!trimmedEmail) {
    fieldErrors.email = 'Email address is required.';
  } else if (!isValidEmailAddress(trimmedEmail)) {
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

  return { isValid: true, isEmpty: false, normalizedValue: buildVcardPayload(input, normalizedWebsite) };
}

export function validateGoogleReviewUrl(raw) {
  const baseResult = validateUrlInput(raw);
  if (!baseResult.isValid) return baseResult;

  try {
    const parsed = new URL(baseResult.normalizedValue);
    const host = parsed.hostname.toLowerCase();
    const isShortReviewPath = host === 'g.page' && /^\/r\/[^/]+\/review\/?$/i.test(parsed.pathname);
    const normalizedPath = parsed.pathname.replace(/\/+$/, '') || '/';
    const placeId = parsed.searchParams.get('placeid')?.trim() || '';
    const isPlaceIdReview =
      host === 'search.google.com' &&
      /^\/local\/writereview$/i.test(normalizedPath) &&
      placeId.length > 0;

    if (!isShortReviewPath && !isPlaceIdReview) {
      return {
        isValid: false,
        isEmpty: false,
        normalizedValue: '',
        error:
          'Paste a complete Google review link (https://g.page/r/<token>/review or https://search.google.com/local/writereview?placeid=<id>).',
      };
    }

    return baseResult;
  } catch {
    return { isValid: false, isEmpty: false, normalizedValue: '', error: 'Enter a valid Google review link.' };
  }
}

export function validateUpiInput(input) {
  const allEmpty = Object.values(input).every((v) => v.trim() === '');
  if (allEmpty) {
    return { isValid: false, isEmpty: true, normalizedValue: '' };
  }

  const fieldErrors = {};
  const trimmedVpa = input.vpa.trim();
  if (!trimmedVpa) {
    fieldErrors.vpa = 'UPI ID (VPA) is required.';
  } else if (!isValidUpiVpa(trimmedVpa)) {
    fieldErrors.vpa = 'Use a supported UPI handle (e.g., @okaxis, @okicici, @oksbi, @okhdfcbank, @ybl, @ibl, @axl, @ptaxis, @ptyes, @ptsbi, @pthdfc, or @upi).';
  }

  const trimmedPayee = input.payeeName.trim();
  if (!trimmedPayee) {
    fieldErrors.payeeName = 'Payee / Business Name is required.';
  } else if (trimmedPayee.length > MAX_UPI_PAYEE_LENGTH) {
    fieldErrors.payeeName = `Payee / Business Name must be ${MAX_UPI_PAYEE_LENGTH} characters or fewer.`;
  } else if (/[\u0000-\u001F\u007F]/.test(trimmedPayee) || !/\p{L}/u.test(trimmedPayee)) {
    fieldErrors.payeeName = 'Enter a valid Payee / Business Name.';
  }

  const trimmedAmt = input.amount.trim();
  if (trimmedAmt) {
    if (!UPI_AMOUNT_REGEX.test(trimmedAmt)) {
      fieldErrors.amount = 'Enter a positive amount with up to 2 decimal places (e.g., 100 or 49.50).';
    } else if (!Number.isFinite(Number(trimmedAmt)) || Number(trimmedAmt) <= 0) {
      fieldErrors.amount = 'Amount must be greater than 0.';
    }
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

  return { isValid: true, isEmpty: false, normalizedValue: buildUpiPayload(input) };
}

export function getQrEncodingMode(data) {
  if (/^[0-9]*$/.test(data)) return 'Numeric';
  if (/^[0-9A-Z $%*+\-./:]*$/.test(data)) return 'Alphanumeric';
  return 'Byte';
}

export function validateQrCapacity(data, errorCorrectionLevel) {
  const mode = getQrEncodingMode(data);
  const encodedLength = mode === 'Byte' ? new TextEncoder().encode(data).length : data.length;
  const maxCapacity = MAX_CAPACITY_BY_EC[errorCorrectionLevel][mode];

  if (encodedLength <= maxCapacity) {
    return { fits: true, mode, encodedLength, maxCapacity, errorCorrectionLevel };
  }

  const unit = mode === 'Byte' ? 'bytes' : 'characters';
  const fitsAtDefaultEc = encodedLength <= MAX_CAPACITY_BY_EC.M[mode];
  const error =
    errorCorrectionLevel === 'H' && fitsAtDefaultEc
      ? `Content exceeds QR capacity with a logo enabled (${encodedLength} / ${maxCapacity} ${unit} at High error correction). Shorten the content or remove the logo.`
      : `Content exceeds maximum QR code capacity (${encodedLength} / ${maxCapacity} ${unit}). Shorten the input to generate a QR code.`;

  return { fits: false, mode, encodedLength, maxCapacity, errorCorrectionLevel, error };
}

export function normalizeHexColor(input) {
  const trimmed = String(input || '').trim();
  const fullMatch = /^#?([0-9a-fA-F]{6})$/.exec(trimmed);
  if (fullMatch) return `#${fullMatch[1].toLowerCase()}`;
  const shortMatch = /^#?([0-9a-fA-F]{3})$/.exec(trimmed);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].toLowerCase().split('');
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return null;
}

function linearizeChannel(c) {
  const srgb = c / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(hexColor) {
  const normalized = normalizeHexColor(hexColor);
  if (!normalized) return null;
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  return 0.2126 * linearizeChannel(r) + 0.7152 * linearizeChannel(g) + 0.0722 * linearizeChannel(b);
}

export function assessContrast(fg, bg) {
  const fgLum = getRelativeLuminance(fg);
  const bgLum = getRelativeLuminance(bg);
  if (fgLum === null || bgLum === null) {
    return { contrastRatio: 1, isReversed: false, level: 'poor', warnings: ['Invalid foreground or background color value.'] };
  }
  const lighter = Math.max(fgLum, bgLum);
  const darker = Math.min(fgLum, bgLum);
  const contrastRatio = Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
  const isReversed = fgLum > bgLum;
  const warnings = [];

  if (isReversed) {
    warnings.push('Foreground is lighter than background. Many QR scanners fail on inverted colors; use a dark foreground on a light background.');
  }

  let level = 'good';
  if (contrastRatio < 3) {
    level = 'poor';
    warnings.push(`Very low contrast (${contrastRatio}:1). Colors are too similar and may fail to scan. Use a dark foreground on a light background.`);
  } else if (contrastRatio < 4.5) {
    level = 'caution';
    warnings.push(`Moderate contrast (${contrastRatio}:1). Scanning may be unreliable in dim light or on printed materials.`);
  } else if (isReversed) {
    level = 'caution';
  }

  return { contrastRatio, isReversed, level, warnings };
}

export function calculateQrMetrics(data, errorCorrectionLevel, sizePx) {
  const byteLength = new TextEncoder().encode(data).length;
  const table = errorCorrectionLevel === 'H' ? BYTE_CAPACITY_H : BYTE_CAPACITY_M;
  let version = 40;
  for (let i = 0; i < table.length; i++) {
    if (byteLength <= table[i]) {
      version = i + 1;
      break;
    }
  }
  const moduleCount = 4 * version + 17;
  const marginPx = Math.ceil((4 * sizePx) / (moduleCount + 8));
  const moduleSizePx = Number(((sizePx - 2 * marginPx) / moduleCount).toFixed(2));
  return { version, moduleCount, marginPx, moduleSizePx };
}

export function assessQrReliability(data, customization, exportResolution) {
  const contrast = assessContrast(customization.foregroundColor, customization.backgroundColor);
  const ecLevel = customization.logo ? 'H' : 'M';
  const metrics = calculateQrMetrics(data, ecLevel, exportResolution);
  const warnings = [...contrast.warnings];

  if (metrics.version >= 10) {
    warnings.push(`This QR code holds a lot of data (Version ${metrics.version}, ${metrics.moduleCount}×${metrics.moduleCount} grid), making the squares tiny. Shorten your text or export at 2048 px or SVG for sharper printing.`);
  }
  if (metrics.moduleSizePx < 8) {
    warnings.push(`At ${exportResolution} × ${exportResolution} px, each QR square is only ~${metrics.moduleSizePx} px wide. Choose 1024 px, 2048 px, or SVG so phone cameras can focus easily.`);
  }
  if (customization.logo && Number(customization.logo.sizePercent) >= 15) {
    warnings.push('Your center logo is at 15% (the maximum safe size). If scanning feels slow, reduce the logo size toward 10%.');
  }
  if (customization.dotStyle !== 'square' && (customization.logo !== null || metrics.version >= 8)) {
    warnings.push('Rounded or dotted shapes combined with a logo or dense text can lower camera tolerance. Switch to Square dots or test with a phone before printing.');
  }
  if (customization.cornerSquareStyle !== 'square') {
    warnings.push('Rounded or dotted corner frames reduce finder-pattern tolerance in some scanners (especially with Dots or a center logo). Use Square corner frames for maximum scan reliability.');
  }

  return { contrast, metrics, warnings };
}
