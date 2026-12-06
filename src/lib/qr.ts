import QRCodeStyling, { type FileExtension, type Options } from 'qr-code-styling';
import type { QrCustomization } from '../types/customization';
import type { ExportFormat, PngResolution } from '../types/qr';
import {
  clampLogoSize,
  DEFAULT_CUSTOMIZATION,
  getErrorCorrectionLevel,
} from './customization';
import { calculateQrMetrics } from './reliability';

export const PREVIEW_SIZE = 280;
export const DEFAULT_PNG_RESOLUTION: PngResolution = 1024;
export const PNG_RESOLUTION_OPTIONS: PngResolution[] = [512, 1024, 2048];
export const EXPORT_SVG_SIZE = 512;
export const JPEG_EXPORT_QUALITY = 0.95;

export function getExportMimeType(format: ExportFormat): string {
  switch (format) {
    case 'png':
      return 'image/png';
    case 'jpg':
      return 'image/jpeg';
    case 'webp':
      return 'image/webp';
    case 'svg':
      return 'image/svg+xml';
  }
}

export function getQrStylingExtension(format: ExportFormat): FileExtension {
  return format === 'jpg' ? 'jpeg' : format;
}

export function isWebpEncodingSupported(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  const canvas = document.createElement('canvas');
  if (typeof canvas.toDataURL !== 'function') {
    return false;
  }
  return canvas.toDataURL('image/webp').startsWith('data:image/webp');
}

export function encodeUtf8ForQr(data: string): string {
  const bytes = new TextEncoder().encode(data);
  let encoded = '';
  for (let i = 0; i < bytes.length; i++) {
    encoded += String.fromCharCode(bytes[i]);
  }
  return encoded;
}

export function getQrOptions(
  data: string,
  customization: QrCustomization = DEFAULT_CUSTOMIZATION,
  size = PREVIEW_SIZE,
  type: 'canvas' | 'svg' = 'svg'
): Options {
  const hasLogo = Boolean(customization.logo);
  const errorCorrectionLevel = getErrorCorrectionLevel(hasLogo);
  const { marginPx } = calculateQrMetrics(data, errorCorrectionLevel, size);

  return {
    width: size,
    height: size,
    type,
    data: encodeUtf8ForQr(data),
    margin: marginPx,
    image: customization.logo?.dataUrl,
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

export function getDefaultQrOptions(data: string, size = PREVIEW_SIZE, type: 'canvas' | 'svg' = 'svg'): Options {
  return getQrOptions(data, DEFAULT_CUSTOMIZATION, size, type);
}

export function createPreviewQr(data: string, customization: QrCustomization = DEFAULT_CUSTOMIZATION): QRCodeStyling {
  return new QRCodeStyling(getQrOptions(data, customization, PREVIEW_SIZE, 'svg'));
}

function triggerBlobDownload(blob: Blob, filenameWithExt: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filenameWithExt;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function flattenBlobToJpeg(pngBlob: Blob, backgroundColor: string, size: number): Promise<Blob> {
  const imageUrl = URL.createObjectURL(pngBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to render QR code for JPEG export.'));
      el.src = imageUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable for JPEG export.');
    }

    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, 0, 0, size, size);

    const jpegBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg', JPEG_EXPORT_QUALITY);
    });
    if (!jpegBlob || jpegBlob.type !== 'image/jpeg') {
      throw new Error('Failed to encode JPEG image.');
    }
    return jpegBlob;
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

export async function exportQrCode(
  data: string,
  format: ExportFormat,
  filename: string,
  customization: QrCustomization = DEFAULT_CUSTOMIZATION,
  pngResolution: PngResolution = DEFAULT_PNG_RESOLUTION
): Promise<void> {
  if (!data) {
    throw new Error('Cannot export an empty QR code.');
  }

  if (format === 'webp' && !isWebpEncodingSupported()) {
    throw new Error('WebP export is not supported in this browser. Try PNG, JPG, or SVG.');
  }

  const size = format === 'svg' ? EXPORT_SVG_SIZE : pngResolution;
  const renderType = format === 'svg' ? 'svg' : 'canvas';
  const qr = new QRCodeStyling(getQrOptions(data, customization, size, renderType));

  if (format === 'jpg') {
    const rawPng = await qr.getRawData('png');
    if (!(rawPng instanceof Blob)) {
      throw new Error('Failed to generate raster image for JPEG export.');
    }
    const jpegBlob = await flattenBlobToJpeg(rawPng, customization.backgroundColor, size);
    triggerBlobDownload(jpegBlob, `${filename}.jpg`);
    return;
  }

  if (format === 'webp') {
    const rawWebp = await qr.getRawData('webp');
    if (!(rawWebp instanceof Blob) || rawWebp.type !== 'image/webp') {
      throw new Error('WebP export is not supported in this browser. Try PNG, JPG, or SVG.');
    }
    triggerBlobDownload(rawWebp, `${filename}.webp`);
    return;
  }

  await qr.download({
    name: filename,
    extension: getQrStylingExtension(format),
  });
}
