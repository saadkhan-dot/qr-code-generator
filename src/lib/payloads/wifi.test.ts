import { describe, expect, it } from 'vitest';
import { buildWifiPayload, escapeWifiField, validateWifiInput } from './wifi';

describe('escapeWifiField', () => {
  it('escapes backslash, semicolon, comma, colon, and double quote', () => {
    expect(escapeWifiField('a\\b;c,d:e"f')).toBe('a\\\\b\\;c\\,d\\:e\\"f');
  });
});

describe('buildWifiPayload & validateWifiInput', () => {
  it('builds WPA/WPA2 payload', () => {
    const result = validateWifiInput({
      ssid: 'CafeGuest',
      password: 'secret123',
      security: 'WPA',
      hidden: false,
    });
    expect(result.isValid).toBe(true);
    expect(result.normalizedValue).toBe('WIFI:T:WPA;S:CafeGuest;P:secret123;H:false;;');
  });

  it('builds WEP payload', () => {
    const result = validateWifiInput({
      ssid: 'LegacyNet',
      password: 'wepkey',
      security: 'WEP',
      hidden: false,
    });
    expect(result.isValid).toBe(true);
    expect(result.normalizedValue).toBe('WIFI:T:WEP;S:LegacyNet;P:wepkey;H:false;;');
  });

  it('builds Open network payload and omits password even if provided', () => {
    const payload = buildWifiPayload({
      ssid: 'PublicWiFi',
      password: 'should-not-appear',
      security: 'nopass',
      hidden: false,
    });
    expect(payload).toBe('WIFI:T:nopass;S:PublicWiFi;H:false;;');
    expect(payload).not.toContain('should-not-appear');
    expect(payload).not.toContain(';P:');
  });

  it('supports hidden network flag', () => {
    const result = validateWifiInput({
      ssid: 'HiddenNet',
      password: 'pass',
      security: 'WPA',
      hidden: true,
    });
    expect(result.isValid).toBe(true);
    expect(result.normalizedValue).toBe('WIFI:T:WPA;S:HiddenNet;P:pass;H:true;;');
  });

  it('rejects empty SSID', () => {
    const emptyBoth = validateWifiInput({
      ssid: '',
      password: '',
      security: 'WPA',
      hidden: false,
    });
    expect(emptyBoth.isValid).toBe(false);
    expect(emptyBoth.isEmpty).toBe(true);

    const missingSsidWithPassword = validateWifiInput({
      ssid: '   ',
      password: 'secret',
      security: 'WPA',
      hidden: false,
    });
    expect(missingSsidWithPassword.isValid).toBe(false);
    expect(missingSsidWithPassword.fieldErrors?.ssid).toBeTruthy();
  });

  it('requires password for secured networks but allows empty password for Open', () => {
    const missingPass = validateWifiInput({
      ssid: 'OfficeNet',
      password: '',
      security: 'WPA',
      hidden: false,
    });
    expect(missingPass.isValid).toBe(false);
    expect(missingPass.fieldErrors?.password).toBeTruthy();

    const openValid = validateWifiInput({
      ssid: 'LobbyOpen',
      password: '',
      security: 'nopass',
      hidden: false,
    });
    expect(openValid.isValid).toBe(true);
  });

  it('escapes special characters in SSID and password', () => {
    const result = validateWifiInput({
      ssid: 'My;Home:Net',
      password: 'p@ss,1"2\\3',
      security: 'WPA',
      hidden: false,
    });
    expect(result.isValid).toBe(true);
    expect(result.normalizedValue).toBe('WIFI:T:WPA;S:My\\;Home\\:Net;P:p@ss\\,1\\"2\\\\3;H:false;;');
  });
});
