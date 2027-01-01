import { describe, expect, it } from 'vitest';
import {
  BOARD_THEMES,
  BOARD_THEME_CATEGORIES,
  DEFAULT_BOARD_THEME_ID,
  DEFAULT_CUSTOM_BOARD_COLORS,
  buildCustomBoardTheme,
  getBoardThemeById,
} from '../themes/boards';
import { PIECE_THEMES } from '../themes/pieces';

function hexToHsl(hex: string) {
  const value = hex.replace('#', '');
  const r = Number.parseInt(value.slice(0, 2), 16) / 255;
  const g = Number.parseInt(value.slice(2, 4), 16) / 255;
  const b = Number.parseInt(value.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lightness = (max + min) / 2;

  if (delta === 0) return { hue: 0, saturation: 0, lightness };

  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  const rawHue = max === r
    ? ((g - b) / delta) % 6
    : max === g
      ? (b - r) / delta + 2
      : (r - g) / delta + 4;

  return { hue: (rawHue * 60 + 360) % 360, saturation, lightness };
}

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

  it('gives every piece theme colours that board tuning can measure', () => {
    PIECE_THEMES.forEach((theme) => {
      expect(theme.swatch ?? theme.colors).toBeDefined();
    });
  });

  it('keeps raster piece sets inside the warm brand hue band', () => {
    PIECE_THEMES.filter((theme) => theme.swatch).forEach((theme) => {
      const swatch = theme.swatch!;
      const colors = [
        swatch.white.ink, swatch.white.body, swatch.white.glow,
        swatch.black.ink, swatch.black.body, swatch.black.glow,
      ];

      colors.forEach((color) => {
        const { hue, saturation, lightness } = hexToHsl(color);
        // Near-black inks read as dark, not as a hue, so they are not graded.
        if (saturation < 0.12 || lightness < 0.25) return;
        const warm = hue <= 70 || hue >= 330;
        expect(warm, `${theme.id} ${color} sits at ${Math.round(hue)}°`).toBe(true);
      });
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
