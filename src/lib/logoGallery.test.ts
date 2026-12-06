import { describe, expect, it } from 'vitest';
import { DEFAULT_CUSTOMIZATION } from './customization';
import {
  createLogoFromGalleryItem,
  filterLogoGallery,
  LOGO_CATEGORIES,
  LOGO_GALLERY_ITEMS,
} from './logoGallery';
import { getQrOptions } from './qr';

describe('logoGallery', () => {
  it('bundles 18 local SVG data-URL icons across 6 categories with zero external URLs', () => {
    expect(LOGO_CATEGORIES).toHaveLength(6);
    expect(LOGO_GALLERY_ITEMS).toHaveLength(18);
    for (const item of LOGO_GALLERY_ITEMS) {
      expect(item.dataUrl.startsWith('data:image/svg+xml;utf8,')).toBe(true);
      expect(item.dataUrl).not.toContain('http://');
      expect(item.dataUrl).not.toContain('https://');
    }
  });

  it('filters icons by category and search query', () => {
    expect(filterLogoGallery('Payments', '')).toHaveLength(3);
    expect(filterLogoGallery('All', 'wifi').map((i) => i.id)).toEqual(['util-wifi']);
    expect(filterLogoGallery('Location', 'review').map((i) => i.id)).toEqual(['loc-pin']);
    expect(filterLogoGallery('Business', 'nonexistent')).toHaveLength(0);
  });

  it('creates LogoConfig from gallery item and activates EC H in getQrOptions', () => {
    const logo = createLogoFromGalleryItem(LOGO_GALLERY_ITEMS[0], 18);
    expect(logo.galleryId).toBe(LOGO_GALLERY_ITEMS[0].id);
    expect(logo.sizePercent).toBe(18);

    const withLogo = getQrOptions('https://example.com', { ...DEFAULT_CUSTOMIZATION, logo });
    expect(withLogo.qrOptions?.errorCorrectionLevel).toBe('H');
    expect(withLogo.image).toBe(logo.dataUrl);

    const withoutLogo = getQrOptions('https://example.com', DEFAULT_CUSTOMIZATION);
    expect(withoutLogo.qrOptions?.errorCorrectionLevel).toBe('M');
    expect(withoutLogo.image).toBeUndefined();
  });
});
