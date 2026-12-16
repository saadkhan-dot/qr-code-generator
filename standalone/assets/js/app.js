import {
  clampLogoSize,
  CORNER_DOT_OPTIONS,
  CORNER_SQUARE_OPTIONS,
  createDefaultCustomization,
  DOT_STYLE_OPTIONS,
  findMatchingThemeId,
  PRESET_THEMES,
  processLogoFile,
} from './customization.js';
import { DEFAULT_PNG_RESOLUTION, exportQrCode, PNG_RESOLUTION_OPTIONS } from './export.js';
import { createLogoFromGalleryItem, filterLogoGallery, LOGO_CATEGORIES } from './logo-gallery.js';
import { QrPreviewController } from './qr-generator.js';
import { buildDownloadFilename } from './qr-payloads.js';
import { DEFAULT_REVIEW_CTA, exportGoogleReviewCard } from './review-card.js';
import { buildTextPreviewSnippet, exportTextCard } from './text-card.js';
import { exportUpiCard } from './upi-card.js';
import { exportUrlCard, extractDomainFromUrl } from './url-card.js';
import { exportVcardCard } from './vcard-card.js';
import { exportWifiCard, formatWifiSecurityLabel } from './wifi-card.js';
import {
  assessQrReliability,
  MAX_UPI_NOTE_LENGTH,
  normalizeHexColor,
  validateGoogleReviewUrl,
  validateQrCapacity,
  validateTextInput,
  validateUpiInput,
  validateUrlInput,
  validateVcardInput,
  validateWifiInput,
} from './validation.js';

const TYPE_META = [
  {
    id: 'url',
    label: 'URL',
    title: 'Website URL',
    description: 'Link any webpage, digital menu, or landing page.',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
  },
  {
    id: 'upi',
    label: 'UPI Payment',
    title: 'UPI Payment',
    description: 'Static INR payment QR compatible with UPI apps.',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 4h12M6 9h12M6 4h5a4 4 0 0 1 0 8H6l9 8"/></svg>',
  },
  {
    id: 'google-review',
    label: 'Google Review',
    title: 'Google Review',
    description: 'Send customers straight to your Google Business review link.',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  },
  {
    id: 'wifi',
    label: 'Wi-Fi',
    title: 'Wi-Fi Network',
    description: 'Let guests join your wireless network with one scan.',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>',
  },
  {
    id: 'vcard',
    label: 'vCard',
    title: 'Contact Card (vCard 3.0)',
    description: 'Share contact details ready to save to any phone.',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  },
  {
    id: 'text',
    label: 'Plain Text',
    title: 'Plain Text',
    description: 'Encode any note, code, or multiline message.',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="17" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="17" y1="18" x2="3" y2="18"/></svg>',
  },
];

const INITIAL_WIFI = () => ({ ssid: '', password: '', security: 'WPA', hidden: false });
const INITIAL_VCARD = () => ({
  firstName: '', lastName: '', phone: '', email: '', organization: '', jobTitle: '', website: '',
});
const INITIAL_UPI = () => ({ vpa: '', payeeName: '', amount: '', note: '' });
const INITIAL_REVIEW = () => ({ businessName: '', ctaText: '' });
const INITIAL_WIFI_CARD_OPTIONS = () => ({
  locationName: '',
  footerMessage: '',
  showPasswordOnCard: false,
});
const INITIAL_URL_CARD_OPTIONS = () => ({ websiteTitle: '', ctaText: '' });
const INITIAL_TEXT_CARD_OPTIONS = () => ({ heading: '', intro: '' });

const state = {
  qrType: 'url',
  textValue: '',
  urlCardOptions: INITIAL_URL_CARD_OPTIONS(),
  textCardOptions: INITIAL_TEXT_CARD_OPTIONS(),
  wifiValue: INITIAL_WIFI(),
  wifiCardOptions: INITIAL_WIFI_CARD_OPTIONS(),
  vcardValue: INITIAL_VCARD(),
  upiValue: INITIAL_UPI(),
  reviewValue: INITIAL_REVIEW(),
  styleMode: 'simple',
  isCustomPanelOpen: true,
  designedCustomization: createDefaultCustomization(),
  pngResolution: DEFAULT_PNG_RESOLUTION,
  logoTab: 'gallery',
  logoCategory: 'All',
  logoSearch: '',
  isGenerating: false,
  isExporting: false,
  renderError: null,
  lastValidation: { isValid: false, isEmpty: true, normalizedValue: '' },
  tracking: {
    enabled: false,
    configured: false,
    checked: false,
    campaignName: '',
    sourceChannel: '',
    createdCampaign: null,
    lastAnalytics: null,
  },
};

const els = {
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  themeToggleLabel: document.getElementById('theme-toggle-label'),
  nav: document.getElementById('qr-type-nav'),
  heading: document.getElementById('type-heading'),
  description: document.getElementById('type-description'),
  clearBtn: document.getElementById('clear-input-btn'),
  formContainer: document.getElementById('qr-form-container'),
  generalError: document.getElementById('general-form-error'),
  generalNotice: document.getElementById('general-form-notice'),
  modeSimpleBtn: document.getElementById('mode-simple-btn'),
  modeDesignedBtn: document.getElementById('mode-designed-btn'),
  customPanel: document.getElementById('customization-panel'),
  customBody: document.getElementById('customization-body'),
  collapseCustomBtn: document.getElementById('toggle-custom-collapse-btn'),
  resetDesignBtn: document.getElementById('reset-design-btn'),
  customThemeBadge: document.getElementById('custom-theme-badge'),
  themesGrid: document.getElementById('preset-themes-grid'),
  fgPicker: document.getElementById('fg-color-picker'),
  fgHex: document.getElementById('fg-color-hex'),
  fgError: document.getElementById('fg-color-error'),
  bgPicker: document.getElementById('bg-color-picker'),
  bgHex: document.getElementById('bg-color-hex'),
  bgError: document.getElementById('bg-color-error'),
  dotGroup: document.getElementById('dot-style-group'),
  cornerSqGroup: document.getElementById('corner-square-group'),
  cornerDotGroup: document.getElementById('corner-dot-group'),
  logoHint: document.getElementById('logo-hint-text'),
  logoTabGallery: document.getElementById('logo-tab-gallery'),
  logoTabUpload: document.getElementById('logo-tab-upload'),
  logoGalleryPane: document.getElementById('logo-gallery-pane'),
  logoUploadPane: document.getElementById('logo-upload-pane'),
  logoSearch: document.getElementById('logo-gallery-search'),
  logoCatPills: document.getElementById('logo-category-pills'),
  logoGrid: document.getElementById('logo-gallery-grid'),
  logoEmpty: document.getElementById('logo-gallery-empty'),
  logoInput: document.getElementById('logo-upload-input'),
  logoUploadTrigger: document.getElementById('logo-upload-trigger'),
  activeLogoCard: document.getElementById('active-logo-card'),
  activeLogoThumb: document.getElementById('active-logo-thumb'),
  activeLogoName: document.getElementById('active-logo-name'),
  removeLogoBtn: document.getElementById('remove-logo-btn'),
  logoSlider: document.getElementById('logo-size-slider'),
  logoSizeLabel: document.getElementById('logo-size-label'),
  logoError: document.getElementById('logo-error-msg'),
  statusPill: document.getElementById('preview-status-pill'),
  upiCardShell: document.getElementById('upi-card-shell'),
  upiCardHeader: document.getElementById('upi-card-header'),
  upiCardLogoWrap: document.getElementById('upi-card-logo-wrap'),
  upiCardLogoImg: document.getElementById('upi-card-logo-img'),
  upiCardMerchant: document.getElementById('upi-card-merchant'),
  upiCardFooter: document.getElementById('upi-card-footer'),
  upiCardVpa: document.getElementById('upi-card-vpa'),
  upiCardAmountPill: document.getElementById('upi-card-amount-pill'),
  upiCardNote: document.getElementById('upi-card-note'),
  reviewCardHeader: document.getElementById('review-card-header'),
  reviewCardLogoWrap: document.getElementById('review-card-logo-wrap'),
  reviewCardLogoImg: document.getElementById('review-card-logo-img'),
  reviewCardBusiness: document.getElementById('review-card-business'),
  reviewCardCta: document.getElementById('review-card-cta'),
  reviewCardFooter: document.getElementById('review-card-footer'),
  wifiCardHeader: document.getElementById('wifi-card-header'),
  wifiCardLogoWrap: document.getElementById('wifi-card-logo-wrap'),
  wifiCardLogoImg: document.getElementById('wifi-card-logo-img'),
  wifiCardEmblem: document.getElementById('wifi-card-emblem'),
  wifiCardLocation: document.getElementById('wifi-card-location'),
  wifiCardSsid: document.getElementById('wifi-card-ssid'),
  wifiCardFooter: document.getElementById('wifi-card-footer'),
  wifiCardSecurity: document.getElementById('wifi-card-security'),
  wifiCardPasswordPill: document.getElementById('wifi-card-password-pill'),
  wifiCardPasswordText: document.getElementById('wifi-card-password-text'),
  wifiCardFooterMsg: document.getElementById('wifi-card-footer-msg'),
  vcardCardHeader: document.getElementById('vcard-card-header'),
  vcardCardLogoWrap: document.getElementById('vcard-card-logo-wrap'),
  vcardCardLogoImg: document.getElementById('vcard-card-logo-img'),
  vcardCardName: document.getElementById('vcard-card-name'),
  vcardCardRole: document.getElementById('vcard-card-role'),
  vcardCardFooter: document.getElementById('vcard-card-footer'),
  vcardCardDetails: document.getElementById('vcard-card-details'),
  vcardCardPhoneRow: document.getElementById('vcard-card-phone-row'),
  vcardCardPhone: document.getElementById('vcard-card-phone'),
  vcardCardEmailRow: document.getElementById('vcard-card-email-row'),
  vcardCardEmail: document.getElementById('vcard-card-email'),
  vcardCardWebsiteRow: document.getElementById('vcard-card-website-row'),
  vcardCardWebsite: document.getElementById('vcard-card-website'),
  urlCardHeader: document.getElementById('url-card-header'),
  urlCardLogoWrap: document.getElementById('url-card-logo-wrap'),
  urlCardLogoImg: document.getElementById('url-card-logo-img'),
  urlCardEmblem: document.getElementById('url-card-emblem'),
  urlCardTitle: document.getElementById('url-card-title'),
  urlCardFooter: document.getElementById('url-card-footer'),
  urlCardUrlPill: document.getElementById('url-card-url-pill'),
  urlCardCtaPreview: document.getElementById('url-card-cta-preview'),
  textCardHeader: document.getElementById('text-card-header'),
  textCardLogoWrap: document.getElementById('text-card-logo-wrap'),
  textCardLogoImg: document.getElementById('text-card-logo-img'),
  textCardEmblem: document.getElementById('text-card-emblem'),
  textCardHeadingPreview: document.getElementById('text-card-heading-preview'),
  textCardIntroPreview: document.getElementById('text-card-intro-preview'),
  textCardFooter: document.getElementById('text-card-footer'),
  textCardSnippet: document.getElementById('text-card-snippet'),
  previewStage: document.getElementById('preview-stage'),
  previewMount: document.getElementById('qr-preview-mount'),
  previewCaption: document.getElementById('qr-preview-caption'),
  previewMeta: document.getElementById('qr-preview-meta'),
  readabilityBox: document.getElementById('qr-readability-box'),
  readabilityList: document.getElementById('qr-readability-list'),
  upiCardExportSection: document.getElementById('upi-card-export-section'),
  cardExportTitle: document.getElementById('card-export-title'),
  qrOnlyExportLabel: document.getElementById('qr-only-export-label'),
  exportCardPngBtn: document.getElementById('export-card-png-btn'),
  exportCardJpgBtn: document.getElementById('export-card-jpg-btn'),
  exportCardWebpBtn: document.getElementById('export-card-webp-btn'),
  exportCardSvgBtn: document.getElementById('export-card-svg-btn'),
  pngResGroup: document.getElementById('png-resolution-group'),
  exportPngBtn: document.getElementById('export-png-btn'),
  exportJpgBtn: document.getElementById('export-jpg-btn'),
  exportWebpBtn: document.getElementById('export-webp-btn'),
  exportSvgBtn: document.getElementById('export-svg-btn'),
  exportError: document.getElementById('export-error-msg'),
  trackingPanel: document.getElementById('tracking-panel'),
  trackModeStaticBtn: document.getElementById('track-mode-static'),
  trackModeDynamicBtn: document.getElementById('track-mode-dynamic'),
  trackingBody: document.getElementById('tracking-body'),
  trackingHealthBanner: document.getElementById('tracking-health-banner'),
  trackCampaignName: document.getElementById('track-campaign-name'),
  trackSourceChannel: document.getElementById('track-source-channel'),
  createTrackableBtn: document.getElementById('create-trackable-btn'),
  trackCreateError: document.getElementById('track-create-error'),
  trackCreatedBox: document.getElementById('track-created-box'),
  trackCreatedUrl: document.getElementById('track-created-url'),
  trackCreatedDest: document.getElementById('track-created-dest'),
  trackCreatedSecret: document.getElementById('track-created-secret'),
  trackCopyCredsBtn: document.getElementById('track-copy-creds-btn'),
  trackSaveCredsBtn: document.getElementById('track-save-creds-btn'),
  analyticsCsvBtn: document.getElementById('analytics-csv-btn'),
  analyticsTokenInput: document.getElementById('analytics-token-input'),
  analyticsSecretInput: document.getElementById('analytics-secret-input'),
  analyticsFetchBtn: document.getElementById('analytics-fetch-btn'),
  analyticsError: document.getElementById('analytics-error'),
  analyticsResults: document.getElementById('analytics-results'),
  statCampaignName: document.getElementById('stat-campaign-name'),
  statSourceChannel: document.getElementById('stat-source-channel'),
  statTotalScans: document.getElementById('stat-total-scans'),
  statCreatedAt: document.getElementById('stat-created-at'),
  statDestinationUrl: document.getElementById('stat-destination-url'),
  statDevMobile: document.getElementById('stat-dev-mobile'),
  statDevTablet: document.getElementById('stat-dev-tablet'),
  statDevDesktop: document.getElementById('stat-dev-desktop'),
  statDevUnknown: document.getElementById('stat-dev-unknown'),
  analyticsDailyWrap: document.getElementById('analytics-daily-wrap'),
  analyticsDailyBody: document.getElementById('analytics-daily-body'),
};

