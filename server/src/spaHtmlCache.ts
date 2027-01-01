/**
 * Public SPA HTML is a user-agnostic shell plus SEO snapshot: no CSRF tokens,
 * no Set-Cookie, and no per-user markup. Never cache it at the CDN: a cached
 * HTML document can reference hashed `/assets/*` files removed by a deploy,
 * which makes chunks 404 and can trap clients in a reload loop.
 */
export const SPA_HTML_CACHE_CONTROL = 'no-cache, no-store, must-revalidate';
