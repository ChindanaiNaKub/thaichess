import { describe, expect, it } from 'vitest';
import bootSource from '../../public/theme-boot.js?raw';
import { SITE_THEMES, applySiteTheme } from '../themes/siteTheme';

function readInlineVars(): Record<string, string> {
  const style = document.documentElement.style;
  const vars: Record<string, string> = {};
  for (const name of Array.from(style)) {
    if (name.startsWith('--')) vars[name] = style.getPropertyValue(name);
  }
  return vars;
}

function resetRoot(): void {
  document.documentElement.removeAttribute('style');
  document.documentElement.removeAttribute('data-site-theme');
  document.documentElement.removeAttribute('data-site-tone');
}

describe('pre-paint theme boot', () => {
  it('applies a saved light preset before the app boots', () => {
    window.localStorage.setItem('thaichess-site-theme', JSON.stringify({ id: 'mint' }));
    resetRoot();

    new Function(bootSource)();

    expect(document.documentElement.dataset.siteTheme).toBe('mint');
    expect(document.documentElement.dataset.siteTone).toBe('light');
    expect(document.documentElement.style.getPropertyValue('--color-surface')).not.toBe('');
    window.localStorage.clear();
  });

  it('leaves the default dark theme untouched', () => {
    window.localStorage.setItem('thaichess-site-theme', JSON.stringify({ id: 'cloth' }));
    resetRoot();

    new Function(bootSource)();

    expect(document.documentElement.style.getPropertyValue('--color-surface')).toBe('');
    window.localStorage.clear();
  });

  it('paints the exact palette the app applies, so switching never flashes', () => {
    const selections = [
      ...SITE_THEMES.filter((theme) => theme.tone === 'light').map((theme) => ({
        id: theme.id,
        customColor: '#f6eedd',
      })),
      { id: 'custom' as const, customColor: '#5b8def' },
    ];

    for (const selection of selections) {
      window.localStorage.setItem('thaichess-site-theme', '');
      window.localStorage.setItem('thaichess-site-theme', JSON.stringify(selection));

      resetRoot();
      new Function(bootSource)();
      const booted = readInlineVars();

      resetRoot();
      applySiteTheme(selection);
      const applied = readInlineVars();

      expect(booted).toEqual(applied);
      expect(Object.keys(booted).length).toBeGreaterThan(15);
    }

    window.localStorage.clear();
  });
});