const previewController = new QrPreviewController(els.previewMount);
let debounceTimer = null;

function getEffectiveCustomization() {
  return state.styleMode === 'simple' ? createDefaultCustomization() : state.designedCustomization;
}

function isUpiCardMode() {
  return state.qrType === 'upi' && state.styleMode === 'designed';
}

function isReviewCardMode() {
  return state.qrType === 'google-review' && state.styleMode === 'designed';
}

function isWifiCardMode() {
  return state.qrType === 'wifi' && state.styleMode === 'designed';
}

function isVcardCardMode() {
  return state.qrType === 'vcard' && state.styleMode === 'designed';
}

function isUrlCardMode() {
  return state.qrType === 'url' && state.styleMode === 'designed';
}

function isTextCardMode() {
  return state.qrType === 'text' && state.styleMode === 'designed';
}

function isAnyCardMode() {
  return (
    isUpiCardMode() ||
    isReviewCardMode() ||
    isWifiCardMode() ||
    isVcardCardMode() ||
    isUrlCardMode() ||
    isTextCardMode()
  );
}

function isTrackingSupportedType() {
  return state.qrType === 'url' || state.qrType === 'google-review';
}

function renderTrackingPanel() {
  const supported = isTrackingSupportedType();
  els.trackingPanel.hidden = !supported;
  if (!supported) return;

  const activeDynamic = state.tracking.enabled;
  els.trackModeStaticBtn.classList.toggle('is-active', !activeDynamic);
  els.trackModeStaticBtn.setAttribute('aria-checked', String(!activeDynamic));
  els.trackModeDynamicBtn.classList.toggle('is-active', activeDynamic);
  els.trackModeDynamicBtn.setAttribute('aria-checked', String(activeDynamic));
  els.trackingBody.hidden = !activeDynamic;

  if (!activeDynamic) return;

  if (state.tracking.checked && !state.tracking.configured) {
    els.trackingHealthBanner.textContent = 'Scan tracking is not configured on this server yet. Static QR generation remains available.';
    els.trackingHealthBanner.hidden = false;
    els.createTrackableBtn.disabled = true;
  } else {
    els.trackingHealthBanner.hidden = true;
    els.createTrackableBtn.disabled = false;
  }

  const created = state.tracking.createdCampaign;
  if (created) {
    els.trackCreatedBox.hidden = false;
    els.trackCreatedUrl.textContent = created.trackingUrl;
    els.trackCreatedDest.textContent = created.destinationUrl;
    els.trackCreatedSecret.textContent = created.managementSecret;
  } else {
    els.trackCreatedBox.hidden = true;
  }
}

function validateCurrentInput() {
  const effective = getEffectiveCustomization();
  const hasLogo = Boolean(effective.logo);
  let res;

  if (state.qrType === 'wifi') res = validateWifiInput(state.wifiValue);
  else if (state.qrType === 'vcard') res = validateVcardInput(state.vcardValue);
  else if (state.qrType === 'upi') res = validateUpiInput(state.upiValue);
  else if (state.qrType === 'google-review') res = validateGoogleReviewUrl(state.textValue);
  else if (state.qrType === 'url') res = validateUrlInput(state.textValue);
  else res = validateTextInput(state.textValue);

  if (!res.isValid || !res.normalizedValue) return res;

  if (isTrackingSupportedType() && state.tracking.enabled) {
    const created = state.tracking.createdCampaign;
    if (!created || created.destinationUrl !== res.normalizedValue) {
      return {
        isValid: false,
        isEmpty: false,
        normalizedValue: '',
        error: 'Click "Create Trackable QR" to generate a tracking link for this destination, or switch to Static QR.',
      };
    }
    res = {
      ...res,
      normalizedValue: created.trackingUrl,
      notice: `Tracking active (${created.campaignName} • ${created.sourceChannel}) — Destination: ${created.destinationUrl}`,
    };
  }

  const ecLevel = hasLogo ? 'H' : 'M';
  const capacity = validateQrCapacity(res.normalizedValue, ecLevel);
  if (!capacity.fits) {
    return { isValid: false, isEmpty: false, normalizedValue: '', error: capacity.error };
  }
  return res;
}

function getSafeCaption(validation) {
  if (!validation.isValid) return '';
  if (state.qrType === 'wifi') {
    const sec = state.wifiValue.security === 'nopass' ? 'Open' : state.wifiValue.security;
    return `Wi-Fi: ${state.wifiValue.ssid.trim()} (${sec})`;
  }
  if (state.qrType === 'vcard') {
    const fullName = [state.vcardValue.firstName.trim(), state.vcardValue.lastName.trim()].filter(Boolean).join(' ');
    const fallback = state.vcardValue.organization.trim() || state.vcardValue.phone.trim() || state.vcardValue.email.trim();
    return `Contact: ${fullName || fallback}`;
  }
  if (state.qrType === 'upi') {
    const amt = state.upiValue.amount.trim();
    return amt ? `UPI: ${state.upiValue.payeeName.trim()} (₹${amt})` : `UPI: ${state.upiValue.payeeName.trim()}`;
  }
  if (state.qrType === 'text') {
    return '';
  }
  return validation.normalizedValue;
}

function getFilenameLabel() {
  if (state.qrType === 'wifi') return state.wifiValue.ssid;
  if (state.qrType === 'vcard') return [state.vcardValue.firstName, state.vcardValue.lastName].filter(Boolean).join(' ');
  if (state.qrType === 'upi') return state.upiValue.payeeName;
  if (state.qrType === 'google-review') return state.reviewValue.businessName || undefined;
  return undefined;
}

