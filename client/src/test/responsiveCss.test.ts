import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const CLIENT_ROOT = fs.existsSync(path.resolve(process.cwd(), 'src'))
  ? process.cwd()
  : path.resolve(process.cwd(), 'client');
const indexCss = fs.readFileSync(path.join(CLIENT_ROOT, 'src/index.css'), 'utf8');
const indexHtml = fs.readFileSync(path.join(CLIENT_ROOT, 'index.html'), 'utf8');
const flatCss = indexCss.replace(/\s+/g, ' ');

function activeRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return flatCss.match(new RegExp(`${escaped}:active:not\\(:disabled\\) \\{ ([^}]*) \\}`))?.[1] ?? '';
}

describe('responsive CSS contract', () => {
  it('shrinks shared buttons, icon buttons, and choice chips on press', () => {
    const shared = flatCss.match(/:is\(([^)]*)\):active:not\(:disabled\) \{ transform: scale\(0\.97\); \}/);
    expect(shared, 'shared :active press rule').not.toBeNull();
    const selectors = shared![1].split(',').map((selector) => selector.trim());
    for (const selector of ['.ui-btn-primary', '.ui-btn-secondary', '.ui-btn-danger', '.button-accent-contrast']) {
      expect(selectors).toContain(selector);
    }
    expect(activeRule('.ui-icon-btn')).toContain('transform: scale(0.97)');
    expect(activeRule('.ui-choice')).toContain('transform: scale(0.97)');
  });

  it('gives text-style controls a 44px tap area', () => {
    const rule = flatCss.match(/\.ui-tap \{ ([^}]*) \}/)?.[1] ?? '';
    expect(rule).toContain('min-height: 2.75rem');
  });

  it('keeps the root font size at 100% so browser text zoom reflows', () => {
    const htmlRule = flatCss.match(/(?:^| )html \{ ([^}]*) \}/)?.[1] ?? '';
    expect(htmlRule).toContain('font-size: 100%');
  });

  it('sizes full-height page shells with dvh and opts into safe-area insets', () => {
    const rule = flatCss.match(/\.min-h-screen \{ ([^}]*) \}/)?.[1] ?? '';
    expect(rule).toContain('min-height: 100dvh');
    expect(indexHtml).toContain('viewport-fit=cover');
  });

  it('ships the short-landscape compact board layout with height-clamped boards', () => {
    expect(indexCss).toMatch(/@media \(orientation: landscape\) and \(max-height: 520px\)/);
    expect(flatCss).toMatch(/\.game-table-compact \.game-board-column \{[^}]*max-width: min\(100%, calc\(100dvh - [^)]+\)\);/);
    expect(flatCss).toMatch(/\.puzzle-player-board-frame \{[^}]*max-width: min\(100%, calc\(100dvh - [^)]+\)\);/);
  });
});
