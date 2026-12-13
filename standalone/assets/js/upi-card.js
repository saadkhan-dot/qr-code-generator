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

export async function buildUpiCardSvg(
  upiInput,
  payload,
  customization = createDefaultCustomization()
) {
  const payeeName = String(upiInput?.payeeName ?? '').trim();
  const upiId = String(upiInput?.upiId ?? '').trim();
  const amount = String(upiInput?.amount ?? '').trim();
  const note = String(upiInput?.note ?? '').trim();
  const logoUrl = customization?.logo?.dataUrl || '';

  const { viewBox: qrViewBox, innerMarkup: qrInnerMarkup } = await generateNestedQrSvg(
    payload,
    customization
  );

  const nameLines = wrapText(payeeName, 26, 2);
  const noteLines = note ? wrapText(note, 44, 2) : [];

  const cardX = 60;
  const cardY = 48;
  const cardW = CARD_WIDTH - 120;
  const cardH = CARD_HEIGHT - 96;
  const centerX = CARD_WIDTH / 2;

  let cursorY = cardY + 58;
  const headerElements = [];

  if (logoUrl) {
    const logoSize = 96;
    const logoX = centerX - logoSize / 2;
    const logoY = cursorY;
    headerElements.push(
      `<rect x="${logoX - 8}" y="${logoY - 8}" width="${logoSize + 16}" height="${logoSize + 16}" rx="22" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2" />`,
      `<clipPath id="upi-card-logo-clip"><rect x="${logoX}" y="${logoY}" width="${logoSize}" height="${logoSize}" rx="16" /></clipPath>`,
      `<image href="${escapeXml(logoUrl)}" x="${logoX}" y="${logoY}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet" clip-path="url(#upi-card-logo-clip)" />`
    );
    cursorY += logoSize + 34;
  } else {
    cursorY += 10;
  }

  headerElements.push(
    `<text x="${centerX}" y="${cursorY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="22" font-weight="700" letter-spacing="3" fill="#6d28d9">UPI MERCHANT PAYMENT</text>`
  );
  cursorY += 50;

  nameLines.forEach((line, index) => {
    headerElements.push(
      `<text x="${centerX}" y="${cursorY + index * 52}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="44" font-weight="800" fill="#0f172a">${escapeXml(line)}</text>`
    );
  });
  cursorY += Math.max(1, nameLines.length) * 52 + 22;

  const scanPayY = cursorY;
  const qrFrameSize = 640;
  const qrFrameX = centerX - qrFrameSize / 2;
  const qrFrameY = scanPayY + 26;
  const qrInset = (qrFrameSize - CARD_QR_SIZE) / 2;

  let metaY = qrFrameY + qrFrameSize + 54;
  const vpaFontSize = upiId.length > 34 ? 24 : 28;
  const vpaBoxW = Math.min(cardW - 120, Math.max(520, upiId.length * 17 + 180));
  const vpaBoxX = centerX - vpaBoxW / 2;

  const metaElements = [
    `<rect x="${vpaBoxX}" y="${metaY - 38}" width="${vpaBoxW}" height="58" rx="16" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2" />`,
    `<text x="${centerX}" y="${metaY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="${vpaFontSize}" font-weight="600" fill="#0f172a">UPI ID: ${escapeXml(upiId)}</text>`,
  ];
  metaY += 52;

  if (amount) {
    const amountText = `Amount: \u20B9${amount}`;
    const amountBoxW = Math.min(cardW - 160, Math.max(280, amountText.length * 20 + 80));
    const amountBoxX = centerX - amountBoxW / 2;
    metaElements.push(
      `<rect x="${amountBoxX}" y="${metaY - 34}" width="${amountBoxW}" height="52" rx="999" fill="#f5f3ff" stroke="#ddd6fe" stroke-width="2" />`,
      `<text x="${centerX}" y="${metaY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="26" font-weight="700" fill="#5b21b6">${escapeXml(amountText)}</text>`
    );
    metaY += 52;
  }

  if (noteLines.length > 0) {
    noteLines.forEach((line, index) => {
      metaElements.push(
        `<text x="${centerX}" y="${metaY + index * 32}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="24" font-weight="500" fill="#475569">${escapeXml(line)}</text>`
      );
    });
  }

  const footerDividerY = cardY + cardH - 182;
  const footerTextY = footerDividerY + 48;
  const brandBoxY = footerTextY + 26;
  const brandBoxW = 540;
  const brandBoxX = centerX - brandBoxW / 2;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}">
  <defs>
    <clipPath id="upi-card-clip">
      <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="36" />
    </clipPath>
  </defs>
  <rect x="0" y="0" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" fill="#f8fafc" />
  <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="36" fill="#ffffff" stroke="#e2e8f0" stroke-width="3" />
  <rect x="${cardX}" y="${cardY}" width="${cardW}" height="16" fill="#6d28d9" clip-path="url(#upi-card-clip)" />

  ${headerElements.join('\n  ')}

  <text x="${centerX}" y="${scanPayY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="30" font-weight="800" letter-spacing="4" fill="#0f172a">SCAN &amp; PAY</text>

  <rect x="${qrFrameX}" y="${qrFrameY}" width="${qrFrameSize}" height="${qrFrameSize}" rx="28" fill="#ffffff" stroke="#e2e8f0" stroke-width="2.5" />
  <svg x="${qrFrameX + qrInset}" y="${qrFrameY + qrInset}" width="${CARD_QR_SIZE}" height="${CARD_QR_SIZE}" viewBox="${escapeXml(qrViewBox)}">
    ${qrInnerMarkup}
  </svg>

  ${metaElements.join('\n  ')}

  <line x1="${cardX + 64}" y1="${footerDividerY}" x2="${cardX + cardW - 64}" y2="${footerDividerY}" stroke="#e2e8f0" stroke-width="2" />
  <text x="${centerX}" y="${footerTextY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="26" font-weight="700" fill="#0f172a">Scan &amp; Pay with any UPI app</text>
  <rect x="${brandBoxX}" y="${brandBoxY}" width="${brandBoxW}" height="64" rx="14" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="8 6" />
  <text x="${centerX}" y="${brandBoxY + 40}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="20" font-weight="600" fill="#64748b">Space for authorized UPI / BHIM branding</text>
</svg>`;
}

export async function exportUpiCard(
  upiInput,
  payload,
  format,
  filename,
  customization = createDefaultCustomization()
) {
  if (!payload) {
    throw new Error('Cannot export an empty UPI Merchant Card.');
  }
  const svgText = await buildUpiCardSvg(upiInput, payload, customization);
  await exportCardSvgString(svgText, format, filename || 'upi-merchant-card');
}