function hasAnyInput() {
  if (state.qrType === 'wifi') {
    return (
      Object.values(state.wifiValue).some((v) => Boolean(v)) ||
      state.wifiCardOptions.locationName.length > 0 ||
      state.wifiCardOptions.footerMessage.length > 0
    );
  }
  if (state.qrType === 'vcard') return Object.values(state.vcardValue).some((v) => v.length > 0);
  if (state.qrType === 'upi') return Object.values(state.upiValue).some((v) => v.length > 0);
  if (state.qrType === 'google-review') {
    return state.textValue.length > 0 || state.reviewValue.businessName.length > 0 || state.reviewValue.ctaText.length > 0;
  }
  if (state.qrType === 'url') {
    return state.textValue.length > 0 || state.urlCardOptions.websiteTitle.length > 0 || state.urlCardOptions.ctaText.length > 0;
  }
  if (state.qrType === 'text') {
    return state.textValue.length > 0 || state.textCardOptions.heading.length > 0 || state.textCardOptions.intro.length > 0;
  }
  return state.textValue.length > 0;
}

function updateExportControls() {
  const canExport =
    state.lastValidation.isValid &&
    !state.renderError &&
    !state.isExporting &&
    !state.isGenerating;
  const cardMode = isAnyCardMode();

  els.upiCardExportSection.hidden = !cardMode;
  if (isReviewCardMode()) {
    els.cardExportTitle.textContent = 'Full Review Card';
  } else if (isWifiCardMode()) {
    els.cardExportTitle.textContent = 'Full Wi-Fi Card';
  } else if (isVcardCardMode()) {
    els.cardExportTitle.textContent = 'Full Contact Card';
  } else if (isUrlCardMode()) {
    els.cardExportTitle.textContent = 'Full Website Card';
  } else if (isTextCardMode()) {
    els.cardExportTitle.textContent = 'Full Text Card';
  } else {
    els.cardExportTitle.textContent = 'Full Merchant Card';
  }
  els.qrOnlyExportLabel.textContent = cardMode ? 'QR Code Only' : 'Image Size';

  els.exportCardPngBtn.disabled = !canExport;
  els.exportCardJpgBtn.disabled = !canExport;
  els.exportCardWebpBtn.disabled = !canExport;
  els.exportCardSvgBtn.disabled = !canExport;

  els.exportCardPngBtn.textContent = state.isExporting === 'card-png' ? 'Exporting...' : 'Card PNG';
  els.exportCardJpgBtn.textContent = state.isExporting === 'card-jpg' ? 'Exporting...' : 'Card JPG';
  els.exportCardWebpBtn.textContent = state.isExporting === 'card-webp' ? 'Exporting...' : 'Card WebP';
  els.exportCardSvgBtn.textContent = state.isExporting === 'card-svg' ? 'Exporting...' : 'Card SVG';

  els.exportPngBtn.disabled = !canExport;
  els.exportJpgBtn.disabled = !canExport;
  els.exportWebpBtn.disabled = !canExport;
  els.exportSvgBtn.disabled = !canExport;

  els.exportPngBtn.textContent = state.isExporting === 'png' ? 'Exporting...' : `Download PNG (${state.pngResolution}px)`;
  els.exportJpgBtn.textContent = state.isExporting === 'jpg' ? 'Exporting...' : `Download JPG (${state.pngResolution}px)`;
  els.exportWebpBtn.textContent = state.isExporting === 'webp' ? 'Exporting...' : `Download WebP (${state.pngResolution}px)`;
  els.exportSvgBtn.textContent = state.isExporting === 'svg' ? 'Exporting...' : 'Download SVG';
}

function syncUpiCardPreview(isValid, effective) {
  const showUpi = isValid && isUpiCardMode();
  const showReview = isValid && isReviewCardMode();
  const showWifi = isValid && isWifiCardMode();
  const showVcard = isValid && isVcardCardMode();
  const showUrl = isValid && isUrlCardMode();
  const showText = isValid && isTextCardMode();
  const showCard = showUpi || showReview || showWifi || showVcard || showUrl || showText;

  els.upiCardShell.parentElement?.classList.toggle('is-card-stage', showCard);
  els.upiCardShell.classList.toggle('is-card-active', showCard);
  els.upiCardHeader.hidden = !showUpi;
  els.upiCardFooter.hidden = !showUpi;
  els.reviewCardHeader.hidden = !showReview;
  els.reviewCardFooter.hidden = !showReview;
  els.wifiCardHeader.hidden = !showWifi;
  els.wifiCardFooter.hidden = !showWifi;
  els.vcardCardHeader.hidden = !showVcard;
  els.vcardCardFooter.hidden = !showVcard;
  els.urlCardHeader.hidden = !showUrl;
  els.urlCardFooter.hidden = !showUrl;
  els.textCardHeader.hidden = !showText;
  els.textCardFooter.hidden = !showText;

  if (!showUpi) {
    els.upiCardLogoWrap.hidden = true;
    els.upiCardLogoImg.removeAttribute('src');
  } else {
    const merchant = state.upiValue.payeeName.trim();
    const vpa = state.upiValue.vpa.trim();
    const amount = state.upiValue.amount.trim();
    const note = state.upiValue.note.trim();
    const logoUrl = effective.logo?.dataUrl || '';

    els.upiCardMerchant.textContent = merchant;
    els.upiCardVpa.textContent = vpa;

    if (logoUrl) {
      els.upiCardLogoImg.src = logoUrl;
      els.upiCardLogoWrap.hidden = false;
    } else {
      els.upiCardLogoWrap.hidden = true;
      els.upiCardLogoImg.removeAttribute('src');
    }

    if (amount) {
      els.upiCardAmountPill.textContent = `Amount: \u20B9${amount}`;
      els.upiCardAmountPill.hidden = false;
    } else {
      els.upiCardAmountPill.hidden = true;
    }

    if (note) {
      els.upiCardNote.textContent = note;
      els.upiCardNote.hidden = false;
    } else {
      els.upiCardNote.hidden = true;
    }
  }

  if (!showReview) {
    els.reviewCardLogoWrap.hidden = true;
    els.reviewCardLogoImg.removeAttribute('src');
  } else {
    const businessName = state.reviewValue.businessName.trim();
    const ctaText = state.reviewValue.ctaText.trim() || DEFAULT_REVIEW_CTA;
    const logoUrl = effective.logo?.dataUrl || '';

    if (businessName) {
      els.reviewCardBusiness.textContent = businessName;
      els.reviewCardBusiness.hidden = false;
    } else {
      els.reviewCardBusiness.hidden = true;
    }

    els.reviewCardCta.textContent = ctaText;

    if (logoUrl) {
      els.reviewCardLogoImg.src = logoUrl;
      els.reviewCardLogoWrap.hidden = false;
    } else {
      els.reviewCardLogoWrap.hidden = true;
      els.reviewCardLogoImg.removeAttribute('src');
    }
  }

  if (!showWifi) {
    els.wifiCardLogoWrap.hidden = true;
    els.wifiCardLogoImg.removeAttribute('src');
  } else {
    const ssid = state.wifiValue.ssid.trim();
    const locationName = state.wifiCardOptions.locationName.trim();
    const footerMsg = state.wifiCardOptions.footerMessage.trim();
    const showPass =
      Boolean(state.wifiCardOptions.showPasswordOnCard) &&
      state.wifiValue.security !== 'nopass' &&
      state.wifiValue.password.length > 0;
    const logoUrl = effective.logo?.dataUrl || '';

    els.wifiCardSsid.textContent = ssid;
    if (locationName) {
      els.wifiCardLocation.textContent = locationName;
      els.wifiCardLocation.hidden = false;
    } else {
      els.wifiCardLocation.hidden = true;
    }

    if (logoUrl) {
      els.wifiCardLogoImg.src = logoUrl;
      els.wifiCardLogoWrap.hidden = false;
      els.wifiCardEmblem.hidden = true;
    } else {
      els.wifiCardLogoWrap.hidden = true;
      els.wifiCardLogoImg.removeAttribute('src');
      els.wifiCardEmblem.hidden = false;
    }

    els.wifiCardSecurity.textContent = formatWifiSecurityLabel(
      state.wifiValue.security,
      state.wifiValue.hidden
    );

    if (showPass) {
      els.wifiCardPasswordText.textContent = state.wifiValue.password;
      els.wifiCardPasswordPill.hidden = false;
    } else {
      els.wifiCardPasswordText.textContent = '';
      els.wifiCardPasswordPill.hidden = true;
    }

    els.wifiCardFooterMsg.textContent =
      footerMsg || 'Point your phone camera at the QR code to join';
  }

  if (!showVcard) {
    els.vcardCardLogoWrap.hidden = true;
    els.vcardCardLogoImg.removeAttribute('src');
  } else {
    const fullName =
      [state.vcardValue.firstName.trim(), state.vcardValue.lastName.trim()]
        .filter(Boolean)
        .join(' ') ||
      state.vcardValue.organization.trim() ||
      state.vcardValue.phone.trim() ||
      state.vcardValue.email.trim();
    const roleText = [state.vcardValue.jobTitle.trim(), state.vcardValue.organization.trim()]
      .filter(Boolean)
      .join(' • ');
    const phone = state.vcardValue.phone.trim();
    const email = state.vcardValue.email.trim();
    const website = state.vcardValue.website.trim();
    const logoUrl = effective.logo?.dataUrl || '';

    els.vcardCardName.textContent = fullName;
    if (roleText) {
      els.vcardCardRole.textContent = roleText;
      els.vcardCardRole.hidden = false;
    } else {
      els.vcardCardRole.hidden = true;
    }

    if (logoUrl) {
      els.vcardCardLogoImg.src = logoUrl;
      els.vcardCardLogoWrap.hidden = false;
    } else {
      els.vcardCardLogoWrap.hidden = true;
      els.vcardCardLogoImg.removeAttribute('src');
    }

    els.vcardCardPhone.textContent = phone;
    els.vcardCardPhoneRow.hidden = !phone;
    els.vcardCardEmail.textContent = email;
    els.vcardCardEmailRow.hidden = !email;
    els.vcardCardWebsite.textContent = website;
    els.vcardCardWebsiteRow.hidden = !website;
    els.vcardCardDetails.hidden = !phone && !email && !website;
  }

  if (!showUrl) {
    els.urlCardLogoWrap.hidden = true;
    els.urlCardLogoImg.removeAttribute('src');
  } else {
    const payload = state.lastValidation.normalizedValue;
    const title = state.urlCardOptions.websiteTitle.trim() || extractDomainFromUrl(payload);
    const cta = state.urlCardOptions.ctaText.trim();
    const logoUrl = effective.logo?.dataUrl || '';

    if (title) {
      els.urlCardTitle.textContent = title;
      els.urlCardTitle.hidden = false;
    } else {
      els.urlCardTitle.hidden = true;
    }

    if (logoUrl) {
      els.urlCardLogoImg.src = logoUrl;
      els.urlCardLogoWrap.hidden = false;
      els.urlCardEmblem.hidden = true;
    } else {
      els.urlCardLogoWrap.hidden = true;
      els.urlCardLogoImg.removeAttribute('src');
      els.urlCardEmblem.hidden = false;
    }

    els.urlCardUrlPill.textContent = payload;
    if (cta) {
      els.urlCardCtaPreview.textContent = cta;
      els.urlCardCtaPreview.hidden = false;
    } else {
      els.urlCardCtaPreview.hidden = true;
    }
  }

  if (!showText) {
    els.textCardLogoWrap.hidden = true;
    els.textCardLogoImg.removeAttribute('src');
  } else {
    const payload = state.lastValidation.normalizedValue;
    const heading = state.textCardOptions.heading.trim();
    const intro = state.textCardOptions.intro.trim();
    const logoUrl = effective.logo?.dataUrl || '';

    if (heading) {
      els.textCardHeadingPreview.textContent = heading;
      els.textCardHeadingPreview.hidden = false;
    } else {
      els.textCardHeadingPreview.hidden = true;
    }

    if (intro) {
      els.textCardIntroPreview.textContent = intro;
      els.textCardIntroPreview.hidden = false;
    } else {
      els.textCardIntroPreview.hidden = true;
    }

    if (logoUrl) {
      els.textCardLogoImg.src = logoUrl;
      els.textCardLogoWrap.hidden = false;
      els.textCardEmblem.hidden = true;
    } else {
      els.textCardLogoWrap.hidden = true;
      els.textCardLogoImg.removeAttribute('src');
      els.textCardEmblem.hidden = false;
    }

    els.textCardSnippet.textContent = buildTextPreviewSnippet(payload, 56);
  }
}

