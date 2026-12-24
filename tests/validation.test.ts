import { describe, expect, it } from 'vitest';
import {
  buyerEnquirySchema,
  nriEnquirySchema,
  parseSearchParams,
  propertyUpsertSchema,
  sellerEnquirySchema,
  siteVisitSchema,
  validateImageFile,
} from '@/lib/validation/schemas';

describe('Lead validation schemas', () => {
  it('accepts valid buyer enquiry with consent', () => {
    const res = buyerEnquirySchema.safeParse({
      lead_type: 'buyer',
      full_name: 'Aarav Mehta',
      phone: '+91 98200 12345',
      preferred_locality: 'Wadala',
      budget_max: '25000000',
      consent: 'on',
    });
    expect(res.success).toBe(true);
  });

  it('rejects buyer enquiry without consent', () => {
    const res = buyerEnquirySchema.safeParse({
      lead_type: 'buyer',
      full_name: 'Aarav Mehta',
      phone: '+91 98200 12345',
      consent: false,
    });
    expect(res.success).toBe(false);
  });

  it('requires email, locality, and type for seller enquiry', () => {
    const bad = sellerEnquirySchema.safeParse({
      lead_type: 'seller',
      full_name: 'Priya Shah',
      phone: '9820012345',
      consent: true,
    });
    expect(bad.success).toBe(false);

    const ok = sellerEnquirySchema.safeParse({
      lead_type: 'seller',
      full_name: 'Priya Shah',
      phone: '+91 98200 12345',
      email: 'priya@example.com',
      preferred_locality: 'Parel',
      property_type: 'Residential — Resale',
      consent: true,
    });
    expect(ok.success).toBe(true);
  });

  it('requires country of residence for NRI enquiry', () => {
    const res = nriEnquirySchema.safeParse({
      lead_type: 'nri',
      full_name: 'Rohan Desai',
      country_of_residence: 'UAE',
      phone: '+971 50 123 4567',
      email: 'rohan@example.com',
      consent: true,
    });
    expect(res.success).toBe(true);
  });

  it('validates site visit date format and UUID', () => {
    const res = siteVisitSchema.safeParse({
      lead_type: 'site_visit',
      full_name: 'Neha Kulkarni',
      phone: '9819000000',
      property_id: '11111111-1111-4111-8111-111111111111',
      requested_date: '2026-12-30',
      requested_time: '10:00 AM – 12:00 PM',
      consent: true,
    });
    expect(res.success).toBe(true);
  });
});

describe('Property search & upload validation', () => {
  it('parses valid URL query parameters', () => {
    const params = new URLSearchParams('locality=parel&bedrooms=2&min_price=15000000&sort=price_asc&page=2');
    const res = parseSearchParams(params);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.locality).toBe('parel');
      expect(res.data.bedrooms).toBe(2);
      expect(res.data.min_price).toBe(15000000);
      expect(res.data.page).toBe(2);
    }
  });

  it('requires price when visibility is exact', () => {
    const res = propertyUpsertSchema.safeParse({
      title: '2 BHK Apartment in Wadala',
      property_category: 'residential',
      listing_type: 'resale',
      locality_id: '11111111-1111-4111-8111-111111111111',
      price_visibility: 'exact',
    });
    expect(res.success).toBe(false);
  });

  it('validates image MIME type and max file size', () => {
    expect(validateImageFile({ name: 'flat.webp', type: 'image/webp', size: 200_000 })).toBeNull();
    expect(validateImageFile({ name: 'evil.svg', type: 'image/svg+xml', size: 1000 })).not.toBeNull();
    expect(validateImageFile({ name: 'huge.jpg', type: 'image/jpeg', size: 9 * 1024 * 1024 })).not.toBeNull();
  });

  it('accepts empty or allowlisted video_url and rejects non-allowlisted URLs', () => {
    const baseProperty = {
      title: '3 BHK Sea-View Apartment in Parel',
      property_category: 'residential' as const,
      listing_type: 'resale' as const,
      locality_id: '11111111-1111-4111-8111-111111111111',
      price_visibility: 'contact_for_price' as const,
    };

    const blank = propertyUpsertSchema.safeParse({ ...baseProperty, video_url: '   ' });
    expect(blank.success).toBe(true);
    if (blank.success) {
      expect(blank.data.video_url).toBeUndefined();
    }

    const ytUrl = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    const valid = propertyUpsertSchema.safeParse({ ...baseProperty, video_url: ytUrl });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.video_url).toBe(ytUrl);
    }

    for (const badUrl of [
      'https://evil.com/embed',
      'javascript:alert(1)',
      'http://youtube.com/watch?v=dQw4w9WgXcQ',
      'https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ',
    ]) {
      const rejected = propertyUpsertSchema.safeParse({ ...baseProperty, video_url: badUrl });
      expect(rejected.success, `Expected video_url rejection for: ${badUrl}`).toBe(false);
    }
  });
});
