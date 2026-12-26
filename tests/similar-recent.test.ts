import { describe, expect, it } from 'vitest';
import type { ShortlistItem } from '@/lib/compare';
import {
  MAX_RECENTLY_VIEWED,
  parseRecentlyViewedJson,
  recordRecentlyViewed,
  selectRecentlyViewed,
} from '@/lib/recently-viewed';
import { rankSimilarProperties, scoreSimilarProperty } from '@/lib/similar';

type P = Parameters<typeof scoreSimilarProperty>[0];

function prop(id: string, overrides: Partial<P> = {}): P {
  return {
    id,
    listing_type: 'resale',
    property_category: 'residential',
    bedrooms: 2,
    price: 20000000,
    price_visibility: 'exact',
    availability_status: 'available',
    locality: { slug: 'thane' },
    ...overrides,
  };
}

describe('similar properties', () => {
  const current = prop('current');

  it('excludes the current listing, other categories, and sold/unavailable stock', () => {
    expect(scoreSimilarProperty(current, prop('current'))).toBeNull();
    expect(scoreSimilarProperty(current, prop('c', { property_category: 'commercial' }))).toBeNull();
    expect(scoreSimilarProperty(current, prop('s', { availability_status: 'sold' }))).toBeNull();
    expect(scoreSimilarProperty(current, prop('u', { availability_status: 'unavailable' }))).toBeNull();
  });

  it('prefers same locality, type, BHK and budget band', () => {
    const ranked = rankSimilarProperties(current, [
      prop('far', { locality: { slug: 'chembur' }, listing_type: 'new_launch', bedrooms: 4, price: 90000000 }),
      prop('exact'),
      prop('pricey', { price: 40000000 }),
      prop('exact'), // duplicate id ignored
      prop('offer', { availability_status: 'under_offer' }),
    ]);
    expect(ranked.map((p) => p.id)).toEqual(['exact', 'offer', 'pricey']);
  });

  it('ignores hidden prices when scoring budget', () => {
    const hidden = prop('hidden', { price_visibility: 'contact_for_price', price: 20000000 });
    expect(scoreSimilarProperty(current, hidden)).toBe(8);
    expect(scoreSimilarProperty(current, prop('visible'))).toBe(11);
  });
});

function item(i: number, overrides: Partial<ShortlistItem> = {}): ShortlistItem {
  return {
    id: `p${i}`,
    slug: `p-${i}`,
    referenceCode: `CM-${i}`,
    title: `Home ${i}`,
    locality: 'Thane',
    listingTypeLabel: 'Resale',
    price: 10000000,
    priceVisibility: 'exact',
    carpetArea: 700,
    bedrooms: 2,
    propertyCategory: 'residential',
    possessionLabel: 'Ready to Move',
    furnishingLabel: 'Unfurnished',
    parking: null,
    reraVerified: false,
    reraNumber: null,
    imageUrl: null,
    url: `/property/p-${i}/`,
    ...overrides,
  };
}

describe('recently viewed', () => {
  it('moves a re-viewed listing to the front and caps the list', () => {
    let list: ShortlistItem[] = [];
    for (let i = 1; i <= 8; i++) list = recordRecentlyViewed(list, item(i));
    expect(list).toHaveLength(MAX_RECENTLY_VIEWED);
    expect(list[0]!.id).toBe('p8');
    list = recordRecentlyViewed(list, item(5));
    expect(list.map((x) => x.id)).toEqual(['p5', 'p8', 'p7', 'p6', 'p4', 'p3']);
  });

  it('drops malformed, duplicate, and off-site entries when parsing', () => {
    const raw = JSON.stringify([
      item(1),
      item(1),
      { id: 'bad' },
      item(2, { url: 'https://evil.example/' }),
      item(3, { url: 'javascript:alert(1)' }),
      item(4),
    ]);
    expect(parseRecentlyViewedJson(raw).map((x) => x.id)).toEqual(['p1', 'p4']);
    expect(parseRecentlyViewedJson('{oops')).toEqual([]);
    expect(parseRecentlyViewedJson(null)).toEqual([]);
  });

  it('excludes the listing being viewed', () => {
    expect(selectRecentlyViewed([item(1), item(2)], 'p1').map((x) => x.id)).toEqual(['p2']);
  });
});
