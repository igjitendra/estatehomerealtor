import { describe, expect, it } from 'vitest';
import { STARTER_GUIDES } from '@/config/guides';
import { CORE_LOCALITY_SLUGS, LOCALITY_HIGHLIGHTS } from '@/config/localities';
import {
  DEFAULT_PRODUCTION_SITE_URL,
  getBusinessConfig,
  HERO_QUICK_FILTERS,
  PRIMARY_NAV_ITEMS,
  resolveSiteUrl,
} from '@/config/site';
import { buildPropertyWhatsAppMessage, buildWhatsAppUrl } from '@/lib/integrations/whatsapp';
import { escapeCsvCell, renderSafeMarkdown } from '@/lib/security/rate-limit';
import {
  buildCanonicalUrl,
  buildOrganizationJsonLd,
  buildPropertyListingJsonLd,
  buildRobotsContent,
  serializeJsonLd,
} from '@/lib/seo/metadata';
import { buildBlogSitemapEntries, buildStaticPaths, GET as getSitemap } from '@/pages/sitemap.xml';
import type { Property } from '@/types/database';

describe('Security helpers', () => {
  it('neutralizes CSV formula injection prefixes', () => {
    expect(escapeCsvCell('=CMD|calc')).toBe(`"'=CMD|calc"`);
    expect(escapeCsvCell('+919820012345')).toBe(`"'+919820012345"`);
    expect(escapeCsvCell('Safe "quoted" text')).toBe(`"Safe ""quoted"" text"`);
  });

  it('escapes raw HTML and blocks javascript: URLs in Markdown', () => {
    const out = renderSafeMarkdown(
      '<script>alert(1)</script>\n\n[click](javascript:alert(2)) **ok**',
    );
    expect(out).not.toContain('<script>');
    expect(out).not.toContain('href="javascript:');
    expect(out).toContain('<strong>ok</strong>');
  });
});

describe('WhatsApp integration', () => {
  it('encodes property details correctly without hardcoded phone', () => {
    const msg = buildPropertyWhatsAppMessage({
      title: '2 BHK in Mulund',
      url: 'https://example.com/property/2-bhk-mulund/',
      locality: 'Mulund',
      referenceCode: 'CM-AB12CD34',
    });
    const url = buildWhatsAppUrl('+91 98200 12345', msg);
    expect(url).toContain('https://wa.me/919820012345?text=');
    expect(url).toContain(encodeURIComponent('CM-AB12CD34'));
    expect(buildWhatsAppUrl(null, msg)).toBeNull();
  });
});

describe('SEO & honesty guards', () => {
  it('never emits Organization JSON-LD when business name is unconfigured', () => {
    const cfg = getBusinessConfig();
    expect(buildOrganizationJsonLd({ ...cfg, hasConfiguredName: false })).toBeNull();
  });

  it('falls back to confirmed business identity when DB site_settings columns are null', () => {
    const cfg = getBusinessConfig({
      business_name: null,
      phone: null,
      secondary_phone: null,
      office_address: null,
      pincode: null,
    });
    expect(cfg.hasConfiguredName).toBe(true);
    expect(cfg.siteName).toBe('Estate Home Realtor');
    const org = buildOrganizationJsonLd(cfg);
    expect(org).toBeTruthy();
    expect(org?.telephone).toEqual(['+91 83819 57745', '+91 99209 41293']);
  });

  it('never emits Property JSON-LD for demo or draft listings', () => {
    const cfg = getBusinessConfig({ business_name: 'Real Test Desk' });
    const demoProp = {
      id: '1',
      reference_code: 'CM-DEMO',
      title: 'DEMO Listing',
      slug: 'demo-listing',
      description: 'demo',
      is_demo: true,
      publication_status: 'published',
      price: 20000000,
      price_visibility: 'exact',
      availability_status: 'available',
      created_at: '2026-12-01T00:00:00Z',
    } as unknown as Property;
    expect(buildPropertyListingJsonLd(cfg, demoProp)).toBeNull();
  });

  it('builds canonical URLs, robots directives, and script-safe JSON-LD', () => {
    expect(buildCanonicalUrl('https://mysite.in/', '/buy/')).toBe('https://mysite.in/buy/');
    expect(buildRobotsContent(false, false)).toBe('noindex, nofollow');
    expect(serializeJsonLd({ x: '</script>' })).toContain('\\u003c/script>');
  });
});