function renderPreviewNow() {
  const validation = validateCurrentInput();
  state.lastValidation = validation;
  const effective = getEffectiveCustomization();

  els.clearBtn.hidden = !hasAnyInput();
  syncFormErrors(validation);

  if (!validation.isValid) {
    previewController.clear();
    state.renderError = null;
    state.isGenerating = false;
    syncUpiCardPreview(false, effective);
    els.previewStage.hidden = true;
    els.previewMount.hidden = true;
    els.previewCaption.hidden = true;
    els.previewMeta.hidden = true;
    els.readabilityBox.hidden = true;
    els.statusPill.textContent = validation.isEmpty ? 'Waiting for input' : 'Needs attention';
    els.statusPill.className = `status-pill ${validation.isEmpty ? 'status-idle' : 'status-error'}`;
    updateExportControls();
    return;
  }

  try {
    previewController.render(validation.normalizedValue, effective);
    state.renderError = null;
    state.isGenerating = false;
    syncUpiCardPreview(true, effective);
    els.previewStage.hidden = false;
    els.previewMount.hidden = false;

    const caption = getSafeCaption(validation);
    els.previewCaption.textContent = caption;
    els.previewCaption.title = caption;
    els.previewCaption.hidden = !caption;

    const rel = assessQrReliability(validation.normalizedValue, effective, state.pngResolution);
    els.previewMeta.textContent = `Est. Version ${rel.metrics.version} • ${rel.metrics.moduleCount}×${rel.metrics.moduleCount} modules • Contrast ${rel.contrast.contrastRatio}:1`;
    els.previewMeta.hidden = false;

    if (rel.warnings.length > 0) {
      els.readabilityList.innerHTML = '';
      for (const w of rel.warnings) {
        const li = document.createElement('li');
        li.textContent = w;
        els.readabilityList.appendChild(li);
      }
      els.readabilityBox.hidden = false;
    } else {
      els.readabilityBox.hidden = true;
    }

    els.statusPill.textContent = 'Ready';
    els.statusPill.className = 'status-pill status-ready';
  } catch {
    previewController.clear();
    state.renderError = 'Unable to render QR code for this input.';
    state.isGenerating = false;
    syncUpiCardPreview(false, effective);
    els.previewStage.hidden = true;
    els.previewMount.hidden = true;
    els.previewCaption.hidden = true;
    els.previewMeta.hidden = true;
    els.readabilityBox.hidden = true;
    els.statusPill.textContent = 'Render error';
    els.statusPill.className = 'status-pill status-error';
  }

  updateExportControls();
}

function schedulePreviewUpdate() {
  const immediateValidation = validateCurrentInput();
  els.clearBtn.hidden = !hasAnyInput();
  syncFormErrors(immediateValidation);

  if (!immediateValidation.isValid) {
    previewController.clear();
    syncUpiCardPreview(false, getEffectiveCustomization());
    els.previewStage.hidden = true;
    els.previewMount.hidden = true;
    els.previewCaption.hidden = true;
    els.previewMeta.hidden = true;
    els.readabilityBox.hidden = true;
    els.statusPill.textContent = immediateValidation.isEmpty ? 'Waiting for input' : 'Needs attention';
    els.statusPill.className = `status-pill ${immediateValidation.isEmpty ? 'status-idle' : 'status-error'}`;
    state.lastValidation = immediateValidation;
    state.isGenerating = false;
    updateExportControls();
  } else {
    state.isGenerating = true;
    updateExportControls();
  }

  window.clearTimeout(debounceTimer);
  debounceTimer = window.setTimeout(() => {
    renderPreviewNow();
  }, 160);
}

function syncFormErrors(validation) {
  els.generalError.hidden = true;
  els.generalNotice.hidden = true;

  if (validation.isValid && validation.notice) {
    els.generalNotice.textContent = validation.notice;
    els.generalNotice.hidden = false;
  }

  const fieldErrors = validation.fieldErrors || {};
  const errorEls = els.formContainer.querySelectorAll('[data-error-for]');
  errorEls.forEach((el) => {
    const key = el.getAttribute('data-error-for');
    const msg = fieldErrors[key];
    el.textContent = msg || '';
    el.hidden = !msg;

    const targetInput = el.parentElement?.querySelector('input, select, textarea');
    if (targetInput) {
      const base = targetInput.dataset.baseDescribedby || '';
      if (msg) {
        targetInput.setAttribute('aria-invalid', 'true');
        targetInput.setAttribute('aria-describedby', [base, el.id].filter(Boolean).join(' '));
      } else {
        targetInput.removeAttribute('aria-invalid');
        if (base) targetInput.setAttribute('aria-describedby', base);
        else targetInput.removeAttribute('aria-describedby');
      }
    }
  });

  const singleInput = document.getElementById('qr-content-input');
  const hasGeneralError = !validation.isEmpty && validation.error && Object.keys(fieldErrors).length === 0;
  if (hasGeneralError) {
    els.generalError.textContent = validation.error;
    els.generalError.hidden = false;
    if (singleInput) {
      singleInput.setAttribute('aria-invalid', 'true');
      singleInput.setAttribute('aria-describedby', els.generalError.id);
    }
  } else if (singleInput) {
    singleInput.removeAttribute('aria-invalid');
    singleInput.removeAttribute('aria-describedby');
  }
}

function makeField(
  labelText,
  inputEl,
  { required = false, groupRequired = false, optional = false, errorKey = '', baseDescribedBy = '', extraRight = null } = {}
) {
  const wrap = document.createElement('div');
  wrap.className = 'field';

  const head = document.createElement('div');
  head.className = 'field-head';

  const label = document.createElement('label');
  label.className = 'field-label';
  if (inputEl.id) label.htmlFor = inputEl.id;
  label.textContent = labelText + ' ';
  if (required || groupRequired) {
    const star = document.createElement('span');
    star.className = 'req-star';
    star.setAttribute('aria-hidden', 'true');
    star.textContent = '*';
    label.appendChild(star);
    if (required) {
      inputEl.setAttribute('aria-required', 'true');
    } else {
      inputEl.dataset.groupRequired = 'true';
    }
  } else if (optional) {
    const opt = document.createElement('span');
    opt.className = 'opt-tag';
    opt.textContent = '(optional)';
    label.appendChild(opt);
  }
  if (baseDescribedBy) {
    inputEl.dataset.baseDescribedby = baseDescribedBy;
    inputEl.setAttribute('aria-describedby', baseDescribedBy);
  }
  head.appendChild(label);
  if (extraRight) head.appendChild(extraRight);
  wrap.appendChild(head);
  wrap.appendChild(inputEl);

  if (errorKey) {
    const err = document.createElement('p');
    err.id = `error-${errorKey}`;
    err.className = 'field-error';
    err.setAttribute('role', 'alert');
    err.setAttribute('data-error-for', errorKey);
    err.hidden = true;
    wrap.appendChild(err);
  }

  return wrap;
}

