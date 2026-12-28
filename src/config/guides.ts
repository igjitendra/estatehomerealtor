import { CONTENT_BLOG_POSTS } from '@/lib/content/markdown';

/**
 * Evergreen guides live as Markdown in src/content/blog/*.md (bundled at build time,
 * no database needed). This is the only source for /blog/ pages.
 * Add a guide by adding a .md file with matching frontmatter (slug = filename stem).
 * Zero invented market statistics, appreciation claims, or fake price trends.
 */
export const STARTER_GUIDES = CONTENT_BLOG_POSTS;

export function getStarterGuideBySlug(slug: string) {
  return STARTER_GUIDES.find((g) => g.slug === slug) ?? null;
}
