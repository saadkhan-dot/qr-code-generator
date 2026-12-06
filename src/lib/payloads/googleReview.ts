import type { ValidationResult } from '../../types/qr';
import { validateUrlInput } from '../validators';

const GOOGLE_DOMAIN_REGEX = /^(?:www\.|maps\.|search\.)?google\.[a-z]{2,}(?:\.[a-z]{2})?$/i;

export function isSupportedGoogleReviewHost(url: URL): boolean {
  const host = url.hostname.toLowerCase();

  if (host === 'g.page' || host.endsWith('.g.page')) {
    return true;
  }
  if (host === 'maps.app.goo.gl') {
    return true;
  }
  if (host === 'goo.gl') {
    return url.pathname.toLowerCase().startsWith('/maps');
  }
  if (GOOGLE_DOMAIN_REGEX.test(host)) {
    return true;
  }

  return false;
}

export function validateGoogleReviewUrl(raw: string): ValidationResult {
  const baseResult = validateUrlInput(raw);
  if (!baseResult.isValid) {
    return baseResult;
  }

  try {
    const parsed = new URL(baseResult.normalizedValue);
    if (!isSupportedGoogleReviewHost(parsed)) {
      return {
        isValid: false,
        isEmpty: false,
        normalizedValue: '',
        error:
          'Enter a valid Google Maps or Google Business Profile review link (e.g., g.page/r/.../review, maps.app.goo.gl/..., or search.google.com/local/writereview?placeid=...).',
      };
    }

    return baseResult;
  } catch {
    return {
      isValid: false,
      isEmpty: false,
      normalizedValue: '',
      error: 'Enter a valid Google review link.',
    };
  }
}
