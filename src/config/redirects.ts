/**
 * Permanent (301) redirects for URLs retired when the service area moved from
 * Central Mumbai to Mumbai's Central Suburbs & Thane (2026-12-26).
 */
export const LEGACY_LOCALITY_SLUGS = [
  'parel',
  'lower-parel',
  'wadala',
  'sewri',
  'byculla',
  'matunga',
  'dadar',
  'sion',
] as const;

export const LEGACY_BLOG_SLUG_REDIRECTS: Record<string, string> = {
  'resale-vs-new-builder-project-central-mumbai': 'resale-vs-new-builder-project-mumbai-thane',
};

export function isLegacyLocalitySlug(slug: string): boolean {
  return (LEGACY_LOCALITY_SLUGS as readonly string[]).includes(slug);
}
