import { PRESET_THEMES } from '../../lib/themes';
import type { PresetTheme, PresetThemeId } from '../../types/customization';

interface PresetThemesProps {
  selectedThemeId: PresetThemeId;
  onSelectTheme: (theme: PresetTheme) => void;
}

export function PresetThemes({ selectedThemeId, onSelectTheme }: PresetThemesProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
          Color Themes
        </span>
        {selectedThemeId === 'custom' && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            Custom
          </span>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" role="radiogroup" aria-label="Color Themes">
        {PRESET_THEMES.map((theme) => {
          const isSelected = selectedThemeId === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={theme.name}
              title={theme.name}
              onClick={() => onSelectTheme(theme)}
              className={`flex flex-col items-center gap-1 rounded-lg border p-2 text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                isSelected
                  ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <span
                className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-200"
                style={{ backgroundColor: theme.backgroundColor }}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full"
                  style={{ backgroundColor: theme.foregroundColor }}
                />
              </span>
              <span className="text-[11px] font-medium text-slate-700 leading-tight truncate w-full">
                {theme.name.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