function renderActiveForm() {
  const meta = TYPE_META.find((t) => t.id === state.qrType);
  els.heading.textContent = meta.title;
  els.description.textContent = meta.description;
  els.modeDesignedBtn.textContent = 'Designed Card';
  els.formContainer.innerHTML = '';

  if (state.qrType === 'url' || state.qrType === 'google-review') {
    const input = document.createElement('input');
    input.id = 'qr-content-input';
    input.type = 'url';
    input.className = 'input-text';
    input.value = state.textValue;
    input.placeholder = state.qrType === 'google-review' ? 'https://g.page/r/your-business/review' : 'https://example.com';
    input.addEventListener('input', (e) => {
      state.textValue = e.target.value;
      schedulePreviewUpdate();
    });
    els.formContainer.appendChild(
      makeField(state.qrType === 'google-review' ? 'Google Review Link' : 'Website URL', input, { required: true })
    );

    if (state.qrType === 'url') {
      const grid = document.createElement('div');
      grid.className = 'form-grid-2';

      const titleInput = document.createElement('input');
      titleInput.id = 'url-website-title';
      titleInput.type = 'text';
      titleInput.className = 'input-text';
      titleInput.maxLength = 60;
      titleInput.value = state.urlCardOptions.websiteTitle;
      titleInput.placeholder = 'e.g., My Portfolio';
      titleInput.addEventListener('input', (e) => {
        state.urlCardOptions.websiteTitle = e.target.value;
        schedulePreviewUpdate();
      });
      grid.appendChild(makeField('Website / Business Title', titleInput, { optional: true }));

      const ctaInput = document.createElement('input');
      ctaInput.id = 'url-cta-text';
      ctaInput.type = 'text';
      ctaInput.className = 'input-text';
      ctaInput.maxLength = 80;
      ctaInput.value = state.urlCardOptions.ctaText;
      ctaInput.placeholder = 'e.g., View our digital menu';
      ctaInput.addEventListener('input', (e) => {
        state.urlCardOptions.ctaText = e.target.value;
        schedulePreviewUpdate();
      });
      grid.appendChild(makeField('Call to Action', ctaInput, { optional: true }));

      els.formContainer.appendChild(grid);
    }

    if (state.qrType === 'google-review') {
      const grid = document.createElement('div');
      grid.className = 'form-grid-2';

      const bizInput = document.createElement('input');
      bizInput.id = 'review-business-name';
      bizInput.type = 'text';
      bizInput.className = 'input-text';
      bizInput.maxLength = 60;
      bizInput.value = state.reviewValue.businessName;
      bizInput.placeholder = 'e.g., Sunset Bistro';
      bizInput.addEventListener('input', (e) => {
        state.reviewValue.businessName = e.target.value;
        schedulePreviewUpdate();
      });
      grid.appendChild(makeField('Business Name', bizInput, { optional: true }));

      const ctaInput = document.createElement('input');
      ctaInput.id = 'review-cta-text';
      ctaInput.type = 'text';
      ctaInput.className = 'input-text';
      ctaInput.maxLength = 80;
      ctaInput.value = state.reviewValue.ctaText;
      ctaInput.placeholder = DEFAULT_REVIEW_CTA;
      ctaInput.addEventListener('input', (e) => {
        state.reviewValue.ctaText = e.target.value;
        schedulePreviewUpdate();
      });
      grid.appendChild(makeField('Call to Action', ctaInput, { optional: true }));

      els.formContainer.appendChild(grid);

      const tip = document.createElement('div');
      tip.className = 'helper-box';
      tip.textContent = 'How to get your link: Open your Google Business Profile in Google Search or Maps, click Ask for reviews, and paste the link here.';
      els.formContainer.appendChild(tip);
    }
    return;
  }

  if (state.qrType === 'text') {
    const ta = document.createElement('textarea');
    ta.id = 'qr-content-input';
    ta.className = 'input-textarea';
    ta.rows = 4;
    ta.value = state.textValue;
    ta.placeholder = 'Enter text or multiline message...';
    const countSpan = document.createElement('span');
    countSpan.className = 'hint-text';
    countSpan.textContent = `${state.textValue.length} chars`;
    ta.addEventListener('input', (e) => {
      state.textValue = e.target.value;
      countSpan.textContent = `${state.textValue.length} chars`;
      schedulePreviewUpdate();
    });
    els.formContainer.appendChild(makeField('Text Content', ta, { required: true, extraRight: countSpan }));

    const textMetaGrid = document.createElement('div');
    textMetaGrid.className = 'form-grid-2';

    const headInput = document.createElement('input');
    headInput.id = 'text-card-heading';
    headInput.type = 'text';
    headInput.className = 'input-text';
    headInput.maxLength = 60;
    headInput.value = state.textCardOptions.heading;
    headInput.placeholder = 'e.g., Event Schedule';
    headInput.addEventListener('input', (e) => {
      state.textCardOptions.heading = e.target.value;
      schedulePreviewUpdate();
    });
    textMetaGrid.appendChild(makeField('Card Heading', headInput, { optional: true }));

    const introInput = document.createElement('input');
    introInput.id = 'text-card-intro';
    introInput.type = 'text';
    introInput.className = 'input-text';
    introInput.maxLength = 80;
    introInput.value = state.textCardOptions.intro;
    introInput.placeholder = 'e.g., Important note for guests';
    introInput.addEventListener('input', (e) => {
      state.textCardOptions.intro = e.target.value;
      schedulePreviewUpdate();
    });
    textMetaGrid.appendChild(makeField('Short Intro', introInput, { optional: true }));

    els.formContainer.appendChild(textMetaGrid);
    return;
  }

  if (state.qrType === 'wifi') {
    const ssid = document.createElement('input');
    ssid.id = 'wifi-ssid';
    ssid.type = 'text';
    ssid.className = 'input-text';
    ssid.value = state.wifiValue.ssid;
    ssid.placeholder = 'e.g., Guest_WiFi';
    ssid.addEventListener('input', (e) => {
      state.wifiValue.ssid = e.target.value;
      schedulePreviewUpdate();
    });
    els.formContainer.appendChild(makeField('Network Name (SSID)', ssid, { required: true, errorKey: 'ssid' }));

    const sec = document.createElement('select');
    sec.id = 'wifi-security';
    sec.className = 'input-select';
    for (const [val, lbl] of [['WPA', 'WPA / WPA2'], ['WEP', 'WEP'], ['nopass', 'None (Open)']]) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = lbl;
      sec.appendChild(opt);
    }
    sec.value = state.wifiValue.security;
    els.formContainer.appendChild(makeField('Security Type', sec));

    const passInput = document.createElement('input');
    passInput.id = 'wifi-password';
    passInput.type = 'password';
    passInput.className = 'input-text';
    passInput.value = state.wifiValue.password;
    passInput.placeholder = 'Enter network password';
    passInput.autocomplete = 'off';
    const togglePassBtn = document.createElement('button');
    togglePassBtn.type = 'button';
    togglePassBtn.className = 'btn-ghost-sm';
    togglePassBtn.textContent = 'Show';
    togglePassBtn.addEventListener('click', () => {
      const isPwd = passInput.type === 'password';
      passInput.type = isPwd ? 'text' : 'password';
      togglePassBtn.textContent = isPwd ? 'Hide' : 'Show';
    });
    passInput.addEventListener('input', (e) => {
      state.wifiValue.password = e.target.value;
      schedulePreviewUpdate();
    });
    const passField = makeField('Password', passInput, { required: true, errorKey: 'password', extraRight: togglePassBtn });
    passField.hidden = state.wifiValue.security === 'nopass';
    els.formContainer.appendChild(passField);

    const showPassCardLabel = document.createElement('label');
    showPassCardLabel.className = 'checkbox-row';
    const showPassCardChk = document.createElement('input');
    showPassCardChk.id = 'wifi-show-password-card';
    showPassCardChk.type = 'checkbox';
    showPassCardChk.checked = state.wifiCardOptions.showPasswordOnCard;
    showPassCardChk.addEventListener('change', (e) => {
      state.wifiCardOptions.showPasswordOnCard = e.target.checked;
      renderPreviewNow();
    });
    showPassCardLabel.appendChild(showPassCardChk);
    showPassCardLabel.appendChild(document.createTextNode('Show Wi-Fi password on card'));
    showPassCardLabel.hidden = state.wifiValue.security === 'nopass';

    sec.addEventListener('change', (e) => {
      state.wifiValue.security = e.target.value;
      if (state.wifiValue.security === 'nopass') {
        state.wifiValue.password = '';
        passInput.value = '';
        state.wifiCardOptions.showPasswordOnCard = false;
        showPassCardChk.checked = false;
      }
      passField.hidden = state.wifiValue.security === 'nopass';
      showPassCardLabel.hidden = state.wifiValue.security === 'nopass';
      schedulePreviewUpdate();
    });

    const hiddenLabel = document.createElement('label');
    hiddenLabel.className = 'checkbox-row';
    const hiddenChk = document.createElement('input');
    hiddenChk.id = 'wifi-hidden';
    hiddenChk.type = 'checkbox';
    hiddenChk.checked = state.wifiValue.hidden;
    hiddenChk.addEventListener('change', (e) => {
      state.wifiValue.hidden = e.target.checked;
      schedulePreviewUpdate();
    });
    hiddenLabel.appendChild(hiddenChk);
    hiddenLabel.appendChild(document.createTextNode('Hidden network'));
    els.formContainer.appendChild(hiddenLabel);
    els.formContainer.appendChild(showPassCardLabel);

    const cardMetaGrid = document.createElement('div');
    cardMetaGrid.className = 'form-grid-2';

    const locInput = document.createElement('input');
    locInput.id = 'wifi-location-name';
    locInput.type = 'text';
    locInput.className = 'input-text';
    locInput.maxLength = 60;
    locInput.value = state.wifiCardOptions.locationName;
    locInput.placeholder = 'e.g., Lobby / Cafe Floor 1';
    locInput.addEventListener('input', (e) => {
      state.wifiCardOptions.locationName = e.target.value;
      schedulePreviewUpdate();
    });
    cardMetaGrid.appendChild(makeField('Location / Business Name', locInput, { optional: true }));

    const footerInput = document.createElement('input');
    footerInput.id = 'wifi-footer-message';
    footerInput.type = 'text';
    footerInput.className = 'input-text';
    footerInput.maxLength = 80;
    footerInput.value = state.wifiCardOptions.footerMessage;
    footerInput.placeholder = 'e.g., Ask staff for assistance';
    footerInput.addEventListener('input', (e) => {
      state.wifiCardOptions.footerMessage = e.target.value;
      schedulePreviewUpdate();
    });
    cardMetaGrid.appendChild(makeField('Footer Message', footerInput, { optional: true }));

    els.formContainer.appendChild(cardMetaGrid);
    return;
  }

  if (state.qrType === 'vcard') {
    const legend = document.createElement('p');
    legend.id = 'vcard-required-legend';
    legend.className = 'form-legend';
    legend.innerHTML = '<span class="req-star" aria-hidden="true">*</span> Required field';
    els.formContainer.appendChild(legend);

    const nameGrid = document.createElement('div');
    nameGrid.className = 'field-grid-2';
    const fn = document.createElement('input');
    fn.id = 'vcard-first-name'; fn.type = 'text'; fn.className = 'input-text'; fn.placeholder = 'Jane'; fn.value = state.vcardValue.firstName;
    fn.addEventListener('input', (e) => { state.vcardValue.firstName = e.target.value; schedulePreviewUpdate(); });
    const ln = document.createElement('input');
    ln.id = 'vcard-last-name'; ln.type = 'text'; ln.className = 'input-text'; ln.placeholder = 'Doe'; ln.value = state.vcardValue.lastName;
    ln.addEventListener('input', (e) => { state.vcardValue.lastName = e.target.value; schedulePreviewUpdate(); });
    nameGrid.appendChild(makeField('First Name', fn, { required: true, errorKey: 'firstName' }));
    nameGrid.appendChild(makeField('Last Name', ln, { required: true, errorKey: 'lastName' }));
    els.formContainer.appendChild(nameGrid);

    const contactGrid = document.createElement('div');
    contactGrid.className = 'field-grid-2';
    const ph = document.createElement('input');
    ph.id = 'vcard-phone'; ph.type = 'tel'; ph.className = 'input-text'; ph.placeholder = '+1 (555) 234-5678'; ph.value = state.vcardValue.phone;
    ph.addEventListener('input', (e) => { state.vcardValue.phone = e.target.value; schedulePreviewUpdate(); });
    const em = document.createElement('input');
    em.id = 'vcard-email'; em.type = 'email'; em.className = 'input-text'; em.placeholder = 'jane@example.com'; em.value = state.vcardValue.email;
    em.addEventListener('input', (e) => { state.vcardValue.email = e.target.value; schedulePreviewUpdate(); });
    contactGrid.appendChild(makeField('Phone', ph, { required: true, errorKey: 'phone' }));
    contactGrid.appendChild(makeField('Email', em, { required: true, errorKey: 'email' }));
    els.formContainer.appendChild(contactGrid);

    const orgGrid = document.createElement('div');
    orgGrid.className = 'field-grid-2';
    const org = document.createElement('input');
    org.id = 'vcard-org'; org.type = 'text'; org.className = 'input-text'; org.placeholder = 'Acme Corp'; org.value = state.vcardValue.organization;
    org.addEventListener('input', (e) => { state.vcardValue.organization = e.target.value; schedulePreviewUpdate(); });
    const tit = document.createElement('input');
    tit.id = 'vcard-title'; tit.type = 'text'; tit.className = 'input-text'; tit.placeholder = 'Product Designer'; tit.value = state.vcardValue.jobTitle;
    tit.addEventListener('input', (e) => { state.vcardValue.jobTitle = e.target.value; schedulePreviewUpdate(); });
    orgGrid.appendChild(makeField('Organization', org, { optional: true }));
    orgGrid.appendChild(makeField('Job Title', tit, { optional: true }));
    els.formContainer.appendChild(orgGrid);

    const web = document.createElement('input');
    web.id = 'vcard-website'; web.type = 'url'; web.className = 'input-text'; web.placeholder = 'https://example.com'; web.value = state.vcardValue.website;
    web.addEventListener('input', (e) => { state.vcardValue.website = e.target.value; schedulePreviewUpdate(); });
    els.formContainer.appendChild(makeField('Website', web, { optional: true, errorKey: 'website' }));
    return;
  }

  if (state.qrType === 'upi') {
    const noteBox = document.createElement('div');
    noteBox.className = 'helper-box';
    noteBox.textContent = 'Customers can scan this static QR code to initiate a UPI payment in a compatible app. Syntax validation does not verify UPI ID ownership.';
    els.formContainer.appendChild(noteBox);

    const legend = document.createElement('p');
    legend.className = 'form-legend';
    legend.innerHTML = '<span class="req-star" aria-hidden="true">*</span> Required field';
    els.formContainer.appendChild(legend);

    const vpa = document.createElement('input');
    vpa.id = 'upi-vpa'; vpa.type = 'text'; vpa.className = 'input-text'; vpa.placeholder = 'merchant@upi'; vpa.value = state.upiValue.vpa;
    vpa.addEventListener('input', (e) => { state.upiValue.vpa = e.target.value; schedulePreviewUpdate(); });
    els.formContainer.appendChild(makeField('UPI ID (VPA)', vpa, { required: true, errorKey: 'vpa' }));

    const payee = document.createElement('input');
    payee.id = 'upi-payee'; payee.type = 'text'; payee.className = 'input-text'; payee.placeholder = 'Acme Coffee'; payee.value = state.upiValue.payeeName;
    payee.addEventListener('input', (e) => { state.upiValue.payeeName = e.target.value; schedulePreviewUpdate(); });
    els.formContainer.appendChild(makeField('Payee / Business Name', payee, { required: true, errorKey: 'payeeName' }));

    const payGrid = document.createElement('div');
    payGrid.className = 'field-grid-2';
    const amt = document.createElement('input');
    amt.id = 'upi-amount'; amt.type = 'text'; amt.inputMode = 'decimal'; amt.className = 'input-text'; amt.placeholder = '100.00'; amt.value = state.upiValue.amount;
    amt.addEventListener('input', (e) => { state.upiValue.amount = e.target.value; schedulePreviewUpdate(); });

    const noteCount = document.createElement('span');
    noteCount.className = 'hint-text';
    noteCount.textContent = `${state.upiValue.note.trim().length}/${MAX_UPI_NOTE_LENGTH}`;
    const note = document.createElement('input');
    note.id = 'upi-note'; note.type = 'text'; note.className = 'input-text'; note.placeholder = 'Order #104'; note.value = state.upiValue.note;
    note.addEventListener('input', (e) => {
      state.upiValue.note = e.target.value;
      noteCount.textContent = `${state.upiValue.note.trim().length}/${MAX_UPI_NOTE_LENGTH}`;
      schedulePreviewUpdate();
    });

    payGrid.appendChild(makeField('Amount (₹)', amt, { optional: true, errorKey: 'amount' }));
    payGrid.appendChild(makeField('Note', note, { optional: true, errorKey: 'note', extraRight: noteCount }));
    els.formContainer.appendChild(payGrid);
  }
}

