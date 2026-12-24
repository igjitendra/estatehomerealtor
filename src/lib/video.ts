export type VideoProvider = 'youtube' | 'vimeo' | 'cloudflare_stream';

export interface SafeVideoEmbed {
  provider: VideoProvider;
  embedUrl: string;
  originalUrl: string;
}

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'youtu.be',
]);

const VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com']);

const CLOUDFLARE_STREAM_SUBDOMAIN_RE =
  /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.cloudflarestream\.com$/;
const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID_RE = /^\d+$/;
const CLOUDFLARE_ID_RE = /^[A-Za-z0-9_-]+$/;

function parseYouTubeId(hostname: string, parsed: URL, segments: string[]): string | null {
  const [first, second] = segments;

  if (hostname === 'youtu.be') {
    return segments.length === 1 && first && YOUTUBE_ID_RE.test(first) ? first : null;
  }

  if (parsed.pathname === '/watch') {
    const videoId = parsed.searchParams.get('v');
    return videoId && YOUTUBE_ID_RE.test(videoId) ? videoId : null;
  }

  if (
    segments.length === 2 &&
    (first === 'embed' || first === 'shorts' || first === 'live') &&
    second &&
    YOUTUBE_ID_RE.test(second)
  ) {
    return second;
  }

  return null;
}

function parseVimeoId(hostname: string, segments: string[]): string | null {
  const [first, second] = segments;

  if (hostname === 'player.vimeo.com') {
    return segments.length === 2 && first === 'video' && second && VIMEO_ID_RE.test(second)
      ? second
      : null;
  }

  if (segments.length === 1 && first && VIMEO_ID_RE.test(first)) {
    return first;
  }

  if (segments.length === 2 && first === 'video' && second && VIMEO_ID_RE.test(second)) {
    return second;
  }

  return null;
}

function parseCloudflareStreamId(segments: string[]): string | null {
  const [first, second] = segments;

  if (
    segments.length === 2 &&
    second === 'iframe' &&
    first &&
    CLOUDFLARE_ID_RE.test(first)
  ) {
    return first;
  }

  if (segments.length === 1 && first && CLOUDFLARE_ID_RE.test(first)) {
    return first;
  }

  return null;
}

/**
 * Validate and normalize an untrusted video URL against an explicit HTTPS provider
 * allowlist (YouTube, Vimeo, Cloudflare Stream) before rendering an iframe embed.
 */
export function parseSafeVideoEmbed(rawUrl: string | null | undefined): SafeVideoEmbed | null {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return null;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) {
    return null;
  }

  const hostname = parsed.hostname.toLowerCase();
  const segments = parsed.pathname.split('/').filter(Boolean);

  if (YOUTUBE_HOSTS.has(hostname)) {
    const videoId = parseYouTubeId(hostname, parsed, segments);
    if (!videoId) return null;
    return {
      provider: 'youtube',
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
      originalUrl: trimmed,
    };
  }

  if (VIMEO_HOSTS.has(hostname)) {
    const videoId = parseVimeoId(hostname, segments);
    if (!videoId) return null;
    return {
      provider: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${videoId}`,
      originalUrl: trimmed,
    };
  }

  if (
    hostname === 'videodelivery.net' ||
    hostname === 'iframe.videodelivery.net' ||
    CLOUDFLARE_STREAM_SUBDOMAIN_RE.test(hostname)
  ) {
    const videoId = parseCloudflareStreamId(segments);
    if (!videoId) return null;
    return {
      provider: 'cloudflare_stream',
      embedUrl: `https://${hostname}/${videoId}/iframe`,
      originalUrl: trimmed,
    };
  }

  return null;
}
