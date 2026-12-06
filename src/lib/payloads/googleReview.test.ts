import { describe, expect, it } from 'vitest';
import { buildDownloadFilename } from '../validators';
import { validateGoogleReviewUrl } from './googleReview';

describe('validateGoogleReviewUrl', () => {
  it('handles empty and whitespace-only input', () => {
    expect(validateGoogleReviewUrl('')).toEqual({
      isValid: false,
      isEmpty: true,
      normalizedValue: '',
    });
    expect(validateGoogleReviewUrl('   ')).toEqual({
      isValid: false,
      isEmpty: true,
      normalizedValue: '',
    });
  });

  it('accepts direct g.page and writereview links and preserves exact query parameters', () => {
    const gpage = 'https://g.page/r/CdE123abcXYZ/review';
    expect(validateGoogleReviewUrl(gpage)).toEqual({
      isValid: true,
      isEmpty: false,
      normalizedValue: gpage,
      notice: undefined,
    });

    const writeReview = 'https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4&hl=en';
    expect(validateGoogleReviewUrl(writeReview).normalizedValue).toBe(writeReview);
  });

  it('accepts Google Maps short links and preserves URL encoding', () => {
    const shortApp = 'https://maps.app.goo.gl/abc123XYZ';
    expect(validateGoogleReviewUrl(shortApp).normalizedValue).toBe(shortApp);

    const legacyShort = 'https://goo.gl/maps/xyz789';
    expect(validateGoogleReviewUrl(legacyShort).normalizedValue).toBe(legacyShort);

    const encodedPlace = 'https://www.google.com/maps/place/Caf%C3%A9+One/@37.77,-122.41,17z?entry=ttu&g_ep=Egoy%3D';
    expect(validateGoogleReviewUrl(encodedPlace).normalizedValue).toBe(encodedPlace);
  });

  it('auto-prepends https:// when protocol is omitted on a valid Google review host', () => {
    const result = validateGoogleReviewUrl('g.page/r/demo-biz/review');
    expect(result.isValid).toBe(true);
    expect(result.normalizedValue).toBe('https://g.page/r/demo-biz/review');
    expect(result.notice).toBeTruthy();
  });

  it('rejects malformed URLs and non-Google domains', () => {
    expect(validateGoogleReviewUrl('not a url').isValid).toBe(false);
    expect(validateGoogleReviewUrl('https://example.com/review').isValid).toBe(false);
    expect(validateGoogleReviewUrl('https://goo.gl/not-maps').isValid).toBe(false);
  });

  it('generates clean download filename', () => {
    expect(buildDownloadFilename('google-review', 'https://g.page/r/demo/review')).toBe('qr-google-review');
  });
});
