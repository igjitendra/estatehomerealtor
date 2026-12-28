import { describe, expect, it } from 'vitest';
import { CORE_LOCALITIES, CORE_LOCALITY_SLUGS } from '@/config/localities';
import {
  CONFIRMED_MAHARERA_AGENT_ID,
  CONFIRMED_MAHARERA_AGENT_NAME,
  getBusinessConfig,
} from '@/config/site';
import { isLegacyLocalitySlug, LEGACY_BLOG_SLUG_REDIRECTS, LEGACY_LOCALITY_SLUGS } from '@/config/redirects';
import { listPermittedDevelopers } from '@/config/developers';
import { GOOGLE_BUSINESS_PROFILE_URL, GOOGLE_REVIEWS, GOOGLE_WRITE_REVIEW_URL } from '@/config/testimonials';
import { buildOrganizationJsonLd, toSchemaOpeningHours } from '@/lib/seo/metadata';
import { buildGeneralWhatsAppMessage } from '@/lib/integrations/whatsapp';
import { projectUpsertSchema } from '@/lib/validation/schemas';

describe('service area: Mumbai’s Central Suburbs & Thane', () => {
  it('serves exactly the 8 new localities, each with 3 FAQs and no unverified landmarks', () => {
    expect([...CORE_LOCALITY_SLUGS].sort()).toEqual(
      ['bhandup', 'chembur', 'kanjurmarg', 'mulund', 'new-thane', 'powai', 'thane', 'vikhroli'],
    );
    for (const loc of CORE_LOCALITIES) {
      expect(loc.faqs).toHaveLength(3);
      expect(loc.verified_landmarks ?? []).toHaveLength(0);
      for (const rel of loc.related_locality_slugs ?? []) {
        expect(CORE_LOCALITY_SLUGS).toContain(rel);
      }
    }
  });

  it('treats the old central Mumbai slugs as legacy redirects only', () => {
    expect(LEGACY_LOCALITY_SLUGS).toHaveLength(8);
    for (const slug of LEGACY_LOCALITY_SLUGS) {
      expect(isLegacyLocalitySlug(slug)).toBe(true);
      expect(CORE_LOCALITY_SLUGS).not.toContain(slug);
    }
    expect(isLegacyLocalitySlug('mulund')).toBe(false);
    expect(Object.values(LEGACY_BLOG_SLUG_REDIRECTS)).toContain('resale-vs-new-builder-project-mumbai-thane');
  });

  it('puts Thane & New Thane under Maharashtra (not Mumbai) in areaServed JSON-LD', () => {
    const node = buildOrganizationJsonLd(getBusinessConfig({ business_name: 'Test Desk' }))!;
    const areas = node.areaServed as Array<{ '@type': string; name: string }>;
    expect(areas.some((a) => a['@type'] === 'City' && a.name === 'Thane')).toBe(true);
    expect(areas.some((a) => a.name === 'Thane, Maharashtra')).toBe(true);
    expect(areas.some((a) => a.name === 'New Thane, Maharashtra')).toBe(true);
    expect(areas.some((a) => a.name === 'Thane, Mumbai')).toBe(false);
    expect(areas.some((a) => a.name === 'New Thane, Mumbai')).toBe(false);
  });

  it('does not repeat the location in general WhatsApp messages', () => {
    const msg = buildGeneralWhatsAppMessage('buying property in Mumbai’s Central Suburbs & Thane');
    expect(msg.match(/Central Suburbs/g)).toHaveLength(1);
  });
});

describe('MahaRERA agent registration', () => {
  it('falls back to the confirmed individual agent registration', () => {
    const cfg = getBusinessConfig({ business_name: 'Test Desk' });
    expect(cfg.mahareraAgentId).toBe(CONFIRMED_MAHARERA_AGENT_ID);
    expect(CONFIRMED_MAHARERA_AGENT_ID).toBe('A011172600250');
    expect(CONFIRMED_MAHARERA_AGENT_NAME).toBe('Vikas Kushwaha');
  });

  it('lets the admin setting override the default', () => {
    const cfg = getBusinessConfig({ maharera_agent_id: 'A099999999999' });
    expect(cfg.mahareraAgentId).toBe('A099999999999');
  });

  it('puts the registration on the founder (Person), not on the agency', () => {
    const node = buildOrganizationJsonLd(getBusinessConfig({ business_name: 'Test Desk' }))!;
    expect(node.identifier).toBeUndefined();
    const founder = node.founder as { identifier?: { value: string; name: string } } | undefined;
    expect(founder?.identifier?.value).toBe(CONFIRMED_MAHARERA_AGENT_ID);
    expect(founder?.identifier?.name).toContain('Vikas Kushwaha');
  });
});

