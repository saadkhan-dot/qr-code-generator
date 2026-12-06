import type { LogoConfig } from '../types/customization';
import { clampLogoSize, DEFAULT_LOGO_SIZE_PERCENT } from './customization';

export type LogoCategory =
  | 'Social Media'
  | 'Business'
  | 'Communication'
  | 'Location'
  | 'Utilities'
  | 'Payments';

export const LOGO_CATEGORIES: LogoCategory[] = [
  'Social Media',
  'Business',
  'Communication',
  'Location',
  'Utilities',
  'Payments',
];

export interface GalleryLogoItem {
  id: string;
  name: string;
  category: LogoCategory;
  keywords: string[];
  dataUrl: string;
}

function makeIconDataUrl(bgHex: string, innerSvg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect x="2" y="2" width="60" height="60" rx="16" fill="${bgHex}"/>${innerSvg}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const LOGO_GALLERY_ITEMS: GalleryLogoItem[] = [
  // Social Media (3)
  {
    id: 'social-share',
    name: 'Share',
    category: 'Social Media',
    keywords: ['social', 'network', 'share', 'post'],
    dataUrl: makeIconDataUrl(
      '#2563eb',
      '<circle cx="42" cy="18" r="6" fill="#fff"/><circle cx="20" cy="32" r="6" fill="#fff"/><circle cx="42" cy="46" r="6" fill="#fff"/><path d="M25 29l12-8M25 35l12 8" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
    ),
  },
  {
    id: 'social-video',
    name: 'Video',
    category: 'Social Media',
    keywords: ['video', 'play', 'youtube', 'reel', 'media'],
    dataUrl: makeIconDataUrl(
      '#dc2626',
      '<path d="M25 20l22 12-22 12V20z" fill="#fff"/>'
    ),
  },
  {
    id: 'social-camera',
    name: 'Camera',
    category: 'Social Media',
    keywords: ['photo', 'instagram', 'picture', 'camera'],
    dataUrl: makeIconDataUrl(
      '#db2777',
      '<rect x="14" y="20" width="36" height="26" rx="6" fill="none" stroke="#fff" stroke-width="4"/><circle cx="32" cy="33" r="7" fill="none" stroke="#fff" stroke-width="4"/><circle cx="43" cy="25" r="2" fill="#fff"/>'
    ),
  },

  // Business (3)
  {
    id: 'biz-briefcase',
    name: 'Business',
    category: 'Business',
    keywords: ['work', 'company', 'office', 'briefcase'],
    dataUrl: makeIconDataUrl(
      '#0f172a',
      '<rect x="14" y="22" width="36" height="24" rx="4" fill="none" stroke="#fff" stroke-width="4"/><path d="M24 22v-4a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v4" fill="none" stroke="#fff" stroke-width="4"/>'
    ),
  },
  {
    id: 'biz-store',
    name: 'Storefront',
    category: 'Business',
    keywords: ['shop', 'store', 'retail', 'cafe', 'restaurant'],
    dataUrl: makeIconDataUrl(
      '#059669',
      '<path d="M14 26l4-10h28l4 10H14zM18 26v22h28V26" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><rect x="27" y="34" width="10" height="14" fill="#fff"/>'
    ),
  },
  {
    id: 'biz-vcard',
    name: 'Contact Card',
    category: 'Business',
    keywords: ['vcard', 'contact', 'profile', 'person'],
    dataUrl: makeIconDataUrl(
      '#4f46e5',
      '<circle cx="32" cy="24" r="7" fill="#fff"/><path d="M18 46c0-7 6-11 14-11s14 4 14 11" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
    ),
  },

  // Communication (3)
  {
    id: 'comm-email',
    name: 'Email',
    category: 'Communication',
    keywords: ['mail', 'email', 'envelope', 'inbox'],
    dataUrl: makeIconDataUrl(
      '#0284c7',
      '<rect x="13" y="19" width="38" height="26" rx="4" fill="none" stroke="#fff" stroke-width="4"/><path d="M15 21l17 13 17-13" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
    ),
  },
  {
    id: 'comm-phone',
    name: 'Phone',
    category: 'Communication',
    keywords: ['call', 'phone', 'telephone', 'support'],
    dataUrl: makeIconDataUrl(
      '#16a34a',
      '<path d="M21 16h6l3 8-4 3a20 20 0 0 0 11 11l3-4 8 3v6a4 4 0 0 1-4 4C27 47 17 37 17 20a4 4 0 0 1 4-4z" fill="#fff"/>'
    ),
  },
  {
    id: 'comm-chat',
    name: 'Chat',
    category: 'Communication',
    keywords: ['message', 'chat', 'sms', 'support'],
    dataUrl: makeIconDataUrl(
      '#0d9488',
      '<path d="M14 18h36v22H28l-10 8v-8h-4V18z" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>'
    ),
  },

  // Location (3)
  {
    id: 'loc-pin',
    name: 'Map Pin',
    category: 'Location',
    keywords: ['map', 'location', 'review', 'directions', 'place'],
    dataUrl: makeIconDataUrl(
      '#e11d48',
      '<path d="M32 13a13 13 0 0 0-13 13c0 10 13 24 13 24s13-14 13-24a13 13 0 0 0-13-13z" fill="#fff"/><circle cx="32" cy="26" r="5" fill="#e11d48"/>'
    ),
  },
  {
    id: 'loc-compass',
    name: 'Directions',
    category: 'Location',
    keywords: ['navigate', 'compass', 'route', 'travel'],
    dataUrl: makeIconDataUrl(
      '#ea580c',
      '<circle cx="32" cy="32" r="18" fill="none" stroke="#fff" stroke-width="4"/><path d="M39 25l-4 11-11 4 4-11 11-4z" fill="#fff"/>'
    ),
  },
  {
    id: 'loc-globe',
    name: 'Website',
    category: 'Location',
    keywords: ['web', 'url', 'globe', 'internet', 'site'],
    dataUrl: makeIconDataUrl(
      '#1d4ed8',
      '<circle cx="32" cy="32" r="17" fill="none" stroke="#fff" stroke-width="3.5"/><ellipse cx="32" cy="32" rx="8" ry="17" fill="none" stroke="#fff" stroke-width="3"/><path d="M15 32h34" stroke="#fff" stroke-width="3"/>'
    ),
  },

  // Utilities (3)
  {
    id: 'util-wifi',
    name: 'Wi-Fi',
    category: 'Utilities',
    keywords: ['wifi', 'internet', 'network', 'wireless'],
    dataUrl: makeIconDataUrl(
      '#0369a1',
      '<path d="M14 25a26 26 0 0 1 36 0M20 33a17 17 0 0 1 24 0M26 41a9 9 0 0 1 12 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="47" r="3" fill="#fff"/>'
    ),
  },
  {
    id: 'util-link',
    name: 'Link',
    category: 'Utilities',
    keywords: ['url', 'link', 'chain', 'shortcut'],
    dataUrl: makeIconDataUrl(
      '#334155',
      '<path d="M26 38l12-12M23 30l-4 4a7 7 0 0 0 10 10l4-4M41 34l4-4a7 7 0 0 0-10-10l-4 4" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
    ),
  },
  {
    id: 'util-menu',
    name: 'Menu / Doc',
    category: 'Utilities',
    keywords: ['menu', 'document', 'pdf', 'list', 'text'],
    dataUrl: makeIconDataUrl(
      '#7c3aed',
      '<rect x="18" y="14" width="28" height="36" rx="4" fill="none" stroke="#fff" stroke-width="4"/><path d="M25 25h14M25 33h14M25 41h9" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>'
    ),
  },

  // Payments (3)
  {
    id: 'pay-rupee',
    name: 'Rupee Pay',
    category: 'Payments',
    keywords: ['upi', 'inr', 'rupee', 'pay', 'payment'],
    dataUrl: makeIconDataUrl(
      '#15803d',
      '<path d="M22 18h20M22 26h20M22 18h7a7 7 0 0 1 0 14H22l15 15" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
    ),
  },
  {
    id: 'pay-card',
    name: 'Card Pay',
    category: 'Payments',
    keywords: ['card', 'payment', 'checkout', 'bank'],
    dataUrl: makeIconDataUrl(
      '#0f766e',
      '<rect x="13" y="19" width="38" height="26" rx="4" fill="none" stroke="#fff" stroke-width="4"/><path d="M13 27h38" stroke="#fff" stroke-width="4"/>'
    ),
  },
  {
    id: 'pay-wallet',
    name: 'Wallet',
    category: 'Payments',
    keywords: ['wallet', 'money', 'cash', 'pay'],
    dataUrl: makeIconDataUrl(
      '#b45309',
      '<rect x="14" y="18" width="36" height="28" rx="5" fill="none" stroke="#fff" stroke-width="4"/><circle cx="41" cy="32" r="3" fill="#fff"/>'
    ),
  },
];

export function filterLogoGallery(category: LogoCategory | 'All', query: string): GalleryLogoItem[] {
  const normalizedQuery = query.trim().toLowerCase();

  return LOGO_GALLERY_ITEMS.filter((item) => {
    if (category !== 'All' && item.category !== category) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery) ||
      item.keywords.some((kw) => kw.includes(normalizedQuery))
    );
  });
}

export function createLogoFromGalleryItem(
  item: GalleryLogoItem,
  sizePercent = DEFAULT_LOGO_SIZE_PERCENT
): LogoConfig {
  return {
    dataUrl: item.dataUrl,
    fileName: `${item.name} (Gallery)`,
    sizePercent: clampLogoSize(sizePercent),
    galleryId: item.id,
  };
}
