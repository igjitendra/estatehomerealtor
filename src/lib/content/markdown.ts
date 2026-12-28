/**
 * Git-based evergreen content (src/content/**.md) bundled at build time.
 * This is the ONLY source for blog guides and locality pages (no database involved),
 * so these pages keep working even if Supabase is paused or down.
 */
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';
import type { BlogPost, Locality } from '@/types/database';

export interface ParsedMarkdown {
  data: Record<string, unknown>;
  body: string;
}

/** Split `---` YAML frontmatter from the Markdown body. */
export function parseFrontmatter(raw: string, file = 'markdown file'): ParsedMarkdown {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text);
  if (!match) throw new Error(`${file}: missing --- frontmatter --- block`);
  const data = parseYaml(match[1] ?? '') as unknown;
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(`${file}: frontmatter must be a YAML object`);
  }
  return { data: data as Record<string, unknown>, body: (match[2] ?? '').trim() };
}

/** Split a body into `## Heading` sections (keys are lower-cased headings). */
export function splitSections(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  let current: string | null = null;
  const buf: string[] = [];
  const flush = () => {
    if (current !== null) out[current] = buf.join('\n').trim();
    buf.length = 0;
  };
  for (const line of body.split('\n')) {
    const h = /^##\s+(.+?)\s*$/.exec(line);
    if (h) {
      flush();
      current = (h[1] ?? '').toLowerCase();
    } else if (current !== null) {
      buf.push(line);
    }
  }
  flush();
  return out;
}

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug: use lowercase letters, numbers and hyphens');
const isoDate = z
  .union([z.string(), z.date()])
  .transform((v) => (v instanceof Date ? v.toISOString() : v))
  .refine((v) => !Number.isNaN(Date.parse(v)), 'must be a valid date, e.g. 2026-12-01 or 2026-12-01T09:00:00Z');
const faqs = z.array(z.object({ question: z.string().min(3), answer: z.string().min(3) })).default([]);

const safeOptionalUrl = z
  .string()
  .nullable()
  .default(null)
  .refine((v) => {
    if (!v) return true;
    const trimmed = v.trim();
    if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'must be a relative path starting with / or an http(s) URL');

const landmarkSchema = z.object({
  name: z.string().min(1),
  category: z.string().min(1),
  distance_note: z.string().optional(),
});

function assertSlugMatchesFilename(parsedSlug: string, file: string): void {
  const filename = file.split(/[\\/]/).pop() ?? file;
  if (!filename.endsWith('.md')) return;
  const stem = filename.slice(0, -3);
  if (stem !== parsedSlug) {
    throw new Error(`${file}: slug "${parsedSlug}" must match filename "${stem}"`);
  }
}

const blogSchema = z.object({
  title: z.string().min(5),
  slug,
  excerpt: z.string().min(10),
  category: z.string().min(2),
  tags: z.array(z.string()).default([]),
  author_name: z.string().nullable().default('Editorial Desk'),
  featured_image: safeOptionalUrl,
  featured_image_alt: z.string().nullable().default(null),
  canonical_url: safeOptionalUrl,
  robots_index: z.boolean().default(true),
  publication_status: z.enum(['draft', 'scheduled', 'published', 'archived']).default('published'),
  published_at: isoDate,
  updated_at: isoDate.optional(),
  seo_title: z.string().nullable().default(null),
  seo_description: z.string().nullable().default(null),
  faqs,
});

export type ContentBlogPost = BlogPost & { source: 'content' };

export function parseBlogMarkdown(raw: string, file: string): ContentBlogPost {
  const { data, body } = parseFrontmatter(raw, file);
  const parsed = blogSchema.safeParse(data);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(`${file}: ${issue?.path.join('.') || 'frontmatter'} — ${issue?.message}`);
  }
  assertSlugMatchesFilename(parsed.data.slug, file);
  if (!body) throw new Error(`${file}: article body is empty`);
  const { updated_at, ...fm } = parsed.data;
  return {
    ...fm,
    content: body,
    id: `guide-${fm.slug}`,
    author_id: null,
    created_at: fm.published_at,
    updated_at: updated_at ?? fm.published_at,
    source: 'content',
  };
}