function renderNav() {
  els.nav.innerHTML = '';
  for (const item of TYPE_META) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(state.qrType === item.id));
    btn.className = `type-nav-btn${state.qrType === item.id ? ' is-active' : ''}`;
    btn.innerHTML = `${item.icon}<span>${item.label}</span>`;
    btn.addEventListener('click', () => {
      if (state.qrType === item.id) return;
      state.qrType = item.id;
      state.textValue = '';
      state.urlCardOptions = INITIAL_URL_CARD_OPTIONS();
      state.textCardOptions = INITIAL_TEXT_CARD_OPTIONS();
      state.wifiValue = INITIAL_WIFI();
      state.wifiCardOptions = INITIAL_WIFI_CARD_OPTIONS();
      state.vcardValue = INITIAL_VCARD();
      state.upiValue = INITIAL_UPI();
      state.reviewValue = INITIAL_REVIEW();
      state.tracking.enabled = false;
      state.tracking.createdCampaign = null;
      els.trackCreateError.hidden = true;
      renderNav();
      renderActiveForm();
      renderTrackingPanel();
      renderPreviewNow();
    });
    els.nav.appendChild(btn);
  }
}

function renderCustomizationControls() {
  const c = state.designedCustomization;
  const isDefault =
    c.foregroundColor === '#000000' &&
    c.backgroundColor === '#ffffff' &&
    c.dotStyle === 'square' &&
    c.cornerSquareStyle === 'square' &&
    c.cornerDotStyle === 'square' &&
    c.logo === null;

  els.resetDesignBtn.disabled = isDefault;
  els.customThemeBadge.hidden = c.themeId !== 'custom';

  // Themes
  els.themesGrid.innerHTML = '';
  for (const theme of PRESET_THEMES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(c.themeId === theme.id));
    btn.setAttribute('aria-label', theme.name);
    btn.title = theme.name;
    btn.className = `theme-btn${c.themeId === theme.id ? ' is-active' : ''}`;
    btn.innerHTML = `<span class="theme-dot-outer" style="background:${theme.backgroundColor}"><span class="theme-dot-inner" style="background:${theme.foregroundColor}"></span></span><span>${theme.name.split(' ')[0]}</span>`;
    btn.addEventListener('click', () => {
      c.foregroundColor = theme.foregroundColor;
      c.backgroundColor = theme.backgroundColor;
      c.themeId = theme.id;
      els.fgError.hidden = true;
      els.bgError.hidden = true;
      renderCustomizationControls();
      renderPreviewNow();
    });
    els.themesGrid.appendChild(btn);
  }

  // Color pickers & hex inputs
  els.fgPicker.value = c.foregroundColor;
  if (normalizeHexColor(els.fgHex.value) !== c.foregroundColor) {
    els.fgHex.value = c.foregroundColor;
    els.fgError.hidden = true;
  }
  els.bgPicker.value = c.backgroundColor;
  if (normalizeHexColor(els.bgHex.value) !== c.backgroundColor) {
    els.bgHex.value = c.backgroundColor;
    els.bgError.hidden = true;
  }

  // Dot, corner square, corner dot options
  renderOptionGroup(els.dotGroup, DOT_STYLE_OPTIONS, c.dotStyle, (val) => {
    c.dotStyle = val;
    renderCustomizationControls();
    renderPreviewNow();
  });
  renderOptionGroup(els.cornerSqGroup, CORNER_SQUARE_OPTIONS, c.cornerSquareStyle, (val) => {
    c.cornerSquareStyle = val;
    renderCustomizationControls();
    renderPreviewNow();
  });
  renderOptionGroup(els.cornerDotGroup, CORNER_DOT_OPTIONS, c.cornerDotStyle, (val) => {
    c.cornerDotStyle = val;
    renderCustomizationControls();
    renderPreviewNow();
  });

  // Logo gallery & active logo card
  renderLogoGallery();
  if (c.logo) {
    els.activeLogoCard.hidden = false;
    els.activeLogoThumb.src = c.logo.dataUrl;
    els.activeLogoName.textContent = c.logo.fileName;
    els.logoSlider.value = String(c.logo.sizePercent);
    els.logoSizeLabel.textContent = `${c.logo.sizePercent}%`;
  } else {
    els.activeLogoCard.hidden = true;
  }
}