describe('toSchemaOpeningHours', () => {
  it('converts common admin formats into schema.org openingHours', () => {
    expect(toSchemaOpeningHours('9 AM – 5 PM, Mon–Sun')).toBe('Mo-Su 09:00-17:00');
    expect(toSchemaOpeningHours('Mon-Sat 10:00-19:00')).toBe('Mo-Sa 10:00-19:00');
    expect(toSchemaOpeningHours('Monday to Saturday, 10:30 am - 7:30 pm')).toBe('Mo-Sa 10:30-19:30');
    expect(toSchemaOpeningHours('Mo-Su 09:00-17:00')).toBe('Mo-Su 09:00-17:00');
    expect(toSchemaOpeningHours('Daily 9am to 6pm')).toBe('Mo-Su 09:00-18:00');
  });

  it('returns null for unparseable text so the field is omitted', () => {
    expect(toSchemaOpeningHours(null)).toBeNull();
    expect(toSchemaOpeningHours('')).toBeNull();
    expect(toSchemaOpeningHours('By appointment')).toBeNull();
    expect(toSchemaOpeningHours('9 to 5')).toBeNull();
  });

  it('omits openingHours from JSON-LD when the admin text is not parseable', () => {
    const node = buildOrganizationJsonLd(getBusinessConfig({ business_hours: 'By appointment' }))!;
    expect(node.openingHours).toBeUndefined();
  });
});

describe('builder project publishing requires MahaRERA details', () => {
  const base = {
    builder_name: 'Example Developers',
    project_name: 'Example Heights',
    locality_id: '22222222-2222-4222-8222-222222222222',
  };

  it('blocks publishing without number, verified tick and QR code', () => {
    const res = projectUpsertSchema.safeParse({ ...base, publication_status: 'published', rera_number: 'P51700000000' });
    expect(res.success).toBe(false);
    if (!res.success) expect(res.error.issues.map((i) => i.message).join(' ')).toContain('Cannot publish');
  });

  it('allows publishing once all three are present, and drafts without them', () => {
    expect(
      projectUpsertSchema.safeParse({
        ...base,
        publication_status: 'published',
        rera_number: 'P51700000000',
        rera_verified: true,
        qr_code_url: 'https://example.com/qr.png',
      }).success,
    ).toBe(true);
    expect(projectUpsertSchema.safeParse({ ...base, publication_status: 'draft' }).success).toBe(true);
  });

  it('rejects unsafe QR code URLs', () => {
    expect(projectUpsertSchema.safeParse({ ...base, qr_code_url: 'javascript:alert(1)' }).success).toBe(false);
  });
});

describe('homepage sections stay hidden until confirmed', () => {
  it('shows only complete Google reviews and filters blocked developer names', () => {
    for (const review of GOOGLE_REVIEWS) {
      expect(review.name.trim()).not.toBe('');
      expect(review.quote.trim()).not.toBe('');
      expect(review.quote).not.toMatch(/\.\.\.|…$/);
      if (review.rating !== undefined) expect(review.rating).toBeGreaterThanOrEqual(1);
    }
    expect(GOOGLE_BUSINESS_PROFILE_URL).toMatch(/^https:\/\/www\.google\.com\/maps\//);
    expect(GOOGLE_WRITE_REVIEW_URL).toMatch(/^https:\/\/search\.google\.com\/local\/writereview\?placeid=/);
    expect(listPermittedDevelopers()).toHaveLength(0);
    expect(listPermittedDevelopers(['Tata Housing', 'Acme Builders', ' '])).toEqual(['Acme Builders']);
  });
});
