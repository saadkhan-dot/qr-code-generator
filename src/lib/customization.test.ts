import { describe, expect, it } from 'vitest';
import {
  clampLogoSize,
  CORNER_DOT_OPTIONS,
  CORNER_SQUARE_OPTIONS,
  DEFAULT_CUSTOMIZATION,
  DEFAULT_LOGO_SIZE_PERCENT,
  detectImageSignature,
  DOT_STYLE_OPTIONS,
  getErrorCorrectionLevel,
  isValidHexColor,
  MAX_LOGO_FILE_BYTES,
  MAX_LOGO_SIZE_PERCENT,
  normalizeHexColor,
  validateLogoDimensions,
  validateLogoFile,
} from './customization';

describe('color normalization and defaults', () => {
  it('uses black-on-white square defaults', () => {
    expect(DEFAULT_CUSTOMIZATION.foregroundColor).toBe('#000000');
    expect(DEFAULT_CUSTOMIZATION.backgroundColor).toBe('#ffffff');
    expect(DEFAULT_CUSTOMIZATION.dotStyle).toBe('square');
    expect(DEFAULT_CUSTOMIZATION.cornerSquareStyle).toBe('square');
    expect(DEFAULT_CUSTOMIZATION.cornerDotStyle).toBe('square');
    expect(DEFAULT_CUSTOMIZATION.logo).toBeNull();
  });

  it('validates and normalizes 3-digit and 6-digit hex colors', () => {
    expect(normalizeHexColor('#ABC')).toBe('#aabbcc');
    expect(normalizeHexColor('1e3a8a')).toBe('#1e3a8a');
    expect(isValidHexColor('#000000')).toBe(true);
    expect(isValidHexColor('#12')).toBe(false);
    expect(isValidHexColor('#zzzzzz')).toBe(false);
    expect(normalizeHexColor('red')).toBeNull();
  });
});

describe('supported styles and error correction', () => {
  it('exposes supported dot and corner style options', () => {
    expect(DOT_STYLE_OPTIONS.map((o) => o.value)).toEqual(['square', 'rounded', 'dots', 'classy-rounded']);
    expect(CORNER_SQUARE_OPTIONS.map((o) => o.value)).toEqual(['square', 'extra-rounded', 'dot']);
    expect(CORNER_DOT_OPTIONS.map((o) => o.value)).toEqual(['square', 'dot']);
  });

  it('switches error correction between M and H based on logo presence', () => {
    expect(getErrorCorrectionLevel(false)).toBe('M');
    expect(getErrorCorrectionLevel(true)).toBe('H');
  });
});

describe('logo validation and sizing', () => {
  it('enforces default (15%) and maximum (20%) logo size bounds', () => {
    expect(DEFAULT_LOGO_SIZE_PERCENT).toBe(15);
    expect(MAX_LOGO_SIZE_PERCENT).toBe(20);
    expect(clampLogoSize(25)).toBe(20);
    expect(clampLogoSize(5)).toBe(10);
    expect(clampLogoSize(18)).toBe(18);
  });

  it('accepts valid PNG and JPEG files up to 2 MB', () => {
    expect(validateLogoFile({ type: 'image/png', size: 1024 })).toEqual({ valid: true });
    expect(validateLogoFile({ type: 'image/jpeg', size: MAX_LOGO_FILE_BYTES })).toEqual({ valid: true });
  });

  it('rejects files over 2 MB, empty files, and unsupported formats like SVG/GIF', () => {
    expect(validateLogoFile({ type: 'image/png', size: MAX_LOGO_FILE_BYTES + 1 }).valid).toBe(false);
    expect(validateLogoFile({ type: 'image/png', size: 0 }).valid).toBe(false);
    expect(validateLogoFile({ type: 'image/svg+xml', size: 1024 }).valid).toBe(false);
    expect(validateLogoFile({ type: 'image/gif', size: 1024 }).valid).toBe(false);
  });

  it('detects actual PNG/JPEG magic bytes and rejects disguised GIF/SVG bytes', () => {
    expect(detectImageSignature(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png');
    expect(detectImageSignature(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(detectImageSignature(new TextEncoder().encode('GIF89a...'))).toBeNull();
    expect(detectImageSignature(new TextEncoder().encode('<svg></svg>'))).toBeNull();
    expect(detectImageSignature(new Uint8Array([]))).toBeNull();
  });

  it('rejects zero or excessively large decoded dimensions', () => {
    expect(validateLogoDimensions(512, 512)).toEqual({ valid: true });
    expect(validateLogoDimensions(4000, 4000)).toEqual({ valid: true });
    expect(validateLogoDimensions(0, 100).valid).toBe(false);
    expect(validateLogoDimensions(6000, 6000).valid).toBe(false);
  });
});
