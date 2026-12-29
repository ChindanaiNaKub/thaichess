import { afterEach, describe, expect, it } from 'vitest';
import { getSiteUrl } from '../routes/siteUrl';

const originalSiteUrl = process.env.SITE_URL;
const originalPublicSiteUrl = process.env.PUBLIC_SITE_URL;
const originalAppUrl = process.env.APP_URL;
const originalRenderUrl = process.env.RENDER_EXTERNAL_URL;

afterEach(() => {
  for (const [key, value] of Object.entries({
    SITE_URL: originalSiteUrl,
    PUBLIC_SITE_URL: originalPublicSiteUrl,
    APP_URL: originalAppUrl,
    RENDER_EXTERNAL_URL: originalRenderUrl,
  })) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe('getSiteUrl', () => {
  it('prefers configured URLs and strips trailing slashes', () => {
    delete process.env.PUBLIC_SITE_URL;
    delete process.env.APP_URL;
    delete process.env.RENDER_EXTERNAL_URL;
    process.env.SITE_URL = 'https://example.test///';
    expect(getSiteUrl()).toBe('https://example.test');
  });

  it('falls back to the request host', () => {
    delete process.env.SITE_URL;
    delete process.env.PUBLIC_SITE_URL;
    delete process.env.APP_URL;
    delete process.env.RENDER_EXTERNAL_URL;
    const req = { protocol: 'https', get: () => 'thaichess.dev' };
    expect(getSiteUrl(req as never)).toBe('https://thaichess.dev');
  });

  it('falls back to the production domain when the request has no host header', () => {
    delete process.env.SITE_URL;
    delete process.env.PUBLIC_SITE_URL;
    delete process.env.APP_URL;
    delete process.env.RENDER_EXTERNAL_URL;
    const req = { protocol: 'https', get: () => undefined };
    expect(getSiteUrl(req as never)).toBe('https://thaichess.dev');
  });

  it('falls back to the production domain without a request', () => {
    delete process.env.SITE_URL;
    delete process.env.PUBLIC_SITE_URL;
    delete process.env.APP_URL;
    delete process.env.RENDER_EXTERNAL_URL;
    expect(getSiteUrl()).toBe('https://thaichess.dev');
  });
});
