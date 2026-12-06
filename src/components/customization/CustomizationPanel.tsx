import { clampLogoSize, DEFAULT_CUSTOMIZATION } from '../../lib/customization';
import { findMatchingThemeId } from '../../lib/themes';
import type {
  LogoConfig,
  PresetTheme,
  QrCustomization,
  SupportedCornerDotStyle,
  SupportedCornerSquareStyle,
  SupportedDotStyle,
} from '../../types/customization';
import { ColorControls } from './ColorControls';
import { CornerStyleControls } from './CornerStyleControls';
import { DotStyleControls } from './DotStyleControls';
import { LogoUpload } from './LogoUpload';
import { PresetThemes } from './PresetThemes';

interface CustomizationPanelProps {
  value: QrCustomization;
  onChange: (next: QrCustomization) => void;
  onReset: () => void;
}

export function CustomizationPanel({ value, onChange, onReset }: CustomizationPanelProps) {
  const isDefault =
    value.foregroundColor === DEFAULT_CUSTOMIZATION.foregroundColor &&
    value.backgroundColor === DEFAULT_CUSTOMIZATION.backgroundColor &&
    value.dotStyle === DEFAULT_CUSTOMIZATION.dotStyle &&
    value.cornerSquareStyle === DEFAULT_CUSTOMIZATION.cornerSquareStyle &&
    value.cornerDotStyle === DEFAULT_CUSTOMIZATION.cornerDotStyle &&
    value.logo === null;

  function handleSelectTheme(theme: PresetTheme) {
    onChange({
      ...value,
      foregroundColor: theme.foregroundColor,
      backgroundColor: theme.backgroundColor,
      themeId: theme.id,
    });
  }

  function handleForegroundChange(foregroundColor: string) {
    onChange({
      ...value,
      foregroundColor,
      themeId: findMatchingThemeId(foregroundColor, value.backgroundColor),
    });
  }

  function handleBackgroundChange(backgroundColor: string) {
    onChange({
      ...value,
      backgroundColor,
      themeId: findMatchingThemeId(value.foregroundColor, backgroundColor),
    });
  }

  function handleDotStyleChange(dotStyle: SupportedDotStyle) {
    onChange({ ...value, dotStyle });
  }

  function handleCornerSquareChange(cornerSquareStyle: SupportedCornerSquareStyle) {
    onChange({ ...value, cornerSquareStyle });
  }

  function handleCornerDotChange(cornerDotStyle: SupportedCornerDotStyle) {
    onChange({ ...value, cornerDotStyle });
  }

  function handleLogoChange(logo: LogoConfig | null) {
    onChange({ ...value, logo });
  }

  function handleLogoSizeChange(sizePercent: number) {
    if (!value.logo) {
      return;
    }
    onChange({
      ...value,
      logo: {
        ...value.logo,
        sizePercent: clampLogoSize(sizePercent),
      },
    });
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="text-sm font-semibold text-slate-900">Customize Style</h2>
        <button
          type="button"
          disabled={isDefault}
          onClick={onReset}
          className="text-xs font-medium text-slate-600 hover:text-slate-900 disabled:text-slate-300 disabled:cursor-not-allowed cursor-pointer"
        >
          Reset to Default
        </button>
      </div>

      <PresetThemes selectedThemeId={value.themeId} onSelectTheme={handleSelectTheme} />

      <ColorControls
        foregroundColor={value.foregroundColor}
        backgroundColor={value.backgroundColor}
        onForegroundChange={handleForegroundChange}
        onBackgroundChange={handleBackgroundChange}
      />

      <DotStyleControls value={value.dotStyle} onChange={handleDotStyleChange} />

      <CornerStyleControls
        cornerSquareStyle={value.cornerSquareStyle}
        cornerDotStyle={value.cornerDotStyle}
        onCornerSquareChange={handleCornerSquareChange}
        onCornerDotChange={handleCornerDotChange}
      />

      <LogoUpload
        logo={value.logo}
        onLogoChange={handleLogoChange}
        onLogoSizeChange={handleLogoSizeChange}
      />
    </section>
  );
}
