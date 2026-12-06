import type { CornerDotType, CornerSquareType, DotType, ErrorCorrectionLevel } from 'qr-code-styling';

export type SupportedDotStyle = Extract<DotType, 'square' | 'rounded' | 'dots' | 'classy-rounded'>;

export type SupportedCornerSquareStyle = Extract<CornerSquareType, 'square' | 'extra-rounded' | 'dot'>;

export type SupportedCornerDotStyle = Extract<CornerDotType, 'square' | 'dot'>;

export type PresetThemeId = 'classic' | 'midnight' | 'forest' | 'burgundy' | 'charcoal' | 'custom';

export interface PresetTheme {
  id: Exclude<PresetThemeId, 'custom'>;
  name: string;
  foregroundColor: string;
  backgroundColor: string;
}

export interface LogoConfig {
  dataUrl: string;
  fileName: string;
  sizePercent: number;
  galleryId?: string;
}

export interface QrCustomization {
  foregroundColor: string;
  backgroundColor: string;
  themeId: PresetThemeId;
  dotStyle: SupportedDotStyle;
  cornerSquareStyle: SupportedCornerSquareStyle;
  cornerDotStyle: SupportedCornerDotStyle;
  logo: LogoConfig | null;
}

export type QrErrorCorrectionLevel = Extract<ErrorCorrectionLevel, 'M' | 'H'>;