describe('Sitemap coverage', () => {
  it('includes /calculators/ but not the noindex /compare/ page in static public paths', () => {
    const paths = buildStaticPaths();
    expect(paths).toContain('/');
    expect(paths).toContain('/new-projects/');
    expect(paths).toContain('/calculators/');
    expect(paths).toContain('/tools/');
    expect(paths).toContain('/tools/tds-on-property-calculator/');
    expect(paths).not.toContain('/compare/');
  });

  it('always lists every published Markdown guide (no database needed)', () => {
    const paths = buildBlogSitemapEntries().map((e) => e.path);
    for (const guide of STARTER_GUIDES) expect(paths).toContain(`/blog/${guide.slug}/`);
  });

  it('sends X-Robots-Tag: noindex, follow on /sitemap.xml so Google does not index it as a page', async () => {
    const res = await getSitemap({
      request: new Request('https://estatehomerealtor.com/sitemap.xml'),
    } as Parameters<typeof getSitemap>[0]);
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, follow');
    expect(res.headers.get('Content-Type')).toContain('application/xml');
  });
});

describe('resolveSiteUrl & request-origin resolution', () => {
  it('derives https://estatehomerealtor.com from request URL when env is missing or placeholder', () => {
    expect(resolveSiteUrl(undefined, 'https://estatehomerealtor.com/sitemap.xml', true)).toBe(
      DEFAULT_PRODUCTION_SITE_URL,
    );
    expect(resolveSiteUrl('http://localhost:4321/', 'https://www.estatehomerealtor.com/buy/', true)).toBe(
      'https://estatehomerealtor.com',
    );
    expect(resolveSiteUrl('https://example.com', 'http://estatehomerealtor.com/', true)).toBe(
      'https://estatehomerealtor.com',
    );
  });

  it('honors explicit non-placeholder PUBLIC_SITE_URL over incoming request URL', () => {
    expect(
      resolveSiteUrl('https://staging.estatehomerealtor.com/', 'https://preview.workers.dev/', true),
    ).toBe('https://staging.estatehomerealtor.com');
  });

  it('preserves preview origins and falls back safely for malformed or missing URLs', () => {
    expect(resolveSiteUrl(undefined, 'https://pr-4.estatehomerealtor.workers.dev/calculators/', true)).toBe(
      'https://pr-4.estatehomerealtor.workers.dev',
    );
    expect(resolveSiteUrl(undefined, 'http://localhost:4321/buy/', false)).toBe('http://localhost:4321');
    expect(resolveSiteUrl('not-a-valid-url', 'not-a-url', true)).toBe('https://estatehomerealtor.com');
    expect(resolveSiteUrl(undefined, undefined, false)).toBe('http://localhost:4321');
  });

  it('threads requestUrl through getBusinessConfig when PUBLIC_SITE_URL is unset', () => {
    const cfg = getBusinessConfig(undefined, 'https://estatehomerealtor.com/properties-in-thane/');
    expect(cfg.siteUrl).toBe('https://estatehomerealtor.com');
  });
});

describe('Navigation discovery, hero quick filters & locality highlights', () => {
  it('exposes /tools/ in PRIMARY_NAV_ITEMS and valid relative hero quick filters', () => {
    expect(PRIMARY_NAV_ITEMS.some((item) => item.href === '/tools/')).toBe(true);
    expect(HERO_QUICK_FILTERS.length).toBeGreaterThan(3);
    for (const item of HERO_QUICK_FILTERS) {
      expect(item.label.trim().length).toBeGreaterThan(0);
      expect(item.href.startsWith('/')).toBe(true);
    }
  });

  it('defines qualitative corridor & housing highlights for all 8 Mumbai’s Central Suburbs & Thane localities', () => {
    for (const slug of CORE_LOCALITY_SLUGS) {
      const highlight = LOCALITY_HIGHLIGHTS[slug];
      expect(highlight).toBeTruthy();
      if (!highlight) continue;
      expect(highlight.corridor.trim().length).toBeGreaterThan(0);
      expect(highlight.stock.trim().length).toBeGreaterThan(0);
      expect(highlight.diligenceFocus.trim().length).toBeGreaterThan(0);
    }
  });
});
