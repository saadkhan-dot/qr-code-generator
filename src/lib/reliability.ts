import type { QrCustomization, QrErrorCorrectionLevel } from '../types/customization';
import type { PngResolution } from '../types/qr';
import { getErrorCorrectionLevel, normalizeHexColor } from './customization';

export interface ContrastAssessment {
  contrastRatio: number;
  foregroundLuminance: number;
  backgroundLuminance: number;
  isReversed: boolean;
  level: 'good' | 'caution' | 'poor';
  warnings: string[];
}

export interface QrMetrics {
  version: number;
  moduleCount: number;
  marginPx: number;
  moduleSizePx: number;
  quietZoneModules: number;
}

export interface ReliabilityReport {
  contrast: ContrastAssessment;
  metrics: QrMetrics;
  warnings: string[];
}

// ISO/IEC 18004 Byte-mode capacities (versions 1..40) for EC levels M and H
const BYTE_CAPACITY_M = [
  14, 26, 42, 62, 84, 106, 122, 152, 180, 213,
  251, 287, 331, 362, 412, 450, 504, 560, 624, 666,
  711, 779, 857, 911, 997, 1059, 1125, 1190, 1264, 1370,
  1452, 1538, 1628, 1722, 1809, 1911, 1989, 2099, 2213, 2331,
];

const BYTE_CAPACITY_H = [
  7, 14, 24, 34, 44, 58, 64, 84, 98, 119,
  137, 155, 177, 194, 220, 250, 280, 310, 338, 382,
  403, 439, 461, 511, 535, 593, 625, 658, 698, 742,
  790, 842, 898, 958, 983, 1051, 1093, 1139, 1219, 1273,
];

