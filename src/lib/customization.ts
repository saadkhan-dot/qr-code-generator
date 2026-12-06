import type {
  LogoConfig,
  QrCustomization,
  QrErrorCorrectionLevel,
  SupportedCornerDotStyle,
  SupportedCornerSquareStyle,
  SupportedDotStyle,
} from '../types/customization';

export const DEFAULT_FOREGROUND_COLOR = '#000000';
export const DEFAULT_BACKGROUND_COLOR = '#ffffff';
export const DEFAULT_LOGO_SIZE_PERCENT = 15;
export const MIN_LOGO_SIZE_PERCENT = 10;
export const MAX_LOGO_SIZE_PERCENT = 20;
export const MAX_LOGO_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_LOGO_RAW_DIMENSION = 8192;
export const MAX_LOGO_PIXEL_COUNT = 25_000_000;
export const MAX_LOGO_RENDER_DIMENSION = 512;
export const ALLOWED_LOGO_MIME_TYPES = ['image/png', 'image/jpeg'] as const;

export const DEFAULT_CUSTOMIZATION: QrCustomization = {
  foregroundColor: DEFAULT_FOREGROUND_COLOR,
  backgroundColor: DEFAULT_BACKGROUND_COLOR,
  themeId: 'classic',
  dotStyle: 'square',
  cornerSquareStyle: 'square',
  cornerDotStyle: 'square',
  logo: null,
};

export const DOT_STYLE_OPTIONS: { value: SupportedDotStyle; label: string }[] = [
  { value: 'square', label: 'Square' },
  { value: 'rounded', label: 'Rounded' },
  { value: 'dots', label: 'Dots' },
  { value: 'classy-rounded', label: 'Classy' },
];

export const CORNER_SQUARE_OPTIONS: { value: SupportedCornerSquareStyle; label: string }[] = [
  { value: 'square', label: 'Square' },
  { value: 'extra-rounded', label: 'Rounded' },
  { value: 'dot', label: 'Dot' },
];

export const CORNER_DOT_OPTIONS: { value: SupportedCornerDotStyle; label: string }[] = [
  { value: 'square', label: 'Square' },
  { value: 'dot', label: 'Dot' },
];

const SHORT_HEX_REGEX = /^#?([0-9a-fA-F]{3})$/;
const FULL_HEX_REGEX = /^#?([0-9a-fA-F]{6})$/;

export function normalizeHexColor(input: string): string | null {
  const trimmed = input.trim();
  const fullMatch = FULL_HEX_REGEX.exec(trimmed);
  if (fullMatch) {
    return `#${fullMatch[1].toLowerCase()}`;
  }

  const shortMatch = SHORT_HEX_REGEX.exec(trimmed);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].toLowerCase().split('');
    return `#${r}${r}${g}${g}${b}${b}`;
  }

  return null;
}

export function isValidHexColor(input: string): boolean {
  return normalizeHexColor(input) !== null;
}

export function getErrorCorrectionLevel(hasLogo: boolean): QrErrorCorrectionLevel {
  return hasLogo ? 'H' : 'M';
}

export function clampLogoSize(sizePercent: number): number {
  if (!Number.isFinite(sizePercent)) {
    return DEFAULT_LOGO_SIZE_PERCENT;
  }
  return Math.min(MAX_LOGO_SIZE_PERCENT, Math.max(MIN_LOGO_SIZE_PERCENT, Math.round(sizePercent)));
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];

export function detectImageSignature(bytes: Uint8Array): 'image/png' | 'image/jpeg' | null {
  if (bytes.length >= PNG_SIGNATURE.length && PNG_SIGNATURE.every((b, i) => bytes[i] === b)) {
    return 'image/png';
  }
  if (bytes.length >= JPEG_SIGNATURE.length && JPEG_SIGNATURE.every((b, i) => bytes[i] === b)) {
    return 'image/jpeg';
  }
  return null;
}

export function validateLogoFile(file: Pick<File, 'type' | 'size'>): { valid: boolean; error?: string } {
  if (!ALLOWED_LOGO_MIME_TYPES.includes(file.type as (typeof ALLOWED_LOGO_MIME_TYPES)[number])) {
    return {
      valid: false,
      error: 'Only PNG and JPEG images are supported.',
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: 'The selected image file is empty.',
    };
  }

  if (file.size > MAX_LOGO_FILE_BYTES) {
    return {
      valid: false,
      error: 'Logo file must be 2 MB or smaller.',
    };
  }

  return { valid: true };
}

export function validateLogoDimensions(width: number, height: number): { valid: boolean; error?: string } {
  if (width <= 0 || height <= 0) {
    return { valid: false, error: 'The selected file is not a valid image.' };
  }
  if (width > MAX_LOGO_RAW_DIMENSION || height > MAX_LOGO_RAW_DIMENSION || width * height > MAX_LOGO_PIXEL_COUNT) {
    return {
      valid: false,
      error: 'Image dimensions are too large. Please use an image smaller than 5000 × 5000 px.',
    };
  }
  return { valid: true };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unable to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.readAsDataURL(file);
  });
}

function decodeAndNormalizeLogo(dataUrl: string, mimeType: 'image/png' | 'image/jpeg'): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const dimCheck = validateLogoDimensions(img.naturalWidth, img.naturalHeight);
      if (!dimCheck.valid) {
        reject(new Error(dimCheck.error));
        return;
      }

      const maxDim = Math.max(img.naturalWidth, img.naturalHeight);
      if (maxDim <= MAX_LOGO_RENDER_DIMENSION) {
        resolve(dataUrl);
        return;
      }

      const scale = MAX_LOGO_RENDER_DIMENSION / maxDim;
      const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
      const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }

      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      resolve(canvas.toDataURL(mimeType, 0.92));
    };
    img.onerror = () => reject(new Error('The selected file is corrupted or cannot be decoded.'));
    img.src = dataUrl;
  });
}

export async function processLogoFile(file: File): Promise<LogoConfig> {
  const check = validateLogoFile(file);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const headerBuffer = await file.slice(0, 12).arrayBuffer();
  const detectedType = detectImageSignature(new Uint8Array(headerBuffer));
  if (!detectedType) {
    throw new Error('File content is not a valid PNG or JPEG image.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const normalizedDataUrl = await decodeAndNormalizeLogo(rawDataUrl, detectedType);

  return {
    dataUrl: normalizedDataUrl,
    fileName: file.name,
    sizePercent: DEFAULT_LOGO_SIZE_PERCENT,
  };
}
