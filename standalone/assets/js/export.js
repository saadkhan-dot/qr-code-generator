import { createDefaultCustomization } from './customization.js';
import { getQrOptions } from './qr-generator.js';

export const DEFAULT_PNG_RESOLUTION = 1024;
export const PNG_RESOLUTION_OPTIONS = [512, 1024, 2048];
export const EXPORT_SVG_SIZE = 512;
export const JPEG_EXPORT_QUALITY = 0.95;

export function isWebpEncodingSupported() {
  if (typeof document === 'undefined') return false;
  const canvas = document.createElement('canvas');
  if (typeof canvas.toDataURL !== 'function') return false;
  return canvas.toDataURL('image/webp').startsWith('data:image/webp');
}

function triggerBlobDownload(blob, filenameWithExt) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filenameWithExt;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function flattenBlobToJpeg(pngBlob, backgroundColor, size) {
  const imageUrl = URL.createObjectURL(pngBlob);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to render QR code for JPEG export.'));
      el.src = imageUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is unavailable for JPEG export.');

    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, 0, 0, size, size);

    const jpegBlob = await new Promise((resolve) => {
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
  data,
  format,
  filename,
  customization = createDefaultCustomization(),
  pngResolution = DEFAULT_PNG_RESOLUTION
) {
  if (!data) {
    throw new Error('Cannot export an empty QR code.');
  }
  if (typeof window.QRCodeStyling !== 'function') {
    throw new Error('QR rendering library is unavailable.');
  }
  if (format === 'webp' && !isWebpEncodingSupported()) {
    throw new Error('WebP export is not supported in this browser. Try PNG, JPG, or SVG.');
  }

  const size = format === 'svg' ? EXPORT_SVG_SIZE : pngResolution;
  const renderType = format === 'svg' ? 'svg' : 'canvas';
  const qr = new window.QRCodeStyling(getQrOptions(data, customization, size, renderType));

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

  await qr.download({ name: filename, extension: format });
}
