import { defineMiddleware } from 'astro:middleware';
const CANONICAL_HOSTS = new Set(['estatehomerealtor.com', 'localhost', '127.0.0.1']);

export const onRequest = defineMiddleware(async (context, next) => {
  const path = context.url.pathname;
  const host = context.url.hostname;
  const response = await next();

  // Never index admin console or API endpoints, nor copies of the site served
  // on other hostnames (e.g. *.workers.dev preview URLs) — duplicate content.
  if (path.startsWith('/admin') || path.startsWith('/api/') || !CANONICAL_HOSTS.has(host)) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  }

  // Admin and API responses must never be cached by browsers or proxies.
  if (path.startsWith('/admin') || path.startsWith('/api/')) {
    response.headers.set('Cache-Control', 'private, no-store');
  }

  // Baseline security headers for SSR responses
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  // Directives that cannot break scripts, styles, fonts or embeds, but block
  // clickjacking, <base> hijacking, plugins and forms posting off-site.
  response.headers.set(
    'Content-Security-Policy',
    "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  );
  if (context.url.protocol === 'https:') {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000');
  }

  return response;
});
