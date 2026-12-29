import { afterEach, describe, expect, it } from 'vitest';
import { detectLanguage } from '../lib/i18nRuntime';

describe('detectLanguage', () => {
  afterEach(() => {
    globalThis.localStorage?.removeItem('thaichess-lang');
  });

  it('defaults first visits to Thai so crawlers match the Thai titles', () => {
    globalThis.localStorage?.removeItem('thaichess-lang');
    expect(detectLanguage()).toBe('th');
  });

  it('keeps a saved English choice', () => {
    globalThis.localStorage?.setItem('thaichess-lang', 'en');
    expect(detectLanguage()).toBe('en');
  });
});
