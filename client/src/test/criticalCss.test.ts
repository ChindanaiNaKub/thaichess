import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const CLIENT_ROOT = fs.existsSync(path.resolve(process.cwd(), 'src'))
  ? process.cwd()
  : path.resolve(process.cwd(), 'client');
const INDEX_HTML = fs.readFileSync(path.join(CLIENT_ROOT, 'index.html'), 'utf8');
const INLINE_STYLE = INDEX_HTML.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? '';
const BASE_LAYER = INLINE_STYLE.match(/@layer\s+base\s*\{([\s\S]*?)\n\s*\}/)?.[1] ?? '';
const UNLAYERED = INLINE_STYLE.replace(/@layer\s+base\s*\{[\s\S]*?\n\s*\}/, '');

describe('index.html critical CSS', () => {
  it('keeps the dark first-paint fallback inside the base layer', () => {
    expect(BASE_LAYER).toMatch(/body\s*\{[^}]*background:\s*#201913/);
  });

  it('never sets the page background outside a layer so site themes can override it', () => {
    expect(UNLAYERED).not.toMatch(/background:\s*#201913/);
    expect(UNLAYERED).not.toMatch(/(^|[\s,])html\b[^{]*\{/);
  });
});
