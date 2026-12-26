import type express from 'express';

export function getSiteUrl(req?: express.Request): string {
  const configuredUrl = process.env.SITE_URL || process.env.PUBLIC_SITE_URL || process.env.APP_URL || process.env.RENDER_EXTERNAL_URL;
  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, '');
  }

  if (req) {
    return `${req.protocol}://${req.get('host')}`;
  }

  return 'https://thaichess.dev';
}
