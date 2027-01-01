import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SITE_THEMES,
  applySiteTheme,
  getSiteThemePalette,
  normalizeCustomSurfaceColor,
  recommendBoardThemeId,
} from '../themes/siteTheme';

function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);
  const linear = channels.map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(first: string, second: string): number {
  const light = Math.max(relativeLuminance(first), relativeLuminance(second));
  const dark = Math.min(relativeLuminance(first), relativeLuminance(second));
  return (light + 0.05) / (dark + 0.05);
}

describe('site background themes', () => {
  it('keeps every light preset light with dark readable text', () => {
    const lightThemes = SITE_THEMES.filter((theme) => theme.tone === 'light');
    expect(lightThemes.length).toBeGreaterThan(0);

    for (const theme of lightThemes) {
      const palette = getSiteThemePalette({ id: theme.id, customColor: '#ffffff' });
      expect(palette).not.toBeNull();
      expect(relativeLuminance(palette!.surface)).toBeGreaterThan(0.7);
      expect(relativeLuminance(palette!.text)).toBeLessThan(0.2);
      expect(relativeLuminance(palette!.textBright)).toBeLessThan(relativeLuminance(palette!.text));
      expect(relativeLuminance(palette!.textDim)).toBeGreaterThan(relativeLuminance(palette!.text));
    }
  });

  it('turns any custom color into a light surface with readable text', () => {
    for (const picked of ['#000000', '#1e90ff', '#5b1b1b', '#ffffff']) {
      const palette = getSiteThemePalette({ id: 'custom', customColor: picked })!;
      expect(relativeLuminance(palette.surface)).toBeGreaterThan(0.55);
      expect(contrastRatio(palette.surface, palette.text)).toBeGreaterThan(4.5);
      expect(contrastRatio(palette.surface, palette.textDim)).toBeGreaterThan(4.5);
    }

    expect(normalizeCustomSurfaceColor('not-a-color')).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('keeps every light palette on one readable surface ladder', () => {
    const selections = [
      ...SITE_THEMES.filter((theme) => theme.tone === 'light').map((theme) => ({
        id: theme.id,
        customColor: '#ffffff',
      })),
      { id: 'custom' as const, customColor: '#5b8def' },
      { id: 'custom' as const, customColor: '#f4c542' },
    ];

    for (const selection of selections) {
      const palette = getSiteThemePalette(selection)!;

      // Ladder: wells sink below the canvas, cards lift above it.
      expect(relativeLuminance(palette.surfaceAlt)).toBeGreaterThan(relativeLuminance(palette.surface));
      expect(relativeLuminance(palette.surfaceSunken)).toBeLessThan(relativeLuminance(palette.surface));
      expect(relativeLuminance(palette.surfaceHover)).toBeLessThan(relativeLuminance(palette.surface));

      // Hairlines stay visible on both the canvas and the cards.
      expect(contrastRatio(palette.border, palette.surface)).toBeGreaterThan(1.3);
      expect(contrastRatio(palette.border, palette.surfaceAlt)).toBeGreaterThan(1.6);
      expect(contrastRatio(palette.borderStrong, palette.border)).toBeGreaterThan(1.15);

      // Copy stays readable on the cards it actually sits on.
      expect(contrastRatio(palette.text, palette.surfaceAlt)).toBeGreaterThan(8);
      expect(contrastRatio(palette.textDim, palette.surfaceAlt)).toBeGreaterThan(4.5);
      expect(contrastRatio(palette.textDim, palette.surface)).toBeGreaterThan(4.5);

      // Cream action text clears 4.5:1 on the fill and on its hover.
      expect(contrastRatio(palette.onAction, palette.accent)).toBeGreaterThan(4.5);
      expect(contrastRatio(palette.onAction, palette.accentHover)).toBeGreaterThan(4.5);
      expect(contrastRatio(palette.onAction, palette.primary)).toBeGreaterThan(4.5);
    }
  });

  it('pairs a board tone that matches the page surface', () => {
    expect(recommendBoardThemeId({ id: 'sky', customColor: '#ffffff' })).toBe('slate');
    expect(recommendBoardThemeId({ id: 'mint', customColor: '#ffffff' })).toBe('jade');
    expect(recommendBoardThemeId({ id: 'sakura', customColor: '#ffffff' })).toBe('ivory');
    expect(recommendBoardThemeId({ id: 'custom', customColor: '#3366ff' })).toBe('slate');
    expect(recommendBoardThemeId({ id: 'custom', customColor: '#f4c542' })).toBe('classic-wood');
    expect(recommendBoardThemeId({ id: 'custom', customColor: '#e0e0e0' })).toBe('ivory');
  });

  it('writes palette variables to the root and clears them for the dark default', () => {
    const root = document.createElement('html');

    applySiteTheme({ id: 'mint', customColor: '#ffffff' }, root);
    expect(root.dataset.siteTone).toBe('light');
    expect(root.style.getPropertyValue('--color-surface')).toBe('#dff1e6');
    expect(root.style.getPropertyValue('--color-text-bright')).not.toBe('');
    expect(root.style.getPropertyValue('--accent-gold')).not.toBe('');

    applySiteTheme({ id: 'cloth', customColor: '#ffffff' }, root);
    expect(root.dataset.siteTone).toBe('dark');
    expect(root.style.getPropertyValue('--color-surface')).toBe('');
    expect(root.style.getPropertyValue('--color-text')).toBe('');
  });

  it('draws the felt table from the site theme tokens instead of a fixed dark cloth', () => {
    const clientRoot = fs.existsSync(path.resolve(process.cwd(), 'src'))
      ? process.cwd()
      : path.resolve(process.cwd(), 'client');
    const css = fs.readFileSync(path.join(clientRoot, 'src/index.css'), 'utf8').replace(/\s+/g, ' ');
    const rule = css.match(/\.game-table \{ ([^}]*) \}/)?.[1] ?? '';

    expect(rule).toContain('linear-gradient(180deg, var(--color-surface), var(--color-surface-alt))');
    expect(rule).toContain('border: 1px solid var(--color-border)');
    expect(rule).not.toContain('oklch(');
  });

  it('keeps card, tile and board-tray elevation on the shared tokens', () => {
    const clientRoot = fs.existsSync(path.resolve(process.cwd(), 'src'))
      ? process.cwd()
      : path.resolve(process.cwd(), 'client');
    const css = fs.readFileSync(path.join(clientRoot, 'src/index.css'), 'utf8').replace(/\s+/g, ' ');

    const frame = css.match(/\.home-demo-frame \{ ([^}]*) \}/)?.[1] ?? '';
    expect(frame).toContain('border: 1px solid var(--color-border)');
    expect(frame).toContain('box-shadow: var(--shadow-board), var(--highlight-top)');
    expect(frame).not.toContain('rgba(0, 0, 0');

    const lightTone = css.match(/html\[data-site-tone='light'\] \{ ([^}]*) \}/)?.[1] ?? '';
    // Light elevation is warm ink-tinted, never neutral black.
    expect(lightTone).toContain('--shadow-board');
    expect(lightTone).toContain('rgb(74 54 28');
    expect(lightTone).not.toContain('rgba(0, 0, 0');

    const cta = css.match(/\.ui-btn-accent, \.button-accent-contrast \{ ([^}]*) \}/)?.[1] ?? '';
    expect(cta).toContain('color: var(--color-on-action)');

    expect(css).toContain('.ui-tile {');
    expect(css).toContain('.ui-well {');
  });
});
