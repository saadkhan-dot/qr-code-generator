import { clampLogoSize, createDefaultCustomization, getErrorCorrectionLevel } from './customization.js';
import { calculateQrMetrics } from './validation.js';

export const PREVIEW_SIZE = 280;

export function encodeUtf8ForQr(data) {
  const bytes = new TextEncoder().encode(data);
  let encoded = '';
  for (let i = 0; i < bytes.length; i++) {
    encoded += String.fromCharCode(bytes[i]);
  }
  return encoded;
}

export function getQrOptions(data, customization = createDefaultCustomization(), size = PREVIEW_SIZE, type = 'svg') {
  const hasLogo = Boolean(customization.logo);
  const errorCorrectionLevel = getErrorCorrectionLevel(hasLogo);
  const { marginPx } = calculateQrMetrics(data, errorCorrectionLevel, size);

  return {
    width: size,
    height: size,
    type,
    data: encodeUtf8ForQr(data),
    margin: marginPx,
    image: customization.logo ? customization.logo.dataUrl : undefined,
    qrOptions: {
      errorCorrectionLevel,
    },
    imageOptions: {
      hideBackgroundDots: true,
      imageSize: customization.logo ? clampLogoSize(customization.logo.sizePercent) / 100 : 0.15,
      margin: Math.max(2, Math.round(size * 0.015)),
    },
    dotsOptions: {
      color: customization.foregroundColor,
      type: customization.dotStyle,
    },
    backgroundOptions: {
      color: customization.backgroundColor,
    },
    cornersSquareOptions: {
      color: customization.foregroundColor,
      type: customization.cornerSquareStyle,
    },
    cornersDotOptions: {
      color: customization.foregroundColor,
      type: customization.cornerDotStyle,
    },
  };
}

export class QrPreviewController {
  constructor(containerEl) {
    this.containerEl = containerEl;
    this.instance = null;
  }

  clear() {
    if (this.containerEl) {
      this.containerEl.innerHTML = '';
    }
    this.instance = null;
  }

  render(data, customization) {
    if (!this.containerEl || typeof window.QRCodeStyling !== 'function') {
      throw new Error('QR rendering library failed to load.');
    }

    const options = getQrOptions(data, customization, PREVIEW_SIZE, 'svg');
    if (!this.instance) {
      this.instance = new window.QRCodeStyling(options);
      this.containerEl.innerHTML = '';
      this.instance.append(this.containerEl);
      return;
    }

    this.instance.update(options);
  }
}