const localitySchema = z.object({
  name: z.string().min(2),
  slug,
  description: z.string().min(10),
  verified_landmarks: z.array(landmarkSchema).default([]),
  faqs,
  related_locality_slugs: z.array(slug).default([]),
  price_band_note: z.string().nullable().default(null),
  seo_title: z.string().nullable().default(null),
  seo_description: z.string().nullable().default(null),
  publication_status: z.enum(['draft', 'published', 'archived']).default('published'),
  display_order: z.number().int().default(100),
  updated_at: isoDate,
});

const LOCALITY_SECTIONS = {
  overview: 'overview',
  connectivity_content: 'connectivity',
  lifestyle_content: 'lifestyle',
  buyer_considerations: 'buyer considerations',
} as const;

export type ContentLocality = Omit<Locality, 'id' | 'created_at' | 'updated_at'> & { updated_at: string };

export function parseLocalityMarkdown(raw: string, file: string): ContentLocality {
  const { data, body } = parseFrontmatter(raw, file);
  const parsed = localitySchema.safeParse(data);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(`${file}: ${issue?.path.join('.') || 'frontmatter'} — ${issue?.message}`);
  }
  assertSlugMatchesFilename(parsed.data.slug, file);
  const sections = splitSections(body);
  const getSection = (heading: (typeof LOCALITY_SECTIONS)[keyof typeof LOCALITY_SECTIONS]) => {
    const value = sections[heading];
    if (!value) throw new Error(`${file}: missing "## ${heading.replace(/^\w/, (c) => c.toUpperCase())}" section`);
    return value;
  };
  return {
    ...parsed.data,
    overview: getSection(LOCALITY_SECTIONS.overview),
    connectivity_content: getSection(LOCALITY_SECTIONS.connectivity_content),
    lifestyle_content: getSection(LOCALITY_SECTIONS.lifestyle_content),
    buyer_considerations: getSection(LOCALITY_SECTIONS.buyer_considerations),
  };
}

function sortedValues<T>(files: Record<string, string>, parse: (raw: string, file: string) => T): T[] {
  return Object.keys(files)
    .sort()
    .map((path) => parse(files[path] as string, path.replace(/^.*\/src\//, 'src/')));
}

const blogFiles = import.meta.glob<string>('../../content/blog/*.md', { query: '?raw', import: 'default', eager: true });
const localityFiles = import.meta.glob<string>('../../content/localities/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function assertUniqueSlugs(items: Array<{ slug: string }>, kind: string) {
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.slug)) throw new Error(`Duplicate ${kind} slug "${item.slug}" in src/content`);
    seen.add(item.slug);
  }
}

/** All Markdown guides, newest first (drafts included; callers filter). */
export const CONTENT_BLOG_POSTS: ContentBlogPost[] = sortedValues(blogFiles, parseBlogMarkdown).sort((a, b) =>
  (b.published_at ?? '').localeCompare(a.published_at ?? ''),
);
assertUniqueSlugs(CONTENT_BLOG_POSTS, 'blog');

export function assertValidLocalities(items: ContentLocality[]): void {
  const slugs = new Set(items.map((item) => item.slug));
  const orders = new Set<number>();
  for (const item of items) {
    if (orders.has(item.display_order)) {
      throw new Error(`Duplicate locality display_order ${item.display_order} in src/content/localities`);
    }
    orders.add(item.display_order);
    for (const rel of item.related_locality_slugs) {
      if (!slugs.has(rel)) {
        throw new Error(`Locality "${item.slug}" references unknown related locality "${rel}"`);
      }
    }
  }
}

/** Markdown locality guides in display order. */
export const CONTENT_LOCALITIES: ContentLocality[] = sortedValues(localityFiles, parseLocalityMarkdown).sort(
  (a, b) => a.display_order - b.display_order,
);
assertUniqueSlugs(CONTENT_LOCALITIES, 'locality');
assertValidLocalities(CONTENT_LOCALITIES);

/** Published, non-future Markdown guides. */
export function publishedContentPosts(now: Date = new Date()): ContentBlogPost[] {
  return CONTENT_BLOG_POSTS.filter(
    (p) => p.publication_status === 'published' && Date.parse(p.published_at ?? '') <= now.getTime(),
  );
}
