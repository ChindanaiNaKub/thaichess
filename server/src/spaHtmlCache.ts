/**
 * Public SPA HTML is a user-agnostic shell plus SEO snapshot: no CSRF tokens,
 * no Set-Cookie, and no per-user markup. Browsers revalidate immediately
 * (`max-age=0`) while the CDN may serve a short shared cache.
 *
 * Deploy risk: a cached HTML document can still reference hashed `/assets/*`
 * files from the previous build. Keep prior hashed assets available across
 * deploys, or accept a brief window (s-maxage) where a stale HTML URL 404s
 * until the edge revalidates.
 */
export const SPA_HTML_CACHE_CONTROL = 'public, max-age=0, s-maxage=60, stale-while-revalidate=300';
