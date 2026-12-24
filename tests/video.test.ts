import { describe, expect, it } from 'vitest';
import { parseSafeVideoEmbed } from '@/lib/video';

describe('parseSafeVideoEmbed', () => {
  it('normalizes standard YouTube watch URLs to youtube-nocookie embeds', () => {
    const url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    expect(parseSafeVideoEmbed(url)).toEqual({
      provider: 'youtube',
      embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0',
      originalUrl: url,
    });
  });

  it('supports youtu.be, shorts, mobile, embed, and nocookie YouTube URLs', () => {
    expect(parseSafeVideoEmbed('https://youtu.be/dQw4w9WgXcQ')).toEqual({
      provider: 'youtube',
      embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0',
      originalUrl: 'https://youtu.be/dQw4w9WgXcQ',
    });

    expect(parseSafeVideoEmbed('https://youtube.com/shorts/dQw4w9WgXcQ')).toEqual({
      provider: 'youtube',
      embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0',
      originalUrl: 'https://youtube.com/shorts/dQw4w9WgXcQ',
    });

    expect(parseSafeVideoEmbed('https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=30')).toEqual({
      provider: 'youtube',
      embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0',
      originalUrl: 'https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=30',
    });

    expect(parseSafeVideoEmbed('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')).toEqual({
      provider: 'youtube',
      embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0',
      originalUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    });
  });

  it('supports Vimeo watch and player URLs', () => {
    expect(parseSafeVideoEmbed('https://vimeo.com/123456789')).toEqual({
      provider: 'vimeo',
      embedUrl: 'https://player.vimeo.com/video/123456789',
      originalUrl: 'https://vimeo.com/123456789',
    });

    expect(parseSafeVideoEmbed('https://player.vimeo.com/video/987654321?h=abc')).toEqual({
      provider: 'vimeo',
      embedUrl: 'https://player.vimeo.com/video/987654321',
      originalUrl: 'https://player.vimeo.com/video/987654321?h=abc',
    });
  });

  it('supports Cloudflare Stream customer subdomains and videodelivery.net', () => {
    const cfUrl = 'https://customer-abc123.cloudflarestream.com/xyz/iframe';
    expect(parseSafeVideoEmbed(cfUrl)).toEqual({
      provider: 'cloudflare_stream',
      embedUrl: 'https://customer-abc123.cloudflarestream.com/xyz/iframe',
      originalUrl: cfUrl,
    });

    expect(parseSafeVideoEmbed('https://videodelivery.net/abc123def456/iframe?autoplay=true')).toEqual({
      provider: 'cloudflare_stream',
      embedUrl: 'https://videodelivery.net/abc123def456/iframe',
      originalUrl: 'https://videodelivery.net/abc123def456/iframe?autoplay=true',
    });
  });

  it('rejects XSS schemes, insecure HTTP, lookalike hosts, malformed IDs, and empty input', () => {
    const rejected = [
      null,
      undefined,
      '',
      '   ',
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'http://youtube.com/watch?v=123',
      'http://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://youtube.com.evil.com/watch?v=123',
      'https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ',
      'https://evil-youtube.com/watch?v=dQw4w9WgXcQ',
      'https://cloudflarestream.com.evil.com/xyz/iframe',
      'https://evilcloudflarestream.com/xyz/iframe',
      'https://a.b.cloudflarestream.com/xyz/iframe',
      'https://vimeo.com.evil.com/123456789',
      'https://vimeo.com/not-a-number',
      'https://www.youtube.com/watch?v=short',
      'https://www.youtube.com:8443/watch?v=dQw4w9WgXcQ',
      'https://user:pass@www.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://example.com/video.mp4',
    ];

    for (const candidate of rejected) {
      expect(parseSafeVideoEmbed(candidate), `Expected rejection for: ${String(candidate)}`).toBeNull();
    }
  });
});
