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

export function formatWifiSecurityLabel(security, hidden) {
  let base = 'WPA / WPA2';
  if (security === 'WEP') base = 'WEP';
  else if (security === 'nopass') base = 'Open Network (No Password)';
  return hidden ? `${base} • Hidden Network` : base;
}

function buildWifiEmblemSvg(centerX, y) {
  return `
  <circle cx="${centerX}" cy="${y + 22}" r="28" fill="#f5f3ff" stroke="#ddd6fe" stroke-width="2" />
  <path d="M ${centerX - 16} ${y + 19} A 22 22 0 0 1 ${centerX + 16} ${y + 19}" fill="none" stroke="#6d28d9" stroke-width="3" stroke-linecap="round" />
  <path d="M ${centerX - 10} ${y + 25} A 14 14 0 0 1 ${centerX + 10} ${y + 25}" fill="none" stroke="#6d28d9" stroke-width="3" stroke-linecap="round" />
  <circle cx="${centerX}" cy="${y + 32}" r="3" fill="#6d28d9" />`;
}

export async function buildWifiCardSvg(
  wifiInput,
  payload,
  customization = createDefaultCustomization()
) {
  const ssid = String(wifiInput?.ssid ?? '').trim();
  const password = String(wifiInput?.password ?? '');
  const security = wifiInput?.security || 'WPA';
  const hidden = Boolean(wifiInput?.hidden);
  const locationName = String(wifiInput?.locationName ?? '').trim();
  const footerMessage = String(wifiInput?.footerMessage ?? '').trim();
  const showPassword = Boolean(wifiInput?.showPasswordOnCard) && security !== 'nopass' && password.length > 0;
  const logoUrl = customization?.logo?.dataUrl || '';

  const { viewBox: qrViewBox, innerMarkup: qrInnerMarkup } = await generateNestedQrSvg(
    payload,
    customization
  );

  const locationLines = locationName ? wrapText(locationName, 30, 2) : [];
  const ssidLines = wrapText(ssid, 24, 2);
  const passwordLines = showPassword ? wrapText(`Password: ${password}`, 34, 2) : [];
  const footerLines = footerMessage ? wrapText(footerMessage, 44, 2) : [];

  const cardX = 60;
  const cardY = 48;
  const cardW = CARD_WIDTH - 120;
  const cardH = CARD_HEIGHT - 96;
  const centerX = CARD_WIDTH / 2;

  let cursorY = cardY + 52;
  const headerElements = [];

  if (logoUrl) {
    const logoSize = 86;
    const logoX = centerX - logoSize / 2;
    const logoY = cursorY;
    headerElements.push(
      `<rect x="${logoX - 8}" y="${logoY - 8}" width="${logoSize + 16}" height="${logoSize + 16}" rx="20" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2" />`,
      `<clipPath id="wifi-card-logo-clip"><rect x="${logoX}" y="${logoY}" width="${logoSize}" height="${logoSize}" rx="14" /></clipPath>`,
      `<image href="${escapeXml(logoUrl)}" x="${logoX}" y="${logoY}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet" clip-path="url(#wifi-card-logo-clip)" />`
    );
    cursorY += logoSize + 24;
  } else {
    headerElements.push(buildWifiEmblemSvg(centerX, cursorY));
    cursorY += 76;
  }

  headerElements.push(
    `<text x="${centerX}" y="${cursorY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="22" font-weight="700" letter-spacing="3" fill="#6d28d9">WI-FI ACCESS</text>`
  );
  cursorY += 40;

  if (locationLines.length > 0) {
    locationLines.forEach((line, index) => {
      headerElements.push(
        `<text x="${centerX}" y="${cursorY + index * 32}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="24" font-weight="600" fill="#475569">${escapeXml(line)}</text>`
      );
    });
    cursorY += locationLines.length * 32 + 10;
  }

  ssidLines.forEach((line, index) => {
    headerElements.push(
      `<text x="${centerX}" y="${cursorY + index * 48}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="40" font-weight="800" fill="#0f172a">${escapeXml(line)}</text>`
    );
  });

  const qrFrameSize = 640;
  const qrFrameX = centerX - qrFrameSize / 2;
  const qrFrameY = Math.max(cursorY + ssidLines.length * 48 + 14, 390);
  const qrInset = (qrFrameSize - CARD_QR_SIZE) / 2;

  let metaY = qrFrameY + qrFrameSize + 52;
  const metaElements = [
    `<text x="${centerX}" y="${metaY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="28" font-weight="800" fill="#0f172a">Scan to connect to Wi-Fi</text>`,
  ];
  metaY += 46;

  const secLabel = formatWifiSecurityLabel(security, hidden);
  const secBoxW = Math.min(cardW - 120, Math.max(360, secLabel.length * 15 + 72));
  const secBoxX = centerX - secBoxW / 2;
  metaElements.push(
    `<rect x="${secBoxX}" y="${metaY - 34}" width="${secBoxW}" height="48" rx="999" fill="#f5f3ff" stroke="#ddd6fe" stroke-width="2" />`,
    `<text x="${centerX}" y="${metaY - 2}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="22" font-weight="700" fill="#5b21b6">${escapeXml(secLabel)}</text>`
  );
  metaY += 52;

  if (passwordLines.length > 0) {
    const passBoxH = passwordLines.length * 32 + 26;
    const passBoxW = cardW - 160;
    const passBoxX = centerX - passBoxW / 2;
    metaElements.push(
      `<rect x="${passBoxX}" y="${metaY - 32}" width="${passBoxW}" height="${passBoxH}" rx="14" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2" />`
    );
    passwordLines.forEach((line, index) => {
      metaElements.push(
        `<text x="${centerX}" y="${metaY + index * 32}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="24" font-weight="600" fill="#0f172a">${escapeXml(line)}</text>`
      );
    });
  }

  const footerDividerY = cardY + cardH - 118;
  const footerTextY = footerDividerY + 52;
  const footerElements = [];

  if (footerLines.length > 0) {
    footerLines.forEach((line, index) => {
      footerElements.push(
        `<text x="${centerX}" y="${footerTextY + index * 30}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="22" font-weight="500" fill="#475569">${escapeXml(line)}</text>`
      );
    });
  } else {
    footerElements.push(
      `<text x="${centerX}" y="${footerTextY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="22" font-weight="500" fill="#64748b">Point your phone camera at the QR code to join</text>`
    );
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}">
  <defs>
    <clipPath id="wifi-card-clip">
      <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="36" />
    </clipPath>
  </defs>
  <rect x="0" y="0" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" fill="#f8fafc" />
  <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="36" fill="#ffffff" stroke="#e2e8f0" stroke-width="3" />
  <rect x="${cardX}" y="${cardY}" width="${cardW}" height="16" fill="#6d28d9" clip-path="url(#wifi-card-clip)" />

  ${headerElements.join('\n  ')}

  <rect x="${qrFrameX}" y="${qrFrameY}" width="${qrFrameSize}" height="${qrFrameSize}" rx="28" fill="#ffffff" stroke="#e2e8f0" stroke-width="2.5" />
  <svg x="${qrFrameX + qrInset}" y="${qrFrameY + qrInset}" width="${CARD_QR_SIZE}" height="${CARD_QR_SIZE}" viewBox="${escapeXml(qrViewBox)}">
    ${qrInnerMarkup}
  </svg>

  ${metaElements.join('\n  ')}

  <line x1="${cardX + 64}" y1="${footerDividerY}" x2="${cardX + cardW - 64}" y2="${footerDividerY}" stroke="#e2e8f0" stroke-width="2" />
  ${footerElements.join('\n  ')}
</svg>`;
}

export async function exportWifiCard(
  wifiInput,
  payload,
  format,
  filename,
  customization = createDefaultCustomization()
) {
  if (!payload) {
    throw new Error('Cannot export an empty Wi-Fi Access Card.');
  }
  const svgText = await buildWifiCardSvg(wifiInput, payload, customization);
  await exportCardSvgString(svgText, format, filename || 'wifi-access-card');
}
