/**
 * Security utilities: rate limiting, honeypot & Turnstile verification,
 * CSV formula injection escaping, and XSS-safe Markdown rendering.
 */
import { Marked } from 'marked';

interface RateEntry {
  count: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, RateEntry>();

export function checkRateLimit(
  key: string,
  limit = 10,
  windowMs = 10 * 60 * 1000,
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const existing = memoryBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const entry: RateEntry = { count: 1, resetAt: now + windowMs };
    memoryBuckets.set(key, entry);
    // Occasional pruning to avoid unbounded memory growth
    if (memoryBuckets.size > 5000) {
      for (const [k, v] of memoryBuckets) {
        if (v.resetAt <= now) memoryBuckets.delete(k);
      }
    }
    return { allowed: true, remaining: limit - 1, resetAt: entry.resetAt };
  }
  existing.count += 1;
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
  };
}

export function getClientIp(request: Request): string {
  return (
    request.headers.get('cf-connecting-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  );
}

/**
 * Verifies optional Cloudflare Turnstile token when secret key is configured.
 * Returns true when Turnstile is unconfigured (honeypot + rate limit remain active).
 */
export async function verifyTurnstile(token: string | undefined, remoteIp?: string): Promise<boolean> {
  const secret =
    typeof process !== 'undefined' ? process.env.TURNSTILE_SECRET_KEY?.trim() : undefined;
  if (!secret) return true;
  if (!token) return false;

  try {
    const body = new URLSearchParams({ secret, response: token });
    if (remoteIp && remoteIp !== 'unknown') body.set('remoteip', remoteIp);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

/**
 * Prevents CSV formula injection when exporting leads to Excel / Sheets.
 */
export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * SHA-256 hash using Web Crypto API (compatible with Cloudflare Workers & Node 22).
 */
export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHref(url: string | null | undefined): string {
  if (!url) return '#';
  const trimmed = url.trim();
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return escapeHtml(trimmed);
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:') {
      return escapeHtml(parsed.toString());
    }
  } catch {
    return '#';
  }
  return '#';
}

const safeMarked = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    // Strip/escape raw HTML tags completely to prevent XSS
    html({ text }) {
      return escapeHtml(text);
    },
    link({ href, title, tokens }) {
      const text = this.parser.parseInline(tokens);
      const url = safeHref(href);
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
      const isExternal = url.startsWith('http://') || url.startsWith('https://');
      const relAttr = isExternal ? ' rel="noopener noreferrer"' : '';
      return `<a href="${url}"${titleAttr}${relAttr}>${text}</a>`;
    },
    image({ href, title, text }) {
      const url = safeHref(href);
      if (url === '#') return escapeHtml(text);
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
      return `<img src="${url}" alt="${escapeHtml(text)}" loading="lazy"${titleAttr} />`;
    },
  },
});

export function renderSafeMarkdown(markdown: string): string {
  const rendered = safeMarked.parse(markdown ?? '');
  return typeof rendered === 'string' ? rendered : '';
}

export function sanitizeFilename(name: string): string {
  const dotIdx = name.lastIndexOf('.');
  const base = (dotIdx > 0 ? name.slice(0, dotIdx) : name)
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const ext = (dotIdx > 0 ? name.slice(dotIdx + 1) : '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 6);
  const allowedExt = ['jpg', 'jpeg', 'png', 'webp', 'avif', 'pdf'].includes(ext) ? ext : 'bin';
  return `${base || 'upload'}-${Date.now()}.${allowedExt}`;
}