function renderOptionGroup(container, options, currentVal, onSelect) {
  container.innerHTML = '';
  for (const opt of options) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(currentVal === opt.value));
    btn.className = `opt-btn${currentVal === opt.value ? ' is-active' : ''}`;
    btn.textContent = opt.label;
    btn.addEventListener('click', () => onSelect(opt.value));
    container.appendChild(btn);
  }
}

function renderLogoGallery() {
  els.logoCatPills.innerHTML = '';
  for (const cat of ['All', ...LOGO_CATEGORIES]) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('aria-pressed', String(state.logoCategory === cat));
    btn.className = `cat-pill${state.logoCategory === cat ? ' is-active' : ''}`;
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      state.logoCategory = cat;
      renderLogoGallery();
    });
    els.logoCatPills.appendChild(btn);
  }

  const items = filterLogoGallery(state.logoCategory, state.logoSearch);
  els.logoGrid.innerHTML = '';
  els.logoEmpty.hidden = items.length > 0;

  for (const item of items) {
    const isSelected = state.designedCustomization.logo?.galleryId === item.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('aria-label', item.name);
    btn.setAttribute('aria-pressed', String(isSelected));
    btn.title = item.name;
    btn.className = `gallery-item-btn${isSelected ? ' is-active' : ''}`;
    const img = document.createElement('img');
    img.src = item.dataUrl;
    img.alt = item.name;
    btn.appendChild(img);
    btn.addEventListener('click', () => {
      els.logoError.hidden = true;
      const size = state.designedCustomization.logo?.sizePercent ?? 15;
      state.designedCustomization.logo = createLogoFromGalleryItem(item, size);
      renderCustomizationControls();
      renderPreviewNow();
    });
    els.logoGrid.appendChild(btn);
  }
}

function renderResolutionButtons() {
  els.pngResGroup.innerHTML = '';
  for (const res of PNG_RESOLUTION_OPTIONS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(state.pngResolution === res));
    btn.className = `seg-btn${state.pngResolution === res ? ' is-active' : ''}`;
    btn.textContent = `${res}px`;
    btn.addEventListener('click', () => {
      state.pngResolution = res;
      renderResolutionButtons();
      renderPreviewNow();
    });
    els.pngResGroup.appendChild(btn);
  }
}

