import { isWebpEncodingSupported } from './export.js';
import { getQrOptions } from './qr-generator.js';

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 1600;
export const CARD_QR_SIZE = 580;
export const CARD_JPEG_QUALITY = 0.95;

export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function wrapText(text, maxCharsPerLine, maxLines = 3) {
  const normalized = String(text ?? '').trim().replace(/\s+/g, ' ');
  if (!normalized) return [];

  const words = normalized.split(' ');
  const lines = [];
  let current = '';

  const pushWrappedWord = (word) => {
    let remaining = word;
    while (remaining.length > maxCharsPerLine && lines.length < maxLines) {
      const isLastAllowedLine = lines.length === maxLines - 1;
      if (isLastAllowedLine) {
        lines.push(remaining.slice(0, maxCharsPerLine - 1) + '…');
        remaining = '';
      } else {
        lines.push(remaining.slice(0, maxCharsPerLine));
        remaining = remaining.slice(maxCharsPerLine);
      }
    }
    if (remaining && lines.length < maxLines) {
      current = remaining;
    }
  };

  for (const word of words) {
    if (lines.length >= maxLines) break;
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else if (current) {
      lines.push(current);
      current = '';
      if (word.length > maxCharsPerLine) {
        pushWrappedWord(word);
      } else {
        current = word;
      }
    } else {
      pushWrappedWord(word);
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  return lines.slice(0, maxLines);
}

export function triggerBlobDownload(blob, filenameWithExt) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filenameWithExt;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function generateNestedQrSvg(payload, customization) {
  if (typeof window.QRCodeStyling !== 'function') {
    throw new Error('QR rendering library is unavailable.');
  }
  const qr = new window.QRCodeStyling(
    getQrOptions(payload, customization, CARD_QR_SIZE, 'svg')
  );
  const rawBlob = await qr.getRawData('svg');
  if (!(rawBlob instanceof Blob)) {
    throw new Error('Failed to generate vector QR code for card export.');
  }
  const rawText = await rawBlob.text();
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawText, 'image/svg+xml');
  const svgEl = doc.documentElement;
  if (!svgEl || svgEl.tagName.toLowerCase() !== 'svg') {
    throw new Error('Invalid SVG output from QR generator.');
  }

  const viewBox = svgEl.getAttribute('viewBox') || `0 0 ${CARD_QR_SIZE} ${CARD_QR_SIZE}`;
  const serializer = new XMLSerializer();
  const innerMarkup = Array.from(svgEl.childNodes)
    .map((node) => serializer.serializeToString(node))
    .join('');

  return { viewBox, innerMarkup };
}

async function rasterizeSvgToBlob(svgText, mimeType, quality) {
  const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to rasterize card artwork.'));
      el.src = svgUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = CARD_WIDTH;
    canvas.height = CARD_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable for card export.');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
    ctx.drawImage(img, 0, 0, CARD_WIDTH, CARD_HEIGHT);

    const blob = await new Promise((resolve) => {
      canvas.toBlob(resolve, mimeType, quality);
    });
    if (!blob || blob.type !== mimeType) {
      throw new Error(`Failed to encode card as ${mimeType}.`);
    }
    return blob;
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

export async function exportCardSvgString(svgText, format, filenameBase) {
  if (format === 'webp' && !isWebpEncodingSupported()) {
    throw new Error('WebP export is not supported in this browser. Try PNG, JPG, or SVG.');
  }

  if (format === 'svg') {
    const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    triggerBlobDownload(svgBlob, `${filenameBase}.svg`);
    return;
  }

  if (format === 'png') {
    const pngBlob = await rasterizeSvgToBlob(svgText, 'image/png');
    triggerBlobDownload(pngBlob, `${filenameBase}.png`);
    return;
  }

  if (format === 'jpg') {
    const jpgBlob = await rasterizeSvgToBlob(svgText, 'image/jpeg', CARD_JPEG_QUALITY);
    triggerBlobDownload(jpgBlob, `${filenameBase}.jpg`);
    return;
  }

  if (format === 'webp') {
    const webpBlob = await rasterizeSvgToBlob(svgText, 'image/webp', CARD_JPEG_QUALITY);
    triggerBlobDownload(webpBlob, `${filenameBase}.webp`);
    return;
  }

  throw new Error(`Unsupported export format: ${format}`);
}
