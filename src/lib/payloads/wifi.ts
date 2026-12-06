import type { ValidationResult, WifiInput } from '../../types/qr';

const WIFI_SPECIAL_CHARS_REGEX = /([\\;,:"])/g;

export function escapeWifiField(value: string): string {
  return value.replace(WIFI_SPECIAL_CHARS_REGEX, '\\$1');
}

export function buildWifiPayload(input: WifiInput): string {
  const ssid = escapeWifiField(input.ssid.trim());
  const hidden = input.hidden ? 'true' : 'false';

  if (input.security === 'nopass') {
    return `WIFI:T:nopass;S:${ssid};H:${hidden};;`;
  }

  const password = escapeWifiField(input.password);
  return `WIFI:T:${input.security};S:${ssid};P:${password};H:${hidden};;`;
}

export function validateWifiInput(input: WifiInput): ValidationResult {
  const trimmedSsid = input.ssid.trim();
  const hasPassword = input.password.length > 0;
  const requiresPassword = input.security !== 'nopass';

  if (!trimmedSsid && !hasPassword) {
    return {
      isValid: false,
      isEmpty: true,
      normalizedValue: '',
    };
  }

  const fieldErrors: Record<string, string> = {};

  if (!trimmedSsid) {
    fieldErrors.ssid = 'Network name (SSID) is required.';
  }

  if (requiresPassword && !hasPassword) {
    fieldErrors.password = 'Password is required for secured networks.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      isValid: false,
      isEmpty: false,
      normalizedValue: '',
      fieldErrors,
      error: fieldErrors.ssid ?? fieldErrors.password,
    };
  }

  return {
    isValid: true,
    isEmpty: false,
    normalizedValue: buildWifiPayload(input),
  };
}
