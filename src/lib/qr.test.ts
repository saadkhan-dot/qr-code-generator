import { describe, expect, it } from 'vitest';
import { DEFAULT_CUSTOMIZATION } from './customization';
import {
  DEFAULT_PNG_RESOLUTION,
  encodeUtf8ForQr,
  exportQrCode,
  getDefaultQrOptions,
  getExportMimeType,
  getQrOptions,
  getQrStylingExtension,
  isWebpEncodingSupported,
  PNG_RESOLUTION_OPTIONS,
} from './qr';

describe('getDefaultQrOptions', () => {
  it('uses clean black-on-white square defaults with quiet zone', () => {
    const opts = getDefaultQrOptions('https://example.com', 280, 'svg');
    expect(opts.data).toBe('https://example.com');
    expect(opts.width).toBe(280);
    expect(opts.height).toBe(280);
    expect(opts.type).toBe('svg');
    expect(opts.margin).toBeGreaterThanOrEqual(12);
    expect(opts.qrOptions?.errorCorrectionLevel).toBe('M');
    expect(opts.dotsOptions).toEqual({ color: '#000000', type: 'square' });
    expect(opts.backgroundOptions).toEqual({ color: '#ffffff' });
    expect(opts.cornersSquareOptions).toEqual({ color: '#000000', type: 'square' });
    expect(opts.cornersDotOptions).toEqual({ color: '#000000', type: 'square' });
  });
});

describe('getQrOptions with customization', () => {
  it('applies custom colors, dot styles, corner styles, and upgrades error correction for logos', () => {
    const opts = getQrOptions(
      'https://example.com',
      {
        ...DEFAULT_CUSTOMIZATION,
        foregroundColor: '#1e3a8a',
        backgroundColor: '#f8fafc',
        themeId: 'custom',
        dotStyle: 'dots',
        cornerSquareStyle: 'extra-rounded',
        cornerDotStyle: 'dot',
        logo: {
          dataUrl: 'data:image/png;base64,AAA=',
          fileName: 'logo.png',
          sizePercent: 18,
        },
      },
      512,
      'svg'
    );

    expect(opts.qrOptions?.errorCorrectionLevel).toBe('H');
    expect(opts.image).toBe('data:image/png;base64,AAA=');
    expect(opts.imageOptions?.hideBackgroundDots).toBe(true);
    expect(opts.imageOptions?.imageSize).toBe(0.18);
    expect(opts.dotsOptions).toEqual({ color: '#1e3a8a', type: 'dots' });
    expect(opts.backgroundOptions).toEqual({ color: '#f8fafc' });
    expect(opts.cornersSquareOptions).toEqual({ color: '#1e3a8a', type: 'extra-rounded' });
    expect(opts.cornersDotOptions).toEqual({ color: '#1e3a8a', type: 'dot' });
  });

  it('reverts error correction to M when logo is removed', () => {
    const opts = getQrOptions('https://example.com', DEFAULT_CUSTOMIZATION, 280, 'svg');
    expect(opts.qrOptions?.errorCorrectionLevel).toBe('M');
    expect(opts.image).toBeUndefined();
  });
});

describe('exportQrCode & PNG resolutions', () => {
  it('supports 512, 1024 (default), and 2048 PNG resolutions', () => {
    expect(DEFAULT_PNG_RESOLUTION).toBe(1024);
    expect(PNG_RESOLUTION_OPTIONS).toEqual([512, 1024, 2048]);
  });

  it('encodes multi-byte UTF-8 characters into single-byte code units for qr-code-styling', () => {
    expect(encodeUtf8ForQr('https://example.com')).toBe('https://example.com');
    const encoded = encodeUtf8ForQr('Café ☕');
    const bytes = Uint8Array.from(encoded, (ch) => ch.charCodeAt(0));
    expect(new TextDecoder().decode(bytes)).toBe('Café ☕');
  });

  it('maps export formats to correct MIME types and qr-code-styling extensions', () => {
    expect(getExportMimeType('png')).toBe('image/png');
    expect(getExportMimeType('jpg')).toBe('image/jpeg');
    expect(getExportMimeType('webp')).toBe('image/webp');
    expect(getExportMimeType('svg')).toBe('image/svg+xml');
    expect(getQrStylingExtension('jpg')).toBe('jpeg');
    expect(getQrStylingExtension('webp')).toBe('webp');
  });

  it('rejects WebP export gracefully when browser WebP encoding is unsupported', async () => {
    expect(isWebpEncodingSupported()).toBe(false);
    await expect(exportQrCode('https://example.com', 'webp', 'test')).rejects.toThrow(
      'WebP export is not supported in this browser'
    );
  });

  it('rejects empty data across all formats', async () => {
    for (const fmt of ['png', 'jpg', 'webp', 'svg'] as const) {
      await expect(exportQrCode('', fmt, 'test')).rejects.toThrow('Cannot export an empty QR code.');
    }
  });
});
