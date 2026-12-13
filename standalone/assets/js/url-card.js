import {
  CARD_HEIGHT,
  CARD_QR_SIZE,
  CARD_WIDTH,
  escapeXml,
  exportCardSvgString,
  generateNestedQrSvg,
  wrapText,
} from './card-utils.js';
import { createDefaultCustomization } from './customization.js';

export function extractDomainFromUrl(urlString) {
  try {
    const parsed = new URL(String(urlString ?? '').trim());
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

function buildLinkEmblemSvg(centerX, y) {
  return `
  <circle cx="${centerX}" cy="${y + 22}" r="28" fill="#f5f3ff" stroke="#ddd6fe" stroke-width="2" />
  <path d="M ${centerX - 4} ${y + 26} l 8 -8 M ${centerX - 10} ${y + 22} a 6 6 0 0 1 8 -8 l 2 2 M ${centerX + 10} ${y + 22} a 6 6 0 0 1 -8 8 l -2 -2" fill="none" stroke="#6d28d9" stroke-width="2.6" stroke-linecap="round" />`;
}

export async function buildUrlCardSvg(
  urlInput,
  payload,
  customization = createDefaultCustomization()
) {
  const websiteTitle = String(urlInput?.websiteTitle ?? '').trim();
  const ctaText = String(urlInput?.ctaText ?? '').trim();
  const domain = extractDomainFromUrl(payload);
  const headingText = websiteTitle || domain;
  const logoUrl = customization?.logo?.dataUrl || '';

  const { viewBox: qrViewBox, innerMarkup: qrInnerMarkup } = await generateNestedQrSvg(
    payload,
    customization
  );

  const headingLines = headingText ? wrapText(headingText, 26, 2) : [];
  const urlLines = wrapText(payload, 44, 2);
  const ctaLines = ctaText ? wrapText(ctaText, 42, 2) : [];

  const cardX = 60;
  const cardY = 48;
  const cardW = CARD_WIDTH - 120;
  const cardH = CARD_HEIGHT - 96;
  const centerX = CARD_WIDTH / 2;

  let cursorY = cardY + 52;
  const headerElements = [];

  if (logoUrl) {
    const logoSize = 88;
    const logoX = centerX - logoSize / 2;
    const logoY = cursorY;
    headerElements.push(
      `<rect x="${logoX - 8}" y="${logoY - 8}" width="${logoSize + 16}" height="${logoSize + 16}" rx="20" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2" />`,
      `<clipPath id="url-card-logo-clip"><rect x="${logoX}" y="${logoY}" width="${logoSize}" height="${logoSize}" rx="14" /></clipPath>`,
      `<image href="${escapeXml(logoUrl)}" x="${logoX}" y="${logoY}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet" clip-path="url(#url-card-logo-clip)" />`
    );
    cursorY += logoSize + 26;
  } else {
    headerElements.push(buildLinkEmblemSvg(centerX, cursorY));
    cursorY += 78;
  }

  if (headingLines.length > 0) {
    headingLines.forEach((line, index) => {
      headerElements.push(
        `<text x="${centerX}" y="${cursorY + index * 46}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="38" font-weight="800" fill="#0f172a">${escapeXml(line)}</text>`
      );
    });
    cursorY += headingLines.length * 46 + 10;
  }

  headerElements.push(
    `<text x="${centerX}" y="${cursorY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="24" font-weight="800" letter-spacing="3.5" fill="#6d28d9">SCAN TO VISIT</text>`
  );

  const qrFrameSize = 640;
  const qrFrameX = centerX - qrFrameSize / 2;
  const qrFrameY = Math.max(cursorY + 30, 390);
  const qrInset = (qrFrameSize - CARD_QR_SIZE) / 2;

  let metaY = qrFrameY + qrFrameSize + 44;
  const urlBoxW = cardW - 140;
  const urlBoxX = centerX - urlBoxW / 2;
  const urlBoxH = urlLines.length * 32 + 28;

  const metaElements = [
    `<rect x="${urlBoxX}" y="${metaY - 24}" width="${urlBoxW}" height="${urlBoxH}" rx="16" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2" />`,
  ];

  urlLines.forEach((line, index) => {
    metaElements.push(
      `<text x="${centerX}" y="${metaY + 8 + index * 32}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="22" font-weight="600" fill="#0f172a">${escapeXml(line)}</text>`
    );
  });
  metaY += urlBoxH + 22;

  if (ctaLines.length > 0) {
    ctaLines.forEach((line, index) => {
      metaElements.push(
        `<text x="${centerX}" y="${metaY + index * 32}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="24" font-weight="700" fill="#5b21b6">${escapeXml(line)}</text>`
      );
    });
  }

  const footerDividerY = cardY + cardH - 112;
  const footerTextY = footerDividerY + 52;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}">
  <defs>
    <clipPath id="url-card-clip">
      <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="36" />
    </clipPath>
  </defs>
  <rect x="0" y="0" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" fill="#f8fafc" />
  <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="36" fill="#ffffff" stroke="#e2e8f0" stroke-width="3" />
  <rect x="${cardX}" y="${cardY}" width="${cardW}" height="16" fill="#6d28d9" clip-path="url(#url-card-clip)" />

  ${headerElements.join('\n  ')}

  <rect x="${qrFrameX}" y="${qrFrameY}" width="${qrFrameSize}" height="${qrFrameSize}" rx="28" fill="#ffffff" stroke="#e2e8f0" stroke-width="2.5" />
  <svg x="${qrFrameX + qrInset}" y="${qrFrameY + qrInset}" width="${CARD_QR_SIZE}" height="${CARD_QR_SIZE}" viewBox="${escapeXml(qrViewBox)}">
    ${qrInnerMarkup}
  </svg>

  ${metaElements.join('\n  ')}

  <line x1="${cardX + 64}" y1="${footerDividerY}" x2="${cardX + cardW - 64}" y2="${footerDividerY}" stroke="#e2e8f0" stroke-width="2" />
  <text x="${centerX}" y="${footerTextY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="22" font-weight="500" fill="#64748b">Scan with your camera to open this link.</text>
</svg>`;
}

export async function exportUrlCard(
  urlInput,
  payload,
  format,
  filename,
  customization = createDefaultCustomization()
) {
  if (!payload) {
    throw new Error('Cannot export an empty Website QR Card.');
  }
  const svgText = await buildUrlCardSvg(urlInput, payload, customization);
  await exportCardSvgString(svgText, format, filename || 'website-qr-card');
}
