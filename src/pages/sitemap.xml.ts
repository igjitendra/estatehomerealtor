import type { APIRoute } from 'astro';
import {
  fetchPublishedBlogPosts,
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
  '/blog/',
  '/privacy-policy/',
  '/terms-and-conditions/',
  '/disclaimer/',
];

export const GET: APIRoute = async () => {
  const config = await fetchSiteConfig();
  const base = config.siteUrl.replace(/\/+$/, '');
  const urls: Array<{ loc: string; lastmod?: string }> = [];

  for (const path of STATIC_PUBLIC_PATHS) {
    urls.push({ loc: `${base}${path}` });
  }

  const localities = await fetchPublishedLocalities();
  for (const loc of localities) {
    urls.push({
      loc: `${base}/properties-in-${loc.slug}/`,
      lastmod: loc.updated_at,
    });
  }

  // Include only published, non-demo, indexable properties
  const propResult = await searchPublishedProperties({ page: 1, pageSize: 24 });
  for (const prop of propResult.items) {
    if (prop.robots_index && !prop.is_demo && prop.publication_status === 'published') {
      urls.push({
        loc: `${base}/property/${prop.slug}/`,
        lastmod: prop.updated_at,
      });
    }
  }

  const posts = await fetchPublishedBlogPosts(100);
  for (const post of posts) {
    if (post.robots_index && post.publication_status === 'published') {
      urls.push({
        loc: `${base}/blog/${post.slug}/`,
        lastmod: post.updated_at,
      });
    }
  }

  const seen = new Set<string>();
  const uniqueUrls = urls.filter((entry) => {
    if (seen.has(entry.loc)) return false;
    seen.add(entry.loc);
    return true;
  });

  const xmlBody = uniqueUrls
    .map((u) => {
      const lastmodTag = u.lastmod
        ? `\n    <lastmod>${escapeXml(new Date(u.lastmod).toISOString().split('T')[0] ?? '')}</lastmod>`
        : '';
      return `  <url>\n    <loc>${escapeXml(u.loc)}</loc>${lastmodTag}\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlBody}\n</urlset>\n`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=900',
    },
  });
};