function linearizeChannel(channel255: number): number {
  const srgb = channel255 / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(hexColor: string): number | null {
  const normalized = normalizeHexColor(hexColor);
  if (!normalized) {
    return null;
  }
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  return 0.2126 * linearizeChannel(r) + 0.7152 * linearizeChannel(g) + 0.0722 * linearizeChannel(b);
}

export function assessContrast(foregroundColor: string, backgroundColor: string): ContrastAssessment {
  const fgLum = getRelativeLuminance(foregroundColor);
  const bgLum = getRelativeLuminance(backgroundColor);

  if (fgLum === null || bgLum === null) {
    return {
      contrastRatio: 1,
      foregroundLuminance: 0,
      backgroundLuminance: 0,
      isReversed: false,
      level: 'poor',
      warnings: ['Invalid foreground or background color value.'],
    };
  }

  const lighter = Math.max(fgLum, bgLum);
  const darker = Math.min(fgLum, bgLum);
  const contrastRatio = Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
  const isReversed = fgLum > bgLum;
  const warnings: string[] = [];

  if (isReversed) {
    warnings.push(
      'Foreground is lighter than background. Many QR scanners fail on inverted colors; use a dark foreground on a light background.'
    );
  }

  let level: ContrastAssessment['level'] = 'good';
  if (contrastRatio < 3) {
    level = 'poor';
    warnings.push(
      `Very low contrast (${contrastRatio}:1). Colors are too similar and may fail to scan. Use a dark foreground on a light background.`
    );
  } else if (contrastRatio < 4.5) {
    level = 'caution';
    warnings.push(
      `Moderate contrast (${contrastRatio}:1). Scanning may be unreliable in dim light or on printed materials.`
    );
  } else if (isReversed) {
    level = 'caution';
  }

  return {
    contrastRatio,
    foregroundLuminance: fgLum,
    backgroundLuminance: bgLum,
    isReversed,
    level,
    warnings,
  };
}

export type QrEncodingMode = 'Numeric' | 'Alphanumeric' | 'Byte';

export interface QrCapacityResult {
  fits: boolean;
  mode: QrEncodingMode;
  encodedLength: number;
  maxCapacity: number;
  errorCorrectionLevel: QrErrorCorrectionLevel;
  error?: string;
}

// Exact Version 40 capacities verified against the bundled qrcode-generator encoder
const MAX_CAPACITY_BY_EC: Record<QrErrorCorrectionLevel, Record<QrEncodingMode, number>> = {
  M: { Numeric: 5596, Alphanumeric: 3391, Byte: 2331 },
  H: { Numeric: 3057, Alphanumeric: 1852, Byte: 1273 },
};

export function getQrEncodingMode(data: string): QrEncodingMode {
  if (/^[0-9]*$/.test(data)) {
    return 'Numeric';
  }
  if (/^[0-9A-Z $%*+\-./:]*$/.test(data)) {
    return 'Alphanumeric';
  }
  return 'Byte';
}

export function getEncodedPayloadLength(data: string, mode: QrEncodingMode): number {
  if (mode === 'Byte') {
    return new TextEncoder().encode(data).length;
  }
  return data.length;
}

export function getMaxQrCapacity(mode: QrEncodingMode, errorCorrectionLevel: QrErrorCorrectionLevel): number {
  return MAX_CAPACITY_BY_EC[errorCorrectionLevel][mode];
}

export function validateQrCapacity(
  data: string,
  errorCorrectionLevel: QrErrorCorrectionLevel
): QrCapacityResult {
  const mode = getQrEncodingMode(data);
  const encodedLength = getEncodedPayloadLength(data, mode);
  const maxCapacity = getMaxQrCapacity(mode, errorCorrectionLevel);

  if (encodedLength <= maxCapacity) {
    return {
      fits: true,
      mode,
      encodedLength,
      maxCapacity,
      errorCorrectionLevel,
    };
  }

  const unit = mode === 'Byte' ? 'bytes' : 'characters';
  const fitsAtDefaultEc = encodedLength <= getMaxQrCapacity(mode, 'M');
  const error =
    errorCorrectionLevel === 'H' && fitsAtDefaultEc
      ? `Content exceeds QR capacity with a logo enabled (${encodedLength} / ${maxCapacity} ${unit} at High error correction). Shorten the content or remove the logo.`
      : `Content exceeds maximum QR code capacity (${encodedLength} / ${maxCapacity} ${unit}). Shorten the input to generate a QR code.`;

  return {
    fits: false,
    mode,
    encodedLength,
    maxCapacity,
    errorCorrectionLevel,
    error,
  };
}

export function estimateQrVersion(data: string, errorCorrectionLevel: QrErrorCorrectionLevel): number {
  const byteLength = new TextEncoder().encode(data).length;
  const table = errorCorrectionLevel === 'H' ? BYTE_CAPACITY_H : BYTE_CAPACITY_M;

  for (let i = 0; i < table.length; i++) {
    if (byteLength <= table[i]) {
      return i + 1;
    }
  }
  return 40;
}

export function getModuleCountForVersion(version: number): number {
  const clamped = Math.min(40, Math.max(1, Math.round(version)));
  return 4 * clamped + 17;
}

export function calculateQuietZoneMargin(sizePx: number, moduleCount: number): number {
  // Ensure margin >= 4 * moduleSize where moduleSize = (sizePx - 2 * margin) / moduleCount
  return Math.ceil((4 * sizePx) / (moduleCount + 8));
}

export function calculateQrMetrics(
  data: string,
  errorCorrectionLevel: QrErrorCorrectionLevel,
  sizePx: number
): QrMetrics {
  const version = estimateQrVersion(data, errorCorrectionLevel);
  const moduleCount = getModuleCountForVersion(version);
  const marginPx = calculateQuietZoneMargin(sizePx, moduleCount);
  const moduleSizePx = Number(((sizePx - 2 * marginPx) / moduleCount).toFixed(2));
  const quietZoneModules = Number((marginPx / moduleSizePx).toFixed(2));

  return {
    version,
    moduleCount,
    marginPx,
    moduleSizePx,
    quietZoneModules,
  };
}

export function assessQrReliability(
  data: string,
  customization: QrCustomization,
  exportResolution: PngResolution
): ReliabilityReport {
  const contrast = assessContrast(customization.foregroundColor, customization.backgroundColor);
  const ecLevel = getErrorCorrectionLevel(Boolean(customization.logo));
  const metrics = calculateQrMetrics(data, ecLevel, exportResolution);
  const warnings = [...contrast.warnings];

  if (metrics.version >= 10) {
    warnings.push(
      `Dense QR payload (est. Version ${metrics.version}, ${metrics.moduleCount}×${metrics.moduleCount} modules). Consider shortening the content or exporting at 2048 × 2048 px or SVG.`
    );
  }

  if (metrics.moduleSizePx < 8) {
    warnings.push(
      `Small module size (~${metrics.moduleSizePx} px) at ${exportResolution} × ${exportResolution} px. Increase PNG resolution or export as SVG for print.`
    );
  }

  if (customization.logo && customization.logo.sizePercent >= 18) {
    warnings.push(
      `Logo size is ${customization.logo.sizePercent}%. If scanning is unreliable, reduce logo size toward 15%.`
    );
  }

  if (customization.dotStyle !== 'square' && (customization.logo !== null || metrics.version >= 8)) {
    warnings.push(
      'Non-square dot styles combined with a logo or dense payload can reduce scanner tolerance. Test with a physical device before printing.'
    );
  }

  return {
    contrast,
    metrics,
    warnings,
  };
}
