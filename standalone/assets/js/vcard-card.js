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

function buildContactRowIcon(type, x, y) {
  if (type === 'phone') {
    return `<path d="M ${x + 4} ${y + 3} h 4 l 2 5 l -2.5 1.5 a 10 10 0 0 0 4.5 4.5 l 1.5 -2.5 l 5 2 v 4 a 2 2 0 0 1 -2 2 a 15 15 0 0 1 -13 -13 a 2 2 0 0 1 2 -2 z" fill="none" stroke="#6d28d9" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />`;
  }
  if (type === 'email') {
    return `<rect x="${x + 2}" y="${y + 4}" width="18" height="14" rx="2.5" fill="none" stroke="#6d28d9" stroke-width="1.8" /><path d="M ${x + 3} ${y + 6} l 8 6 l 8 -6" fill="none" stroke="#6d28d9" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />`;
  }
  return `<circle cx="${x + 11}" cy="${y + 11}" r="8.5" fill="none" stroke="#6d28d9" stroke-width="1.8" /><path d="M ${x + 2.5} ${y + 11} h 17 M ${x + 11} ${y + 2.5} a 12 12 0 0 1 0 17 a 12 12 0 0 1 0 -17" fill="none" stroke="#6d28d9" stroke-width="1.6" />`;
}

export async function buildVcardCardSvg(
  vcardInput,
  payload,
  customization = createDefaultCustomization()
) {
  const firstName = String(vcardInput?.firstName ?? '').trim();
  const lastName = String(vcardInput?.lastName ?? '').trim();
  const jobTitle = String(vcardInput?.jobTitle ?? '').trim();
  const organization = String(vcardInput?.organization ?? '').trim();
  const phone = String(vcardInput?.phone ?? '').trim();
  const email = String(vcardInput?.email ?? '').trim();
  const website = String(vcardInput?.website ?? '').trim();
  const fullName = [firstName, lastName].filter(Boolean).join(' ') || organization || phone || email;
  const logoUrl = customization?.logo?.dataUrl || '';

  const { viewBox: qrViewBox, innerMarkup: qrInnerMarkup } = await generateNestedQrSvg(
    payload,
    customization
  );

  const nameLines = wrapText(fullName, 24, 2);
  const roleLineRaw = [jobTitle, organization].filter(Boolean).join(' • ');
  const roleLines = roleLineRaw ? wrapText(roleLineRaw, 38, 2) : [];

  const cardX = 60;
  const cardY = 48;
  const cardW = CARD_WIDTH - 120;
  const cardH = CARD_HEIGHT - 96;
  const centerX = CARD_WIDTH / 2;

  let cursorY = cardY + 52;
  const headerElements = [];

  if (logoUrl) {
    const logoSize = 84;
    const logoX = centerX - logoSize / 2;
    const logoY = cursorY;
    headerElements.push(
      `<rect x="${logoX - 8}" y="${logoY - 8}" width="${logoSize + 16}" height="${logoSize + 16}" rx="20" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2" />`,
      `<clipPath id="vcard-card-logo-clip"><rect x="${logoX}" y="${logoY}" width="${logoSize}" height="${logoSize}" rx="14" /></clipPath>`,
      `<image href="${escapeXml(logoUrl)}" x="${logoX}" y="${logoY}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet" clip-path="url(#vcard-card-logo-clip)" />`
    );
    cursorY += logoSize + 24;
  } else {
    cursorY += 10;
  }

  headerElements.push(
    `<text x="${centerX}" y="${cursorY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="20" font-weight="700" letter-spacing="3" fill="#6d28d9">DIGITAL BUSINESS CARD</text>`
  );
  cursorY += 48;

  nameLines.forEach((line, index) => {
    headerElements.push(
      `<text x="${centerX}" y="${cursorY + index * 48}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="42" font-weight="800" fill="#0f172a">${escapeXml(line)}</text>`
    );
  });
  cursorY += Math.max(1, nameLines.length) * 48 + 4;

  if (roleLines.length > 0) {
    roleLines.forEach((line, index) => {
      headerElements.push(
        `<text x="${centerX}" y="${cursorY + index * 32}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="24" font-weight="600" fill="#475569">${escapeXml(line)}</text>`
      );
    });
    cursorY += roleLines.length * 32;
  }

  const qrFrameSize = 620;
  const qrFrameX = centerX - qrFrameSize / 2;
  const qrFrameY = Math.max(cursorY + 18, 360);
  const qrInset = (qrFrameSize - CARD_QR_SIZE) / 2;

  let metaY = qrFrameY + qrFrameSize + 48;
  const metaElements = [
    `<text x="${centerX}" y="${metaY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="26" font-weight="800" fill="#0f172a">Scan to save contact</text>`,
  ];
  metaY += 38;

  const contactItems = [];
  if (phone) contactItems.push({ type: 'phone', value: phone });
  if (email) contactItems.push({ type: 'email', value: email });
  if (website) contactItems.push({ type: 'website', value: website });

  if (contactItems.length > 0) {
    const boxW = cardW - 140;
    const boxX = centerX - boxW / 2;
    const rowH = 44;
    const boxH = contactItems.length * rowH + 20;
    metaElements.push(
      `<rect x="${boxX}" y="${metaY - 12}" width="${boxW}" height="${boxH}" rx="18" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2" />`
    );

    contactItems.forEach((item, index) => {
      const rowY = metaY + 20 + index * rowH;
      const clipped = wrapText(item.value, 42, 1)[0] || item.value;
      metaElements.push(
        buildContactRowIcon(item.type, boxX + 28, rowY - 18),
        `<text x="${boxX + 64}" y="${rowY}" text-anchor="start" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="22" font-weight="600" fill="#0f172a">${escapeXml(clipped)}</text>`
      );
    });
  }

  const footerDividerY = cardY + cardH - 110;
  const footerTextY = footerDividerY + 50;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}">
  <defs>
    <clipPath id="vcard-card-clip">
      <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="36" />
    </clipPath>
  </defs>
  <rect x="0" y="0" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" fill="#f8fafc" />
  <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="36" fill="#ffffff" stroke="#e2e8f0" stroke-width="3" />
  <rect x="${cardX}" y="${cardY}" width="${cardW}" height="16" fill="#6d28d9" clip-path="url(#vcard-card-clip)" />

  ${headerElements.join('\n  ')}

  <rect x="${qrFrameX}" y="${qrFrameY}" width="${qrFrameSize}" height="${qrFrameSize}" rx="28" fill="#ffffff" stroke="#e2e8f0" stroke-width="2.5" />
  <svg x="${qrFrameX + qrInset}" y="${qrFrameY + qrInset}" width="${CARD_QR_SIZE}" height="${CARD_QR_SIZE}" viewBox="${escapeXml(qrViewBox)}">
    ${qrInnerMarkup}
  </svg>

  ${metaElements.join('\n  ')}

  <line x1="${cardX + 64}" y1="${footerDividerY}" x2="${cardX + cardW - 64}" y2="${footerDividerY}" stroke="#e2e8f0" stroke-width="2" />
  <text x="${centerX}" y="${footerTextY}" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="22" font-weight="500" fill="#64748b">Save this contact to your phone</text>
</svg>`;
}

export async function exportVcardCard(
  vcardInput,
  payload,
  format,
  filename,
  customization = createDefaultCustomization()
) {
  if (!payload) {
    throw new Error('Cannot export an empty Digital Business Card.');
  }
  const svgText = await buildVcardCardSvg(vcardInput, payload, customization);
  await exportCardSvgString(svgText, format, filename || 'digital-contact-card');
}
