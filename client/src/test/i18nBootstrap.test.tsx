import { describe, expect, it } from 'vitest';
import { shouldEagerlyLoadEnglish, translate } from '../lib/i18nRuntime';

describe('English bootstrap translations', () => {
  it('includes quick play labels needed before the full catalog loads', () => {
    expect(translate('quick.title', undefined, 'en')).toBe('Quick Play');
    expect(translate('quick.find', undefined, 'en')).toBe('Find Opponent');
    expect(translate('common.back_home', undefined, 'en')).toBe('Back to Home');
  });

  it('includes header, homepage, and loading labels used before the full catalog loads', () => {
    expect(translate('nav.studies', undefined, 'en')).toBe('Studies');
    expect(translate('app.skip_to_content', undefined, 'en')).toBe('Skip to main content');
    expect(translate('common.loading', undefined, 'en')).toBe('Loading...');
  });
});

describe('Thai bootstrap translations', () => {
  it('serves Thai header and loading labels before the Thai catalog loads', () => {
    expect(translate('nav.studies', undefined, 'th')).toBe('ศึกษา');
    expect(translate('app.skip_to_content', undefined, 'th')).toBe('ข้ามไปยังเนื้อหาหลัก');
    expect(translate('common.loading', undefined, 'th')).toBe('กำลังโหลด...');
    expect(translate('nav.play', undefined, 'th')).toBe('เล่น');
  });
});

describe('English catalog loading', () => {
  it('eagerly loads the full English catalog outside tests as well', () => {
    expect(shouldEagerlyLoadEnglish).toBe(true);
  });
});
