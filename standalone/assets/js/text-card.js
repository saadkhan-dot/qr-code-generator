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

export function buildTextPreviewSnippet(text, maxChars = 96) {
  const collapsed = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';
  if (collapsed.length <= maxChars) return collapsed;
  return `${collapsed.slice(0, maxChars - 1)}…`;
}

function buildDocumentEmblemSvg(centerX, y) {
  return `
  <circle cx="${centerX}" cy="${y + 22}" r="28" fill="#f5f3ff" stroke="#ddd6fe" stroke-width="2" />
  <rect x="${centerX - 10}" y="${y + 10}" width="20" height="24" rx="3" fill="none" stroke="#6d28d9" stroke-width="2.4" />
  <line x1="${centerX - 5}" y1="${y + 18}" x2="${centerX + 5}" y2="${y + 18}" stroke="#6d28d9" stroke-width="2" stroke-linecap="round" />
  <line x1="${centerX - 5}" y1="${y + 24}" x2="${centerX + 5}" y2="${y + 24}" stroke="#6d28d9" stroke-width="2" stroke-linecap="round" />`;
}

export async function buildTextCardSvg(
  textInput,
  payload,
  customization = createDefaultCustomization()
) {
  const heading = String(textInput?.heading ?? '').trim();
  const intro = String(textInput?.intro ?? '').trim();
  const logoUrl = customization?.logo?.dataUrl || '';

  const { viewBox: qrViewBox, innerMarkup: qrInnerMarkup } = await generateNestedQrSvg(
    payload,
    customization
  );

  const headingLines = heading ? wrapText(heading, 26, 2) : [];
  const introLines = intro ? wrapText(intro, 42, 2) : [];
  const snippet = buildTextPreviewSnippet(payload, 56);
  const snippetLines = snippet ? wrapText(snippet, 42, 2) : [];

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
      `<clipPath id="text-card-logo-clip"><rect x="${logoX}" y="${logoY}" width="${logoSize}" height="${logoSize}" rx="14" /></clipPath>`,
      `<image href="${escapeXml(logoUrl)}" x="${logoX}" y="${logoY}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet" clip-path="url(#text-card-logo-clip)" />`
    );
    cursorY += logoSize + 26;
  } else {
    headerElements.push(buildDocumentEmblemSvg(centerX, cursorY));
    cursorY += 78;
  }

  if (headingLines.length > 0) {
    headingLines.forEach((line, index) => {
      headerElements.push(
        `<text x="${centerX}" y="${cursorY + index * 46}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="38" font-weight="800" fill="#0f172a">${escapeXml(line)}</text>`
      );
    });
    cursorY += headingLines.length * 46 + 8;
  }

  if (introLines.length > 0) {
    introLines.forEach((line, index) => {
      headerElements.push(
        `<text x="${centerX}" y="${cursorY + index * 32}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="23" font-weight="500" fill="#475569">${escapeXml(line)}</text>`
      );
    });
    cursorY += introLines.length * 32 + 6;
  }

  const qrFrameSize = 640;
  const qrFrameX = centerX - qrFrameSize / 2;
  const qrFrameY = Math.max(cursorY + 20, 360);
  const qrInset = (qrFrameSize - CARD_QR_SIZE) / 2;

  let metaY = qrFrameY + qrFrameSize + 50;
  const metaElements = [
    `<text x="${centerX}" y="${metaY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="26" font-weight="800" letter-spacing="2.5" fill="#6d28d9">SCAN TO READ</text>`,
  ];
  metaY += 36;

  if (snippetLines.length > 0) {
    const boxW = cardW - 140;
    const boxX = centerX - boxW / 2;
    const boxH = snippetLines.length * 32 + 50;
    metaElements.push(
      `<rect x="${boxX}" y="${metaY - 12}" width="${boxW}" height="${boxH}" rx="16" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2" />`,
      `<text x="${centerX}" y="${metaY + 12}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="16" font-weight="700" letter-spacing="1.5" fill="#64748b">MESSAGE SUMMARY</text>`
    );
    snippetLines.forEach((line, index) => {
      metaElements.push(
        `<text x="${centerX}" y="${metaY + 42 + index * 32}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="22" font-weight="500" fill="#0f172a">${escapeXml(line)}</text>`
      );
    });
  }

  const footerDividerY = cardY + cardH - 112;
  const footerTextY = footerDividerY + 52;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}">
  <defs>
    <clipPath id="text-card-clip">
      <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="36" />
    </clipPath>
  </defs>
  <rect x="0" y="0" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" fill="#f8fafc" />
  <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="36" fill="#ffffff" stroke="#e2e8f0" stroke-width="3" />
  <rect x="${cardX}" y="${cardY}" width="${cardW}" height="16" fill="#6d28d9" clip-path="url(#text-card-clip)" />

  ${headerElements.join('\n  ')}

  <rect x="${qrFrameX}" y="${qrFrameY}" width="${qrFrameSize}" height="${qrFrameSize}" rx="28" fill="#ffffff" stroke="#e2e8f0" stroke-width="2.5" />
  <svg x="${qrFrameX + qrInset}" y="${qrFrameY + qrInset}" width="${CARD_QR_SIZE}" height="${CARD_QR_SIZE}" viewBox="${escapeXml(qrViewBox)}">
    ${qrInnerMarkup}
  </svg>

  ${metaElements.join('\n  ')}

  <line x1="${cardX + 64}" y1="${footerDividerY}" x2="${cardX + cardW - 64}" y2="${footerDividerY}" stroke="#e2e8f0" stroke-width="2" />
  <text x="${centerX}" y="${footerTextY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="22" font-weight="500" fill="#64748b">Scan to view the full message.</text>
</svg>`;
}

export async function exportTextCard(
  textInput,
  payload,
  format,
  filename,
  customization = createDefaultCustomization()
) {
  if (!payload) {
    throw new Error('Cannot export an empty Text QR Card.');
  }
  const svgText = await buildTextCardSvg(textInput, payload, customization);
  await exportCardSvgString(svgText, format, filename || 'text-qr-card');
}
