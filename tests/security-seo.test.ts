import { describe, expect, it } from 'vitest';
import { STARTER_GUIDES } from '@/config/guides';
import { getBusinessConfig } from '@/config/site';
import { buildPropertyWhatsAppMessage, buildWhatsAppUrl } from '@/lib/integrations/whatsapp';
import { escapeCsvCell, renderSafeMarkdown } from '@/lib/security/rate-limit';
import {
  buildCanonicalUrl,
  buildOrganizationJsonLd,
  buildPropertyListingJsonLd,
  buildRobotsContent,
  serializeJsonLd,
} from '@/lib/seo/metadata';
import { buildStaticAndFallbackPaths } from '@/pages/sitemap.xml';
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
      title: '2 BHK in Wadala',
      url: 'https://example.com/property/2-bhk-wadala/',
      locality: 'Wadala',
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
    const cfg = getBusinessConfig({ business_name: null });
    expect(buildOrganizationJsonLd(cfg)).toBeNull();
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
  it('includes /calculators/ and /compare/ in static public paths', () => {
    const paths = buildStaticAndFallbackPaths(true);
    expect(paths).toContain('/');
    expect(paths).toContain('/new-projects/');
    expect(paths).toContain('/calculators/');
    expect(paths).toContain('/compare/');
    for (const guide of STARTER_GUIDES) {
      expect(paths).not.toContain(`/blog/${guide.slug}/`);
    }
  });

  it('appends starter guide blog URLs when database posts are empty', () => {
    const paths = buildStaticAndFallbackPaths(false);
    expect(paths).toContain('/calculators/');
    expect(paths).toContain('/compare/');
    for (const guide of STARTER_GUIDES) {
      expect(paths).toContain(`/blog/${guide.slug}/`);
    }
  });
});
