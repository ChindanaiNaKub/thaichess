import { describe, expect, it } from 'vitest';
import {
  BOARD_THEMES,
  BOARD_THEME_CATEGORIES,
  DEFAULT_BOARD_THEME_ID,
  DEFAULT_CUSTOM_BOARD_COLORS,
  buildCustomBoardTheme,
  getBoardThemeById,
} from '../themes/boards';

describe('Makruk board themes', () => {
  it('keeps every board theme inside a supported category', () => {
    const supported = new Set<string>(BOARD_THEME_CATEGORIES);
    for (const theme of BOARD_THEMES) {
      expect(supported.has(theme.category)).toBe(true);
    }
  });

  it('validates grid and piece contrast on a single-surface board', () => {
    BOARD_THEMES.forEach((theme) => {
      expect(theme.validation.gridContrast).toBeGreaterThanOrEqual(1.18);
      expect(theme.validation.gridContrast).toBeLessThanOrEqual(2.45);
      expect(theme.validation.coordinateContrast).toBeGreaterThanOrEqual(4.5);
      expect(theme.validation.weakestPieceContrast).toBeGreaterThanOrEqual(2.35);
    });
  });

  it('falls back to the default theme when an unknown id is requested', () => {
    expect(getBoardThemeById('unknown-theme').id).toBe(DEFAULT_BOARD_THEME_ID);
  });

  it('builds a validated custom board theme from arbitrary colors', () => {
    const custom = buildCustomBoardTheme({ ...DEFAULT_CUSTOM_BOARD_COLORS, baseColor: '#c9a0dc' });
    expect(custom.id).toBe('custom');
    expect(custom.validation.gridContrast).toBeGreaterThanOrEqual(1.18);
    expect(custom.validation.coordinateContrast).toBeGreaterThanOrEqual(4.5);
    expect(custom.validation.weakestPieceContrast).toBeGreaterThanOrEqual(2.35);
  });
});
