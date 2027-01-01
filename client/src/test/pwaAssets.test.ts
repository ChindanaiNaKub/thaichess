import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const publicDir = path.resolve(__dirname, '../../public');

describe('PWA assets', () => {
  it('ships a consistent manifest with screenshots and separate maskable icons', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(publicDir, 'manifest.json'), 'utf8')) as {
      lang: string;
      icons: Array<{ src: string; purpose: string }>;
      screenshots: Array<{ src: string; sizes: string }>;
      shortcuts: Array<{ name: string }>;
    };

    expect(manifest.lang).toBe('en');
    expect(manifest.icons.some((icon) => icon.purpose === 'maskable' && icon.src.includes('maskable'))).toBe(true);
    expect(manifest.icons.some((icon) => icon.purpose === 'any' && !icon.src.includes('maskable'))).toBe(true);
    expect(manifest.screenshots.length).toBeGreaterThan(0);
    for (const screenshot of manifest.screenshots) {
      expect(fs.existsSync(path.join(publicDir, screenshot.src))).toBe(true);
    }
    for (const icon of manifest.icons) {
      expect(fs.existsSync(path.join(publicDir, icon.src))).toBe(true);
    }
    expect(manifest.shortcuts.every((shortcut) => !/[\u0E00-\u0E7F]/.test(shortcut.name))).toBe(true);
  });

  it('precaches entry assets and falls back to the offline page', () => {
    const sw = fs.readFileSync(path.join(publicDir, 'sw.js'), 'utf8');

    expect(sw).toContain("'/offline.html'");
    expect(sw).toContain('entryAssets');
    expect(sw).toContain("cache.match('/offline.html')");
    expect(fs.existsSync(path.join(publicDir, 'offline.html'))).toBe(true);
  });
});
