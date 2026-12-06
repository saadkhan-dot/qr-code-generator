import { describe, expect, it } from 'vitest';
import { DEFAULT_CUSTOMIZATION } from './customization';
import {
  assessContrast,
  assessQrReliability,
  calculateQrMetrics,
  calculateQuietZoneMargin,
  validateQrCapacity,
} from './reliability';
import { PRESET_THEMES } from './themes';

describe('assessContrast', () => {
  it('rates default black-on-white as 21:1 good with no warnings', () => {
    const result = assessContrast('#000000', '#ffffff');
    expect(result.contrastRatio).toBe(21);
    expect(result.isReversed).toBe(false);
    expect(result.level).toBe('good');
    expect(result.warnings).toHaveLength(0);
  });

  it('rates all 5 preset themes as good with zero contrast warnings', () => {
    for (const theme of PRESET_THEMES) {
      const result = assessContrast(theme.foregroundColor, theme.backgroundColor);
      expect(result.level).toBe('good');
      expect(result.isReversed).toBe(false);
      expect(result.contrastRatio).toBeGreaterThanOrEqual(4.5);
      expect(result.warnings).toHaveLength(0);
    }
  });

  it('warns on similar foreground and background colors', () => {
    const result = assessContrast('#777777', '#888888');
    expect(result.level).toBe('poor');
    expect(result.contrastRatio).toBeLessThan(3);
    expect(result.warnings.some((w) => w.includes('Very low contrast'))).toBe(true);
  });

  it('warns when foreground is lighter than background (reversed)', () => {
    const result = assessContrast('#ffffff', '#000000');
    expect(result.isReversed).toBe(true);
    expect(result.level).toBe('caution');
    expect(result.warnings.some((w) => w.includes('lighter than background'))).toBe(true);
  });

  it('handles invalid hex colors safely', () => {
    const result = assessContrast('invalid', '#ffffff');
    expect(result.level).toBe('poor');
    expect(result.warnings).toHaveLength(1);
  });
});

describe('quiet zone & density calculations', () => {
  it('guarantees at least 4 modules of quiet zone for short, dense, and logo QRs', () => {
    const shortMetrics = calculateQrMetrics('https://a.co', 'M', 280);
    expect(shortMetrics.quietZoneModules).toBeGreaterThanOrEqual(4);

    const densePayload = 'BEGIN:VCARD\r\nVERSION:3.0\r\nN:Hamilton-Smith;Alexander;;;\r\nFN:Alexander Hamilton-Smith\r\nORG:Global Innovations; R&D, Inc.\r\nTITLE:Principal Architect\r\nTEL;TYPE=CELL:+1 (415) 890-1234\r\nEMAIL;TYPE=INTERNET:alex.hamilton@enterprise-corp.io\r\nURL:https://enterprise-corp.io/team/alex\r\nEND:VCARD';
    const denseMetrics = calculateQrMetrics(densePayload, 'M', 1024);
    expect(denseMetrics.quietZoneModules).toBeGreaterThanOrEqual(4);
    expect(denseMetrics.marginPx).toBeLessThan(calculateQuietZoneMargin(1024, 21));

    const logoMetrics = calculateQrMetrics(densePayload, 'H', 1024);
    expect(logoMetrics.quietZoneModules).toBeGreaterThanOrEqual(4);
    expect(logoMetrics.version).toBeGreaterThanOrEqual(denseMetrics.version);
  });

  it('assesses short URL, long URL, multiline text, Wi-Fi, and dense vCard', () => {
    const shortUrl = assessQrReliability('https://example.com', DEFAULT_CUSTOMIZATION, 1024);
    expect(shortUrl.warnings).toHaveLength(0);

    const longUrl = assessQrReliability(
      'https://example.com/events/2026/spring-conference/register?utm_source=flyer&utm_medium=print&ref=table12',
      DEFAULT_CUSTOMIZATION,
      1024
    );
    expect(longUrl.metrics.version).toBeGreaterThan(shortUrl.metrics.version);

    const multilineText = assessQrReliability('Line 1\nLine 2\nLine 3\nLine 4', DEFAULT_CUSTOMIZATION, 1024);
    expect(multilineText.metrics.moduleCount).toBeGreaterThanOrEqual(21);

    const wifi = assessQrReliability('WIFI:T:WPA;S:CafeGuest;P:SuperSecret123;H:false;;', DEFAULT_CUSTOMIZATION, 1024);
    expect(wifi.metrics.moduleCount).toBeGreaterThanOrEqual(25);

    const denseVcard512 = assessQrReliability(
      'BEGIN:VCARD\r\nVERSION:3.0\r\nN:Hamilton-Smith;Alexander;;;\r\nFN:Alexander Hamilton-Smith\r\nORG:Global Innovations; R&D, Inc.\r\nTITLE:Principal Architect\r\nTEL;TYPE=CELL:+1 (415) 890-1234\r\nEMAIL;TYPE=INTERNET:alex.hamilton@enterprise-corp.io\r\nURL:https://enterprise-corp.io/team/alex\r\nEND:VCARD',
      {
        ...DEFAULT_CUSTOMIZATION,
        dotStyle: 'dots',
        logo: { dataUrl: 'data:image/png;base64,AAA=', fileName: 'logo.png', sizePercent: 20 },
      },
      512
    );
    expect(denseVcard512.warnings.some((w) => w.includes('Dense QR payload'))).toBe(true);
    expect(denseVcard512.warnings.some((w) => w.includes('Small module size'))).toBe(true);
    expect(denseVcard512.warnings.some((w) => w.includes('Logo size is 20%'))).toBe(true);
  });
});

describe('validateQrCapacity', () => {
  it('accepts normal-sized text at EC M and EC H', () => {
    expect(validateQrCapacity('Hello world!', 'M').fits).toBe(true);
    expect(validateQrCapacity('Hello world!', 'H').fits).toBe(true);
  });

  it('accepts payloads right at actual Version 40 maximum capacity', () => {
    expect(validateQrCapacity('a'.repeat(2331), 'M').fits).toBe(true);
    expect(validateQrCapacity('a'.repeat(1273), 'H').fits).toBe(true);
    expect(validateQrCapacity('A'.repeat(3391), 'M').fits).toBe(true);
    expect(validateQrCapacity('9'.repeat(5596), 'M').fits).toBe(true);
  });

  it('rejects payloads exceeding EC M and EC H capacities', () => {
    const overM = validateQrCapacity('a'.repeat(3000), 'M');
    expect(overM.fits).toBe(false);
    expect(overM.error).toContain('2331');

    const overH = validateQrCapacity('a'.repeat(1274), 'H');
    expect(overH.fits).toBe(false);
    expect(overH.error).toContain('remove the logo');
  });

  it('measures UTF-8 byte length for Unicode and emoji payloads rather than string.length', () => {
    // '☕' is 3 UTF-8 bytes: 424 * 3 = 1272 <= 1273 (fits EC H), 425 * 3 = 1275 > 1273 (overflows EC H)
    expect(validateQrCapacity('☕'.repeat(424), 'H').fits).toBe(true);
    const overEmojiH = validateQrCapacity('☕'.repeat(425), 'H');
    expect(overEmojiH.fits).toBe(false);
    expect(overEmojiH.encodedLength).toBe(1275);
  });
});