function bindStaticEvents() {
  els.clearBtn.addEventListener('click', () => {
    state.textValue = '';
    state.urlCardOptions = INITIAL_URL_CARD_OPTIONS();
    state.textCardOptions = INITIAL_TEXT_CARD_OPTIONS();
    state.wifiValue = INITIAL_WIFI();
    state.wifiCardOptions = INITIAL_WIFI_CARD_OPTIONS();
    state.vcardValue = INITIAL_VCARD();
    state.upiValue = INITIAL_UPI();
    state.reviewValue = INITIAL_REVIEW();
    state.tracking.createdCampaign = null;
    els.trackCreateError.hidden = true;
    renderActiveForm();
    renderTrackingPanel();
    renderPreviewNow();
  });

  function setStyleMode(mode) {
    state.styleMode = mode;
    const isDesigned = mode === 'designed';
    els.modeSimpleBtn.classList.toggle('is-active', !isDesigned);
    els.modeSimpleBtn.setAttribute('aria-checked', String(!isDesigned));
    els.modeDesignedBtn.classList.toggle('is-active', isDesigned);
    els.modeDesignedBtn.setAttribute('aria-checked', String(isDesigned));
    els.customPanel.hidden = !isDesigned;
    renderPreviewNow();
  }

  els.modeSimpleBtn.addEventListener('click', () => setStyleMode('simple'));
  els.modeDesignedBtn.addEventListener('click', () => setStyleMode('designed'));

  els.collapseCustomBtn.addEventListener('click', () => {
    state.isCustomPanelOpen = !state.isCustomPanelOpen;
    els.collapseCustomBtn.setAttribute('aria-expanded', String(state.isCustomPanelOpen));
    els.customBody.hidden = !state.isCustomPanelOpen;
  });

  els.resetDesignBtn.addEventListener('click', () => {
    state.designedCustomization = createDefaultCustomization();
    els.fgHex.value = '#000000';
    els.bgHex.value = '#ffffff';
    els.fgError.hidden = true;
    els.bgError.hidden = true;
    els.logoError.hidden = true;
    renderCustomizationControls();
    renderPreviewNow();
  });

  els.fgPicker.addEventListener('input', (e) => {
    state.designedCustomization.foregroundColor = e.target.value;
    els.fgHex.value = e.target.value;
    els.fgError.hidden = true;
    state.designedCustomization.themeId = findMatchingThemeId(
      state.designedCustomization.foregroundColor,
      state.designedCustomization.backgroundColor
    );
    renderCustomizationControls();
    renderPreviewNow();
  });

  els.fgHex.addEventListener('input', (e) => {
    const norm = normalizeHexColor(e.target.value);
    if (norm) {
      els.fgError.hidden = true;
      state.designedCustomization.foregroundColor = norm;
      state.designedCustomization.themeId = findMatchingThemeId(norm, state.designedCustomization.backgroundColor);
      renderCustomizationControls();
      renderPreviewNow();
    } else {
      els.fgError.textContent = 'Use a valid hex color (e.g., #000000).';
      els.fgError.hidden = false;
    }
  });

  els.bgPicker.addEventListener('input', (e) => {
    state.designedCustomization.backgroundColor = e.target.value;
    els.bgHex.value = e.target.value;
    els.bgError.hidden = true;
    state.designedCustomization.themeId = findMatchingThemeId(
      state.designedCustomization.foregroundColor,
      state.designedCustomization.backgroundColor
    );
    renderCustomizationControls();
    renderPreviewNow();
  });

  els.bgHex.addEventListener('input', (e) => {
    const norm = normalizeHexColor(e.target.value);
    if (norm) {
      els.bgError.hidden = true;
      state.designedCustomization.backgroundColor = norm;
      state.designedCustomization.themeId = findMatchingThemeId(state.designedCustomization.foregroundColor, norm);
      renderCustomizationControls();
      renderPreviewNow();
    } else {
      els.bgError.textContent = 'Use a valid hex color (e.g., #ffffff).';
      els.bgError.hidden = false;
    }
  });

  els.logoTabGallery.addEventListener('click', () => {
    state.logoTab = 'gallery';
    els.logoTabGallery.classList.add('is-active');
    els.logoTabGallery.setAttribute('aria-selected', 'true');
    els.logoTabUpload.classList.remove('is-active');
    els.logoTabUpload.setAttribute('aria-selected', 'false');
    els.logoGalleryPane.hidden = false;
    els.logoUploadPane.hidden = true;
    els.logoHint.textContent = '18 bundled icons';
    els.logoError.hidden = true;
  });

  els.logoTabUpload.addEventListener('click', () => {
    state.logoTab = 'upload';
    els.logoTabUpload.classList.add('is-active');
    els.logoTabUpload.setAttribute('aria-selected', 'true');
    els.logoTabGallery.classList.remove('is-active');
    els.logoTabGallery.setAttribute('aria-selected', 'false');
    els.logoUploadPane.hidden = false;
    els.logoGalleryPane.hidden = true;
    els.logoHint.textContent = 'PNG or JPEG, max 2 MB';
    els.logoError.hidden = true;
  });

  els.logoSearch.addEventListener('input', (e) => {
    state.logoSearch = e.target.value;
    renderLogoGallery();
  });

  els.logoUploadTrigger.addEventListener('click', () => els.logoInput.click());

  els.logoInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    els.logoError.hidden = true;
    els.logoUploadTrigger.disabled = true;
    els.logoUploadTrigger.textContent = 'Processing image...';

    try {
      const size = state.designedCustomization.logo?.sizePercent ?? 15;
      state.designedCustomization.logo = await processLogoFile(file, size);
      renderCustomizationControls();
      renderPreviewNow();
    } catch (err) {
      els.logoError.textContent = err instanceof Error ? err.message : 'Could not load logo image.';
      els.logoError.hidden = false;
    } finally {
      els.logoUploadTrigger.disabled = false;
      els.logoUploadTrigger.textContent = 'Upload Logo (PNG / JPEG, max 2 MB)';
      els.logoInput.value = '';
    }
  });

  els.removeLogoBtn.addEventListener('click', () => {
    els.logoError.hidden = true;
    state.designedCustomization.logo = null;
    renderCustomizationControls();
    renderPreviewNow();
  });

  els.logoSlider.addEventListener('input', (e) => {
    if (!state.designedCustomization.logo) return;
    const clamped = clampLogoSize(Number(e.target.value));
    state.designedCustomization.logo.sizePercent = clamped;
    e.target.value = String(clamped);
    els.logoSizeLabel.textContent = `${clamped}%`;
    renderPreviewNow();
  });

  async function handleExport(format) {
    if (!state.lastValidation.isValid || state.renderError || state.isExporting) return;
    state.isExporting = format;
    els.exportError.hidden = true;
    updateExportControls();

    try {
      const filename = buildDownloadFilename(state.qrType, state.lastValidation.normalizedValue, getFilenameLabel());
      await exportQrCode(
        state.lastValidation.normalizedValue,
        format,
        filename,
        getEffectiveCustomization(),
        state.pngResolution
      );
    } catch (err) {
      els.exportError.textContent = err instanceof Error ? err.message : 'Failed to export QR code.';
      els.exportError.hidden = false;
    } finally {
      state.isExporting = false;
      updateExportControls();
    }
  }

  els.exportPngBtn.addEventListener('click', () => handleExport('png'));
  els.exportJpgBtn.addEventListener('click', () => handleExport('jpg'));
  els.exportWebpBtn.addEventListener('click', () => handleExport('webp'));
  els.exportSvgBtn.addEventListener('click', () => handleExport('svg'));

  async function handleCardExport(format) {
    if (!state.lastValidation.isValid || state.renderError || state.isExporting || !isAnyCardMode()) return;
    state.isExporting = `card-${format}`;
    els.exportError.hidden = true;
    updateExportControls();

    try {
      const baseFilename = buildDownloadFilename(
        state.qrType,
        state.lastValidation.normalizedValue,
        getFilenameLabel()
      );
      if (isReviewCardMode()) {
        await exportGoogleReviewCard(
          {
            businessName: state.reviewValue.businessName,
            ctaText: state.reviewValue.ctaText,
          },
          state.lastValidation.normalizedValue,
          format,
          `${baseFilename}-card`,
          getEffectiveCustomization()
        );
      } else if (isWifiCardMode()) {
        await exportWifiCard(
          {
            ssid: state.wifiValue.ssid,
            password: state.wifiValue.password,
            security: state.wifiValue.security,
            hidden: state.wifiValue.hidden,
            locationName: state.wifiCardOptions.locationName,
            footerMessage: state.wifiCardOptions.footerMessage,
            showPasswordOnCard: state.wifiCardOptions.showPasswordOnCard,
          },
          state.lastValidation.normalizedValue,
          format,
          `${baseFilename}-card`,
          getEffectiveCustomization()
        );
      } else if (isVcardCardMode()) {
        await exportVcardCard(
          state.vcardValue,
          state.lastValidation.normalizedValue,
          format,
          'digital-contact-card',
          getEffectiveCustomization()
        );
      } else if (isUrlCardMode()) {
        await exportUrlCard(
          state.urlCardOptions,
          state.lastValidation.normalizedValue,
          format,
          'website-qr-card',
          getEffectiveCustomization()
        );
      } else if (isTextCardMode()) {
        await exportTextCard(
          state.textCardOptions,
          state.lastValidation.normalizedValue,
          format,
          'text-qr-card',
          getEffectiveCustomization()
        );
      } else {
        await exportUpiCard(
          {
            upiId: state.upiValue.vpa,
            payeeName: state.upiValue.payeeName,
            amount: state.upiValue.amount,
            note: state.upiValue.note,
          },
          state.lastValidation.normalizedValue,
          format,
          `${baseFilename}-card`,
          getEffectiveCustomization()
        );
      }
    } catch (err) {
      els.exportError.textContent = err instanceof Error ? err.message : 'Failed to export card.';
      els.exportError.hidden = false;
    } finally {
      state.isExporting = false;
      updateExportControls();
    }
  }

  els.exportCardPngBtn.addEventListener('click', () => handleCardExport('png'));
  els.exportCardJpgBtn.addEventListener('click', () => handleCardExport('jpg'));
  els.exportCardWebpBtn.addEventListener('click', () => handleCardExport('webp'));
  els.exportCardSvgBtn.addEventListener('click', () => handleCardExport('svg'));

  function syncThemeUi(theme) {
    const isDark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    if (els.themeToggleBtn) {
      els.themeToggleBtn.setAttribute('aria-pressed', String(isDark));
    }
    if (els.themeToggleLabel) {
      els.themeToggleLabel.textContent = isDark ? 'Light' : 'Dark';
    }
  }

  syncThemeUi(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  if (els.themeToggleBtn) {
    els.themeToggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('qr-studio-theme', next);
      } catch {}
      syncThemeUi(next);
    });
  }

  // Tracking mode & campaign analytics wiring
  els.trackModeStaticBtn.addEventListener('click', () => {
    state.tracking.enabled = false;
    els.trackCreateError.hidden = true;
    renderTrackingPanel();
    renderPreviewNow();
  });

  els.trackModeDynamicBtn.addEventListener('click', () => {
    state.tracking.enabled = true;
    els.trackCreateError.hidden = true;
    renderTrackingPanel();
    renderPreviewNow();
  });

  els.createTrackableBtn.addEventListener('click', async () => {
    if (!isTrackingSupportedType()) return;
    els.trackCreateError.hidden = true;
    const destValidation =
      state.qrType === 'google-review'
        ? validateGoogleReviewUrl(state.textValue)
        : validateUrlInput(state.textValue);
    if (!destValidation.isValid) {
      els.trackCreateError.textContent = destValidation.error || 'Enter a valid destination URL first.';
      els.trackCreateError.hidden = false;
      return;
    }

    const campaignName = els.trackCampaignName.value.trim();
    const sourceChannel = els.trackSourceChannel.value.trim();
    if (campaignName.length < 2) {
      els.trackCreateError.textContent = 'Enter a campaign name (at least 2 characters).';
      els.trackCreateError.hidden = false;
      return;
    }
    if (sourceChannel.length < 2) {
      els.trackCreateError.textContent = 'Enter a source / channel (e.g., Instagram, Printed Poster).';
      els.trackCreateError.hidden = false;
      return;
    }

    els.createTrackableBtn.disabled = true;
    els.createTrackableBtn.textContent = 'Creating...';
    try {
      const resp = await fetch('./api.php?action=create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          qrType: state.qrType,
          campaignName,
          sourceChannel,
          destinationUrl: destValidation.normalizedValue,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Unable to create trackable QR.');
      }
      state.tracking.createdCampaign = data;
      els.analyticsTokenInput.value = data.token;
      els.analyticsSecretInput.value = data.managementSecret;
      renderTrackingPanel();
      renderPreviewNow();
    } catch (err) {
      els.trackCreateError.textContent = err instanceof Error ? err.message : 'Unable to create trackable QR.';
      els.trackCreateError.hidden = false;
    } finally {
      els.createTrackableBtn.disabled = false;
      els.createTrackableBtn.textContent = 'Create Trackable QR';
    }
  });

  function formatCampaignAccessText(c) {
    return [
      `Campaign: ${c.campaignName}`,
      `Source / Channel: ${c.sourceChannel}`,
      `QR Redirect URL: ${c.trackingUrl}`,
      `Destination URL: ${c.destinationUrl}`,
      `Token: ${c.token}`,
      `Management Secret: ${c.managementSecret}`,
      `Created: ${c.createdAt}`,
      '',
      'IMPORTANT: Keep your Management Secret safe. Losing it means losing access to this campaign\'s analytics.',
    ].join('\n');
  }

  els.trackCopyCredsBtn.addEventListener('click', async () => {
    if (!state.tracking.createdCampaign || !navigator.clipboard) return;
    await navigator.clipboard.writeText(formatCampaignAccessText(state.tracking.createdCampaign));
    els.trackCopyCredsBtn.textContent = 'Copied!';
    window.setTimeout(() => { els.trackCopyCredsBtn.textContent = 'Copy Access Info'; }, 1500);
  });

  els.trackSaveCredsBtn.addEventListener('click', () => {
    if (!state.tracking.createdCampaign) return;
    const blob = new Blob([formatCampaignAccessText(state.tracking.createdCampaign)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'qr-campaign-access.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  els.analyticsFetchBtn.addEventListener('click', async () => {
    els.analyticsError.hidden = true;
    const token = els.analyticsTokenInput.value.trim();
    const managementSecret = els.analyticsSecretInput.value.trim();
    if (!token || !managementSecret) {
      els.analyticsError.textContent = 'Enter both the tracking token/URL and management secret.';
      els.analyticsError.hidden = false;
      return;
    }

    els.analyticsFetchBtn.disabled = true;
    els.analyticsFetchBtn.textContent = 'Loading...';
    try {
      const resp = await fetch('./api.php?action=analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, managementSecret }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Unable to load analytics.');
      }
      state.tracking.lastAnalytics = data;
      els.statCampaignName.textContent = data.campaign.campaignName;
      els.statSourceChannel.textContent = data.campaign.sourceChannel;
      els.statTotalScans.textContent = String(data.totalScans);
      els.statCreatedAt.textContent = data.campaign.createdAt;
      els.statDestinationUrl.textContent = data.campaign.destinationUrl;
      els.statDevMobile.textContent = String(data.devices.mobile ?? 0);
      els.statDevTablet.textContent = String(data.devices.tablet ?? 0);
      els.statDevDesktop.textContent = String(data.devices.desktop ?? 0);
      els.statDevUnknown.textContent = String(data.devices.unknown ?? 0);

      els.analyticsDailyBody.innerHTML = '';
      if (Array.isArray(data.daily) && data.daily.length > 0) {
        for (const row of data.daily) {
          const tr = document.createElement('tr');
          const tdDate = document.createElement('td');
          tdDate.textContent = row.date;
          const tdScans = document.createElement('td');
          tdScans.textContent = String(row.scans);
          tr.appendChild(tdDate);
          tr.appendChild(tdScans);
          els.analyticsDailyBody.appendChild(tr);
        }
        els.analyticsDailyWrap.hidden = false;
      } else {
        els.analyticsDailyWrap.hidden = true;
      }

      els.analyticsResults.hidden = false;
      els.analyticsCsvBtn.hidden = false;
    } catch (err) {
      els.analyticsResults.hidden = true;
      els.analyticsCsvBtn.hidden = true;
      els.analyticsError.textContent = err instanceof Error ? err.message : 'Unable to load analytics.';
      els.analyticsError.hidden = false;
    } finally {
      els.analyticsFetchBtn.disabled = false;
      els.analyticsFetchBtn.textContent = 'View Analytics';
    }
  });

  els.analyticsCsvBtn.addEventListener('click', () => {
    const data = state.tracking.lastAnalytics;
    if (!data) return;
    const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['Campaign Name', 'Source / Channel', 'Destination URL', 'Created At', 'Total Scans', 'Mobile', 'Tablet', 'Desktop', 'Unknown'],
      [
        data.campaign.campaignName,
        data.campaign.sourceChannel,
        data.campaign.destinationUrl,
        data.campaign.createdAt,
        data.totalScans,
        data.devices.mobile ?? 0,
        data.devices.tablet ?? 0,
        data.devices.desktop ?? 0,
        data.devices.unknown ?? 0,
      ],
      [],
      ['Date (UTC)', 'Scans'],
      ...(data.daily || []).map((d) => [d.date, d.scans]),
    ];
    const csv = rows.map((r) => r.map(csvEscape).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'qr-campaign-analytics.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}

async function initTrackingHealth() {
  try {
    const resp = await fetch('./api.php?action=health');
    if (resp.ok) {
      const data = await resp.json();
      state.tracking.configured = Boolean(data.trackingConfigured);
    }
  } catch {
    state.tracking.configured = false;
  } finally {
    state.tracking.checked = true;
    renderTrackingPanel();
  }
}

renderNav();
renderActiveForm();
renderTrackingPanel();
renderCustomizationControls();
renderResolutionButtons();
bindStaticEvents();
renderPreviewNow();
initTrackingHealth();
