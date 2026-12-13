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

export const DEFAULT_REVIEW_CTA = "We'd love your feedback!";

function buildFiveStarsSvg(centerX, y) {
  const starSize = 20;
  const gap = 48;
  const startX = centerX - gap * 2;
  const stars = [];

  for (let i = 0; i < 5; i++) {
    const cx = startX + i * gap;
    const pts = [];
    for (let j = 0; j < 10; j++) {
      const angle = (Math.PI / 5) * j - Math.PI / 2;
      const r = j % 2 === 0 ? starSize : starSize * 0.44;
      const px = (cx + Math.cos(angle) * r).toFixed(1);
      const py = (y + Math.sin(angle) * r).toFixed(1);
      pts.push(`${px},${py}`);
    }
    stars.push(`<polygon points="${pts.join(' ')}" fill="#f59e0b" />`);
  }

  return stars.join('\n  ');
}

export async function buildGoogleReviewCardSvg(
  reviewInput,
  payload,
  customization = createDefaultCustomization()
) {
  const businessName = String(reviewInput?.businessName ?? '').trim();
  const ctaText = String(reviewInput?.ctaText ?? '').trim() || DEFAULT_REVIEW_CTA;
  const logoUrl = customization?.logo?.dataUrl || '';

  const { viewBox: qrViewBox, innerMarkup: qrInnerMarkup } = await generateNestedQrSvg(
    payload,
    customization
  );

  const businessLines = businessName ? wrapText(businessName, 28, 2) : [];
  const ctaLines = wrapText(ctaText, 38, 2);

  const cardX = 60;
  const cardY = 48;
  const cardW = CARD_WIDTH - 120;
  const cardH = CARD_HEIGHT - 96;
  const centerX = CARD_WIDTH / 2;

  let cursorY = cardY + 56;
  const headerElements = [];

  if (logoUrl) {
    const logoSize = 92;
    const logoX = centerX - logoSize / 2;
    const logoY = cursorY;
    headerElements.push(
      `<rect x="${logoX - 8}" y="${logoY - 8}" width="${logoSize + 16}" height="${logoSize + 16}" rx="22" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2" />`,
      `<clipPath id="review-card-logo-clip"><rect x="${logoX}" y="${logoY}" width="${logoSize}" height="${logoSize}" rx="16" /></clipPath>`,
      `<image href="${escapeXml(logoUrl)}" x="${logoX}" y="${logoY}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet" clip-path="url(#review-card-logo-clip)" />`
    );
    cursorY += logoSize + 30;
  } else {
    cursorY += 14;
  }

  if (businessLines.length > 0) {
    businessLines.forEach((line, index) => {
      headerElements.push(
        `<text x="${centerX}" y="${cursorY + index * 46}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="38" font-weight="800" fill="#0f172a">${escapeXml(line)}</text>`
      );
    });
    cursorY += businessLines.length * 46 + 14;
  }

  headerElements.push(
    `<text x="${centerX}" y="${cursorY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="36" font-weight="800" fill="#0f172a">Enjoyed your experience?</text>`
  );
  cursorY += 46;

  headerElements.push(buildFiveStarsSvg(centerX, cursorY));
  cursorY += 48;

  ctaLines.forEach((line, index) => {
    headerElements.push(
      `<text x="${centerX}" y="${cursorY + index * 34}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="26" font-weight="600" fill="#5b21b6">${escapeXml(line)}</text>`
    );
  });

  const qrFrameSize = 640;
  const qrFrameX = centerX - qrFrameSize / 2;
  const qrFrameY = Math.max(cursorY + ctaLines.length * 34 + 16, 480);
  const qrInset = (qrFrameSize - CARD_QR_SIZE) / 2;

  const scanLabelY = qrFrameY + qrFrameSize + 64;
  const footerDividerY = cardY + cardH - 178;
  const footerTextY = footerDividerY + 52;
  const brandPillW = 300;
  const brandPillX = centerX - brandPillW / 2;
  const brandPillY = footerTextY + 28;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}">
  <defs>
    <clipPath id="review-card-clip">
      <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="36" />
    </clipPath>
  </defs>
  <rect x="0" y="0" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" fill="#f8fafc" />
  <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="36" fill="#ffffff" stroke="#e2e8f0" stroke-width="3" />
  <rect x="${cardX}" y="${cardY}" width="${cardW}" height="16" fill="#6d28d9" clip-path="url(#review-card-clip)" />

  ${headerElements.join('\n  ')}

  <rect x="${qrFrameX}" y="${qrFrameY}" width="${qrFrameSize}" height="${qrFrameSize}" rx="28" fill="#ffffff" stroke="#e2e8f0" stroke-width="2.5" />
  <svg x="${qrFrameX + qrInset}" y="${qrFrameY + qrInset}" width="${CARD_QR_SIZE}" height="${CARD_QR_SIZE}" viewBox="${escapeXml(qrViewBox)}">
    ${qrInnerMarkup}
  </svg>

  <text x="${centerX}" y="${scanLabelY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="30" font-weight="800" fill="#0f172a">Scan to leave a review</text>

  <line x1="${cardX + 64}" y1="${footerDividerY}" x2="${cardX + cardW - 64}" y2="${footerDividerY}" stroke="#e2e8f0" stroke-width="2" />
  <text x="${centerX}" y="${footerTextY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="24" font-weight="500" fill="#475569">Your feedback helps us improve.</text>

  <rect x="${brandPillX}" y="${brandPillY}" width="${brandPillW}" height="52" rx="999" fill="#f5f3ff" stroke="#ddd6fe" stroke-width="2" />
  <text x="${centerX}" y="${brandPillY + 34}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="22" font-weight="700" fill="#5b21b6">Google Review</text>
</svg>`;
}

export async function exportGoogleReviewCard(
  reviewInput,
  payload,
  format,
  filename,
  customization = createDefaultCustomization()
) {
  if (!payload) {
    throw new Error('Cannot export an empty Google Review Card.');
  }
  const svgText = await buildGoogleReviewCardSvg(reviewInput, payload, customization);
  await exportCardSvgString(svgText, format, filename || 'google-review-card');
}
