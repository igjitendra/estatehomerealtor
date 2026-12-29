import type { APIRoute } from 'astro';
import { publishedContentPosts } from '@/lib/content/markdown';
import { isPublicDbCircuitOpen } from '@/lib/supabase/client';
import {
  fetchPublishedLocalities,
  fetchSiteConfig,
  searchPublishedProperties,
} from '@/lib/supabase/queries';

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const STATIC_PUBLIC_PATHS = [
  '/',
  '/about/',
  '/contact/',
  '/buy/',
  '/sell/',
  '/residential/',
  '/commercial/',
  '/new-projects/',
  '/resale/',
  '/under-construction/',
  '/ready-to-move/',
  '/nri-property-services/',
  '/property-requirement/',
  '/calculators/',
  '/tools/',
  '/tools/home-loan-eligibility/',
  '/tools/property-budget-calculator/',
  '/tools/area-converter/',
  '/tools/capital-gains-tax-calculator/',
  '/tools/tds-on-property-calculator/',
  '/blog/',
  '/privacy-policy/',
  '/terms-and-conditions/',
  '/disclaimer/',
];

const MAX_SITEMAP_PROPERTIES = 500;

/** Static pages. Blog guide URLs are added separately. */
export function buildStaticPaths(): string[] {
  return [...STATIC_PUBLIC_PATHS];
}

/** Indexable blog guides (Git-managed Markdown, no database call). */
export function buildBlogSitemapEntries(now: Date = new Date()): Array<{ path: string; lastmod: string }> {
  return publishedContentPosts(now)
    .filter((post) => post.robots_index)
    .map((post) => ({ path: `/blog/${post.slug}/`, lastmod: post.updated_at }));
}

export const GET: APIRoute = async ({ request }) => {
  const config = await fetchSiteConfig(request.url);
  const base = config.siteUrl.replace(/\/+$/, '');
  const urls: Array<{ loc: string; lastmod?: string }> = [];

  for (const path of buildStaticPaths()) {
    urls.push({ loc: `${base}${path}` });
  }

  const localities = await fetchPublishedLocalities();
  for (const loc of localities) {
    urls.push({
      loc: `${base}/properties-in-${loc.slug}/`,
      lastmod: loc.updated_at,
    });
  }

  // Include only published, non-demo, indexable properties (paginated up to 500)
  let page = 1;
  let fetchedProperties = 0;
  let propertiesUnavailable = isPublicDbCircuitOpen();
  while (!propertiesUnavailable && fetchedProperties < MAX_SITEMAP_PROPERTIES) {
    const propResult = await searchPublishedProperties({ page, pageSize: 24 });
    if (propResult.error || isPublicDbCircuitOpen()) {
      propertiesUnavailable = true;
      break;
    }
    if (propResult.items.length === 0) break;
    for (const prop of propResult.items) {
      if (fetchedProperties >= MAX_SITEMAP_PROPERTIES) break;
      fetchedProperties += 1;
      if (prop.robots_index && !prop.is_demo && prop.publication_status === 'published') {
        urls.push({
          loc: `${base}/property/${prop.slug}/`,
          lastmod: prop.updated_at,
        });
      }
    }
    if (page >= propResult.totalPages) break;
    page += 1;
  }

  for (const entry of buildBlogSitemapEntries()) {
    urls.push({ loc: `${base}${entry.path}`, lastmod: entry.lastmod });
  }

  const seen = new Set<string>();
  const uniqueUrls = urls.filter((entry) => {
    if (seen.has(entry.loc)) return false;
    seen.add(entry.loc);
    return true;
  });

  const xmlBody = uniqueUrls
    .map((u) => {
      const parsedDate = u.lastmod ? new Date(u.lastmod) : null;
      const lastmodTag =
        parsedDate && !Number.isNaN(parsedDate.getTime())
          ? `\n    <lastmod>${escapeXml(parsedDate.toISOString().split('T')[0] ?? '')}</lastmod>`
          : '';
      return `  <url>\n    <loc>${escapeXml(u.loc)}</loc>${lastmodTag}\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlBody}\n</urlset>\n`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': propertiesUnavailable ? 'no-store' : 'public, max-age=900',
      // Keep the XML sitemap crawlable for URL discovery without showing it as a search result.
      'X-Robots-Tag': 'noindex, follow',
    },
  });
};
