import { describe, expect, it } from 'vitest';
import {
  CONTENT_BLOG_POSTS,
  CONTENT_LOCALITIES,
  parseBlogMarkdown,
  parseFrontmatter,
  parseLocalityMarkdown,
  publishedContentPosts,
  splitSections,
} from '@/lib/content/markdown';

describe('Markdown content loader', () => {
  it('loads all evergreen guides and the 8 service-area localities from src/content', () => {
    expect(CONTENT_BLOG_POSTS.length).toBeGreaterThanOrEqual(4);
    expect(CONTENT_LOCALITIES.map((l) => l.slug)).toEqual([
      'thane', 'new-thane', 'mulund', 'bhandup', 'kanjurmarg', 'vikhroli', 'powai', 'chembur',
    ]);
    for (const loc of CONTENT_LOCALITIES) {
      expect(loc.overview.length).toBeGreaterThan(40);
      expect(loc.connectivity_content).toBeTruthy();
      expect(loc.lifestyle_content).toBeTruthy();
      expect(loc.buyer_considerations).toBeTruthy();
    }
    for (const post of CONTENT_BLOG_POSTS) {
      expect(post.content).toMatch(/^## /);
      expect(post.id).toBe(`guide-${post.slug}`);
    }
  });

  it('parses frontmatter and sections', () => {
    const { data, body } = parseFrontmatter('---\ntitle: Hi\ntags: [a, b]\n---\n\n## One\ntext 1\n\n## Two Words\ntext 2\n');
    expect(data).toEqual({ title: 'Hi', tags: ['a', 'b'] });
    expect(splitSections(body)).toEqual({ one: 'text 1', 'two words': 'text 2' });
    expect(() => parseFrontmatter('no frontmatter', 'x.md')).toThrow(/x\.md/);
  });

  it('rejects bad guide files with the file name in the error', () => {
    expect(() => parseBlogMarkdown('---\ntitle: Valid title here\nslug: Bad Slug\n---\nbody', 'src/content/blog/bad.md')).toThrow(/bad\.md: slug/);
    expect(() =>
      parseBlogMarkdown(
        '---\ntitle: A proper title\nslug: different-slug\nexcerpt: Short excerpt text\ncategory: Guides\npublished_at: 2026-12-01\n---\n## Body\nHello',
        'src/content/blog/wrong-name.md',
      ),
    ).toThrow(/wrong-name\.md.*must match filename/);
    expect(() =>
      parseBlogMarkdown(
        '---\ntitle: A proper title\nslug: unsafe-url\nexcerpt: Short excerpt text\ncategory: Guides\npublished_at: 2026-12-01\ncanonical_url: javascript:alert(1)\n---\n## Body\nHello',
        'src/content/blog/unsafe-url.md',
      ),
    ).toThrow(/canonical_url/);
    const ok = parseBlogMarkdown(
      '---\ntitle: A proper title\nslug: a-proper-title\nexcerpt: Short excerpt text\ncategory: Guides\npublished_at: 2026-12-01\n---\n## Body\nHello',
      'a-proper-title.md',
    );
    expect(ok.author_name).toBe('Editorial Desk');
    expect(ok.robots_index).toBe(true);
    expect(ok.updated_at).toBe(ok.published_at);
  });

  it('requires every locality section and LandmarkItem objects for verified_landmarks', () => {
    const fm = '---\nname: Test\nslug: test\ndescription: A test locality text\nupdated_at: 2026-12-28\n---\n';
    expect(() => parseLocalityMarkdown(`${fm}## Overview\nx`, 'test.md')).toThrow(/Connectivity/);
    const fullBody = '\n## Overview\nA\n## Connectivity\nB\n## Lifestyle\nC\n## Buyer considerations\nD\n';
    expect(() =>
      parseLocalityMarkdown(
        '---\nname: Test\nslug: test\ndescription: A test locality text\nupdated_at: 2026-12-28\nverified_landmarks:\n  - "Plain string"\n---\n' + fullBody,
        'test.md',
      ),
    ).toThrow(/verified_landmarks/);
    const withLandmark = parseLocalityMarkdown(
      '---\nname: Test\nslug: test\ndescription: A test locality text\nupdated_at: 2026-12-28\nverified_landmarks:\n  - name: Station\n    category: Transit\n    distance_note: Verified note\n---\n' + fullBody,
      'test.md',
    );
    expect(withLandmark.verified_landmarks).toEqual([
      { name: 'Station', category: 'Transit', distance_note: 'Verified note' },
    ]);
  });

  it('validates unique display_order and existing related_locality_slugs', async () => {
    const { assertValidLocalities } = await import('@/lib/content/markdown');
    const base = { ...CONTENT_LOCALITIES[0]! };
    expect(() =>
      assertValidLocalities([
        { ...base, slug: 'alpha', display_order: 1, related_locality_slugs: ['missing'] },
      ]),
    ).toThrow(/unknown related locality "missing"/);
    expect(() =>
      assertValidLocalities([
        { ...base, slug: 'alpha', display_order: 1, related_locality_slugs: [] },
        { ...base, slug: 'beta', display_order: 1, related_locality_slugs: [] },
      ]),
    ).toThrow(/Duplicate locality display_order/);
  });

  it('hides future-dated and draft guides', () => {
    const all = publishedContentPosts(new Date('2100-01-01'));
    const early = publishedContentPosts(new Date('2000-01-01'));
    expect(all.length).toBe(CONTENT_BLOG_POSTS.filter((p) => p.publication_status === 'published').length);
    expect(early).toEqual([]);
  });

  it('serves blog guides and localities from Markdown only', async () => {
    const q = await import('@/lib/supabase/queries');
    const posts = await q.fetchPublishedBlogPosts(100);
    expect(posts.map((p) => p.slug).sort()).toEqual(publishedContentPosts().map((p) => p.slug).sort());
    expect((await q.fetchBlogPostBySlug(CONTENT_BLOG_POSTS[0]!.slug))?.title).toBe(CONTENT_BLOG_POSTS[0]!.title);
    expect(await q.fetchBlogPostBySlug('not-a-guide')).toBeNull();
    const locs = await q.fetchPublishedLocalities();
    expect(locs).toHaveLength(8);
    expect((await q.fetchLocalityBySlug('powai'))?.updated_at).toMatch(/^\d{4}-\d{2}-\d{2}/);
    expect(await q.fetchLocalityBySlug('dadar')).toBeNull();
  });

});

describe('public Supabase fetch circuit breaker', async () => {
  const { fetchWithTimeout, isPublicDbCircuitOpen, resetPublicDbCircuit } = await import('@/lib/supabase/client');

  it('opens after a network failure and then fails instantly', async () => {
    resetPublicDbCircuit();
    let calls = 0;
    const failing = (async () => {
      calls += 1;
      throw new TypeError('network down');
    }) as unknown as typeof fetch;
    const f = fetchWithTimeout(1000, failing);
    await expect(f('https://db.example/rest')).rejects.toThrow('network down');
    expect(isPublicDbCircuitOpen()).toBe(true);
    await expect(f('https://db.example/rest')).rejects.toThrow(/circuit open/);
    expect(calls).toBe(1);
    resetPublicDbCircuit();
  });

  it('opens on 5xx (paused project) but not on 4xx', async () => {
    resetPublicDbCircuit();
    const answer = (status: number) => (async () => new Response('x', { status })) as unknown as typeof fetch;
    await fetchWithTimeout(1000, answer(404))('https://db.example');
    expect(isPublicDbCircuitOpen()).toBe(false);
    await fetchWithTimeout(1000, answer(503))('https://db.example');
    expect(isPublicDbCircuitOpen()).toBe(true);
    resetPublicDbCircuit();
  });

  it('times out a hanging request', async () => {
    resetPublicDbCircuit();
    const hanging = ((_: unknown, init?: RequestInit) =>
      new Promise((_r, reject) => init?.signal?.addEventListener('abort', () => reject(init.signal?.reason)))) as unknown as typeof fetch;
    const started = Date.now();
    await expect(fetchWithTimeout(50, hanging)('https://db.example')).rejects.toBeTruthy();
    expect(Date.now() - started).toBeLessThan(1000);
    resetPublicDbCircuit();
  });

  it('does not trip the circuit breaker on caller-initiated abort', async () => {
    resetPublicDbCircuit();
    const controller = new AbortController();
    const waitAbort = ((_: unknown, init?: RequestInit) =>
      new Promise((_r, reject) =>
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason ?? new Error('aborted'))),
      )) as unknown as typeof fetch;
    const promise = fetchWithTimeout(5000, waitAbort)('https://db.example', { signal: controller.signal });
    controller.abort(new DOMException('client cancelled', 'AbortError'));
    await expect(promise).rejects.toBeTruthy();
    expect(isPublicDbCircuitOpen()).toBe(false);
    resetPublicDbCircuit();
  });
});
