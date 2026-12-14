const WIFI_SPECIAL_CHARS_REGEX = /([\\;,:"])/g;

export function escapeWifiField(value) {
  return value.replace(WIFI_SPECIAL_CHARS_REGEX, '\\$1');
}

export function buildWifiPayload(input) {
  const ssid = escapeWifiField(input.ssid.trim());
  const hidden = input.hidden ? 'true' : 'false';

  if (input.security === 'nopass') {
    return `WIFI:T:nopass;S:${ssid};H:${hidden};;`;
  }

  const password = escapeWifiField(input.password);
  return `WIFI:T:${input.security};S:${ssid};P:${password};H:${hidden};;`;
}

export function escapeVcardValue(value) {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function buildVcardPayload(input, normalizedWebsite) {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const fullName = [firstName, lastName].filter(Boolean).join(' ');
  const org = input.organization.trim();
  const title = input.jobTitle.trim();
  const phone = input.phone.trim();
  const email = input.email.trim();
  const displayFn = fullName || org || phone || email;

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escapeVcardValue(lastName)};${escapeVcardValue(firstName)};;;`,
    `FN:${escapeVcardValue(displayFn)}`,
  ];

  if (org) lines.push(`ORG:${escapeVcardValue(org)}`);

  if (title) lines.push(`TITLE:${escapeVcardValue(title)}`);

  if (phone) lines.push(`TEL;TYPE=CELL:${phone}`);

  if (email) lines.push(`EMAIL;TYPE=INTERNET:${escapeVcardValue(email)}`);

  const website = normalizedWebsite ?? input.website.trim();
  if (website) lines.push(`URL:${escapeVcardValue(website)}`);

  lines.push('END:VCARD');
  return lines.join('\r\n');
}

export function buildUpiPayload(input) {
  const params = new URLSearchParams();
  params.set('pa', input.vpa.trim());
  params.set('pn', input.payeeName.trim());

  const amount = input.amount.trim();
  if (amount) {
    params.set('am', amount);
  }

  params.set('cu', 'INR');

  const note = input.note.trim();
  if (note) {
    params.set('tn', note);
  }

  return `upi://pay?${params.toString()}`;
}

function slugify(value, maxLength = 28) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, maxLength);
}

export function buildDownloadFilename(type, value, label) {
  if (type === 'url') {
    try {
      const host = new URL(value).hostname.replace(/^www\./, '');
      const slug = slugify(host, 32);
      return slug ? `qr-url-${slug}` : 'qr-url';
    } catch {
      return 'qr-url';
    }
  }

  if (type === 'upi') {
    const slug = slugify(label);
    return slug ? `qr-upi-${slug}` : 'qr-upi';
  }

  if (type === 'google-review') {
    return 'qr-google-review';
  }

  if (type === 'wifi') {
    const slug = slugify(label);
    return slug ? `qr-wifi-${slug}` : 'qr-wifi';
  }

  if (type === 'vcard') {
    return 'qr-vcard';
  }

  return 'qr-text';
}
