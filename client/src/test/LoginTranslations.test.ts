import { describe, expect, it } from 'vitest';
import { ensureTranslations, translate } from '../lib/i18nRuntime';

describe('login translations', () => {
  it('returns the refreshed Google CTA copy in English and Thai', async () => {
    await ensureTranslations('en');
    await ensureTranslations('th');

    expect(translate('auth.continue_with_google', undefined, 'en')).toBe('Sign in with Google');
    expect(translate('auth.continue_with_google', undefined, 'th')).toBe(
      'เข้าสู่ระบบด้วย Google',
    );
  });

  it('returns the refreshed email fallback copy in English and Thai', async () => {
    await ensureTranslations('en');
    await ensureTranslations('th');

    expect(translate('auth.or_email_fallback', undefined, 'en')).toBe('Use email instead');
    expect(translate('auth.or_email_fallback', undefined, 'th')).toBe('ใช้อีเมลแทน');
  });
});
