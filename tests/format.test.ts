import { describe, expect, it } from 'vitest';
import { formatArea, formatBhk, formatInrPrice, slugify } from '@/lib/format';

describe('formatInrPrice', () => {
  it('formats Crore prices cleanly', () => {
    expect(formatInrPrice(10000000, 'exact')).toBe('₹1 Cr');
    expect(formatInrPrice(21500000, 'exact')).toBe('₹2.15 Cr');
    expect(formatInrPrice(18000000, 'starting_from')).toBe('From ₹1.8 Cr');
  });

  it('formats Lakh prices cleanly', () => {
    expect(formatInrPrice(8500000, 'exact')).toBe('₹85 Lakh');
  });

  it('returns Contact for Price when hidden or missing', () => {
    expect(formatInrPrice(25000000, 'contact_for_price')).toBe('Contact for Price');
    expect(formatInrPrice(null, 'exact')).toBe('Contact for Price');
    expect(formatInrPrice(undefined, 'exact')).toBe('Contact for Price');
  });
});

describe('formatArea & formatBhk', () => {
  it('formats carpet area with Indian grouping', () => {
    expect(formatArea(1020)).toBe('1,020 sq ft');
    expect(formatArea(null)).toBe('Not specified');
  });

  it('formats BHK labels', () => {
    expect(formatBhk(2, 'residential')).toBe('2 BHK');
    expect(formatBhk(0, 'residential')).toBe('Studio / 1 RK');
    expect(formatBhk(null, 'commercial')).toBe('Commercial');
  });
});

describe('slugify', () => {
  it('produces clean SEO slugs with optional suffix', () => {
    expect(slugify('2 BHK Apartment in Wadala!')).toBe('2-bhk-apartment-in-wadala');
    expect(slugify('3 BHK Flat — Parel', 'ab12')).toBe('3-bhk-flat-parel-ab12');
  });
});
