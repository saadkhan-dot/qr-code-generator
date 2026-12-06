import { describe, expect, it } from 'vitest';
import { findMatchingThemeId, getPresetTheme, PRESET_THEMES } from './themes';

describe('PRESET_THEMES', () => {
  it('provides 5 thoughtfully selected high-contrast themes including Classic Black', () => {
    expect(PRESET_THEMES).toHaveLength(5);
    expect(PRESET_THEMES[0]).toEqual({
      id: 'classic',
      name: 'Classic Black',
      foregroundColor: '#000000',
      backgroundColor: '#ffffff',
    });
  });

  it('matches preset themes case-insensitively and returns custom for manual colors', () => {
    expect(findMatchingThemeId('#1E3A8A', '#FFFFFF')).toBe('midnight');
    expect(findMatchingThemeId('#123456', '#ffffff')).toBe('custom');
    expect(getPresetTheme('forest')?.foregroundColor).toBe('#14532d');
  });
});
