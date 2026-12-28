import { CONTENT_BLOG_POSTS } from '@/lib/content/markdown';

/**
 * Evergreen guides live as Markdown in src/content/blog/*.md (bundled at build time,
 * no database needed). Add a guide by adding a .md file with the same frontmatter.
 * Zero invented market statistics, appreciation claims, or fake price trends.
 * Administrators can still override a guide (same slug) or add more via the Blog CMS.
 */
export const STARTER_GUIDES = CONTENT_BLOG_POSTS;

export function getStarterGuideBySlug(slug: string) {
  return STARTER_GUIDES.find((g) => g.slug === slug) ?? null;
}
