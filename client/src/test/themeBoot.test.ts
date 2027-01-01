import { describe, expect, it } from 'vitest';
import bootSource from '../../public/theme-boot.js?raw';

describe('pre-paint theme boot', () => {
  it('applies a saved light preset before the app boots', () => {
    window.localStorage.setItem('thaichess-site-theme', JSON.stringify({ id: 'mint' }));
    document.documentElement.removeAttribute('style');
    document.documentElement.removeAttribute('data-site-theme');
    document.documentElement.removeAttribute('data-site-tone');

    new Function(bootSource)();

    expect(document.documentElement.dataset.siteTheme).toBe('mint');
    expect(document.documentElement.dataset.siteTone).toBe('light');
    expect(document.documentElement.style.getPropertyValue('--color-surface')).not.toBe('');
    window.localStorage.clear();
  });

  it('leaves the default dark theme untouched', () => {
    window.localStorage.setItem('thaichess-site-theme', JSON.stringify({ id: 'cloth' }));
    document.documentElement.removeAttribute('style');

    new Function(bootSource)();

    expect(document.documentElement.style.getPropertyValue('--color-surface')).toBe('');
    window.localStorage.clear();
  });
});
