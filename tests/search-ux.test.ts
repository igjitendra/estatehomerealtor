import { describe, expect, it } from 'vitest';
import {
  buildClearFiltersHref,
  buildFilterChips,
  buildRequirementHref,
  buildRequirementMessage,
} from '@/lib/search-ux';

const NAMES = { thane: 'Thane', 'new-thane': 'New Thane' };

describe('buildFilterChips', () => {
  it('creates one chip per user filter, each removing only itself and the page', () => {
    const params = new URLSearchParams('locality=thane&bedrooms=2&max_price=20000000&sort=price_asc&page=3');
    const chips = buildFilterChips({
      filters: { locality: 'thane', bedrooms: 2, max_price: 20000000, sort: 'price_asc', page: 3 },
      searchParams: params,
      basePath: '/buy/',
      localityNames: NAMES,
    });
    expect(chips.map((c) => c.label)).toEqual(['Thane', '2 BHK', 'Max ₹2 Cr']);
    expect(chips[0]!.removeHref).toBe('/buy/?bedrooms=2&max_price=20000000&sort=price_asc');
    expect(chips[1]!.removeHref).toBe('/buy/?locality=thane&max_price=20000000&sort=price_asc');
  });

  it('labels 4+ bedrooms and falls back to title-cased locality slugs', () => {
    const chips = buildFilterChips({
      filters: { locality: 'worli-sea-face', bedrooms: 4 },
      searchParams: new URLSearchParams('locality=worli-sea-face&bedrooms=4'),
      basePath: '/buy/',
      localityNames: NAMES,
    });
    expect(chips.map((c) => c.label)).toEqual(['Worli Sea Face', '4+ BHK']);
  });

  it('skips locked filters and params that failed validation', () => {
    const chips = buildFilterChips({
      filters: { category: 'commercial' },
      searchParams: new URLSearchParams('category=commercial&furnishing=bogus'),
      basePath: '/commercial/',
      localityNames: NAMES,
      lockedKeys: ['category'],
    });
    expect(chips).toEqual([]);
  });
});

describe('buildClearFiltersHref', () => {
  it('keeps sort but drops filters and page', () => {
    expect(buildClearFiltersHref('/buy/', new URLSearchParams('locality=thane&sort=price_desc&page=2'))).toBe(
      '/buy/?sort=price_desc',
    );
    expect(buildClearFiltersHref('/buy/', new URLSearchParams('locality=thane'))).toBe('/buy/');
  });
});

describe('requirement prefill', () => {
  it('carries only filter params into the requirement link', () => {
    expect(buildRequirementHref({ locality: 'thane', bedrooms: 2, sort: 'latest', page: 2 })).toBe(
      '/property-requirement/?locality=thane&bedrooms=2',
    );
    expect(buildRequirementHref({ page: 1, sort: 'latest' })).toBe('/property-requirement/');
  });

  it('writes a readable brief', () => {
    expect(
      buildRequirementMessage(
        { locality: 'new-thane', bedrooms: 3, listing_type: 'resale', min_price: 20000000, max_price: 30000000 },
        NAMES,
      ),
    ).toBe(
      'I am looking for a 3 BHK resale property in New Thane, budget ₹2 Cr – ₹3 Cr. I could not find a matching listing on the website.',
    );
    expect(buildRequirementMessage({ category: 'commercial', max_price: 50000000 }, NAMES)).toBe(
      'I am looking for a commercial property in Mumbai’s Central Suburbs & Thane, budget up to ₹5 Cr. I could not find a matching listing on the website.',
    );
    expect(buildRequirementMessage({ page: 1, sort: 'latest' }, NAMES)).toBe('');
  });
});
