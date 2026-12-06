import type { PresetTheme, PresetThemeId } from '../types/customization';

export const PRESET_THEMES: PresetTheme[] = [
  {
    id: 'classic',
    name: 'Classic Black',
    foregroundColor: '#000000',
    backgroundColor: '#ffffff',
  },
  {
    id: 'midnight',
    name: 'Midnight Blue',
    foregroundColor: '#1e3a8a',
    backgroundColor: '#ffffff',
  },
  {
    id: 'forest',
    name: 'Forest Green',
    foregroundColor: '#14532d',
    backgroundColor: '#ffffff',
  },
  {
    id: 'burgundy',
    name: 'Burgundy',
    foregroundColor: '#7f1d1d',
    backgroundColor: '#ffffff',
  },
  {
    id: 'charcoal',
    name: 'Charcoal',
    foregroundColor: '#334155',
    backgroundColor: '#f8fafc',
  },
];

export function findMatchingThemeId(foregroundColor: string, backgroundColor: string): PresetThemeId {
  const fg = foregroundColor.toLowerCase();
  const bg = backgroundColor.toLowerCase();

  const match = PRESET_THEMES.find(
    (theme) => theme.foregroundColor.toLowerCase() === fg && theme.backgroundColor.toLowerCase() === bg
  );

  return match ? match.id : 'custom';
}

export function getPresetTheme(id: Exclude<PresetThemeId, 'custom'>): PresetTheme | undefined {
  return PRESET_THEMES.find((theme) => theme.id === id);
}
