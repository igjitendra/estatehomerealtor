import { afterEach, describe, expect, it } from 'vitest';
import {
  MAX_SHORTLIST_ITEMS,
  SHORTLIST_CHANGED_EVENT,
  SHORTLIST_STORAGE_KEY,
  addToShortlist,
  buildShortlistWhatsAppMessage,
  computeCarpetPricePerSqft,
  parseShortlistJson,
  readShortlistStorage,
  removeFromShortlist,
  toggleShortlist,
  writeShortlistStorage,
  type ShortlistItem,
} from '@/lib/compare';

function makeItem(index: number, overrides: Partial<ShortlistItem> = {}): ShortlistItem {
  return {
    id: `prop-${index}`,
    slug: `luxury-residence-${index}`,
    referenceCode: `CM-10${index}`,
    title: `Lake-View Residence ${index}`,
    locality: index % 2 === 0 ? 'Mulund' : 'Thane',
    listingTypeLabel: 'Resale',
    price: 32500000 + index * 1000000,
    priceVisibility: 'exact',
    carpetArea: 1250 + index * 50,
    bedrooms: 3,
    propertyCategory: 'residential',
    possessionLabel: 'Ready to Move',
    furnishingLabel: 'Semi-Furnished',
    parking: '2 Covered',
    reraVerified: true,
    reraNumber: `P5190000123${index}`,
    imageUrl: `https://example.com/prop-${index}.jpg`,
    url: `/property/luxury-residence-${index}/`,
    ...overrides,
  };
}

describe('shortlist constants', () => {
  it('defines expected storage key and max shortlist limit', () => {
    expect(SHORTLIST_STORAGE_KEY).toBe('cm_shortlist_v1');
    expect(MAX_SHORTLIST_ITEMS).toBe(4);
  });
});

describe('parseShortlistJson', () => {
  it('returns empty array for null, undefined, empty string, invalid JSON, and non-array JSON', () => {
    expect(parseShortlistJson(null)).toEqual([]);
    expect(parseShortlistJson(undefined)).toEqual([]);
    expect(parseShortlistJson('')).toEqual([]);
    expect(parseShortlistJson('   ')).toEqual([]);
    expect(parseShortlistJson('{bad')).toEqual([]);
    expect(parseShortlistJson('{"id":"prop-1"}')).toEqual([]);
    expect(parseShortlistJson('123')).toEqual([]);
    expect(parseShortlistJson('"hello"')).toEqual([]);
  });

  it('filters out malformed items, deduplicates by id, and slices to max 4 items', () => {
    const valid1 = makeItem(1);
    const valid2 = makeItem(2);
    const valid3 = makeItem(3);
    const valid4 = makeItem(4);
    const valid5 = makeItem(5);

    const payload = [
      null,
      'not-an-object',
      {},
      { id: 123, title: 'Numeric ID' },
      { id: 'broken-1', slug: 'broken-1', title: 'Missing required fields' },
      { ...valid1, priceVisibility: 'invalid_visibility' },
      { ...valid1, propertyCategory: 'industrial' },
      valid1,
      { ...valid1, title: 'Duplicate ID should be ignored' },
      valid2,
      valid3,
      valid4,
      valid5,
    ];

    const parsed = parseShortlistJson(JSON.stringify(payload));
    expect(parsed).toHaveLength(4);
    expect(parsed.map((item) => item.id)).toEqual(['prop-1', 'prop-2', 'prop-3', 'prop-4']);
    expect(parsed[0]?.title).toBe(valid1.title);
  });
});

describe('addToShortlist, removeFromShortlist, and toggleShortlist', () => {
  it('adds unique items up to 4 and refuses a 5th item cleanly', () => {
    let list: ShortlistItem[] = [];

    for (let i = 1; i <= 4; i += 1) {
      const res = toggleShortlist(list, makeItem(i));
      expect(res.active).toBe(true);
      expect(res.limitReached).toBe(false);
      expect(res.items).toHaveLength(i);
      list = res.items;
    }

    const fifth = toggleShortlist(list, makeItem(5));
    expect(fifth.active).toBe(false);
    expect(fifth.limitReached).toBe(true);
    expect(fifth.items).toHaveLength(4);
    expect(fifth.items.map((item) => item.id)).toEqual(['prop-1', 'prop-2', 'prop-3', 'prop-4']);
  });

  it('removes an already-saved item on toggle and via removeFromShortlist', () => {
    const initial = [makeItem(1), makeItem(2), makeItem(3)];
    const toggledOff = toggleShortlist(initial, makeItem(2));

    expect(toggledOff.active).toBe(false);
    expect(toggledOff.limitReached).toBe(false);
    expect(toggledOff.items.map((item) => item.id)).toEqual(['prop-1', 'prop-3']);

    const afterRemove = removeFromShortlist(toggledOff.items, 'prop-1');
    expect(afterRemove.map((item) => item.id)).toEqual(['prop-3']);

    const missingRemove = removeFromShortlist(afterRemove, 'non-existent');
    expect(missingRemove.map((item) => item.id)).toEqual(['prop-3']);
  });

  it('reports exists status when adding duplicate without mutating input array', () => {
    const initial = [makeItem(1), makeItem(2)];
    const duplicateRes = addToShortlist(initial, makeItem(1, { title: 'Changed' }));
    expect(duplicateRes.status).toBe('exists');
    expect(duplicateRes.items).toHaveLength(2);
    expect(initial).toHaveLength(2);

    const full = [makeItem(1), makeItem(2), makeItem(3), makeItem(4)];
    const overflowRes = addToShortlist(full, makeItem(5));
    expect(overflowRes.status).toBe('limit_reached');
    expect(overflowRes.items).toHaveLength(4);
  });
});

describe('computeCarpetPricePerSqft', () => {
  it('returns rounded price per sq ft for exact and starting_from visibilities', () => {
    expect(computeCarpetPricePerSqft(32500000, 'exact', 1000)).toBe(32500);
    expect(computeCarpetPricePerSqft(30000000, 'starting_from', 1100)).toBe(
      Math.round(30000000 / 1100),
    );
  });

  it('returns null for contact_for_price, null price, or non-positive carpet area', () => {
    expect(computeCarpetPricePerSqft(32500000, 'contact_for_price', 1000)).toBeNull();
    expect(computeCarpetPricePerSqft(null, 'exact', 1000)).toBeNull();
    expect(computeCarpetPricePerSqft(Number.NaN, 'exact', 1000)).toBeNull();
    expect(computeCarpetPricePerSqft(32500000, 'exact', null)).toBeNull();
    expect(computeCarpetPricePerSqft(32500000, 'exact', 0)).toBeNull();
    expect(computeCarpetPricePerSqft(32500000, 'exact', -450)).toBeNull();
    expect(computeCarpetPricePerSqft(32500000, 'exact', Number.NaN)).toBeNull();
  });
});

describe('buildShortlistWhatsAppMessage', () => {
  it('includes each shortlisted item referenceCode, title, and locality without hardcoded phone numbers', () => {
    const items = [
      makeItem(1, {
        referenceCode: 'CM-PRL-101',
        title: 'Crescent Bay 3 BHK',
        locality: 'Thane',
        price: 45000000,
        carpetArea: 1450,
      }),
      makeItem(2, {
        referenceCode: 'CM-WDL-202',
        title: 'Dosti Eastern Bay',
        locality: 'Mulund',
        price: null,
        priceVisibility: 'contact_for_price',
        carpetArea: 1120,
      }),
    ];

    const message = buildShortlistWhatsAppMessage(items);

    expect(message).toContain('CM-PRL-101');
    expect(message).toContain('Crescent Bay 3 BHK');
    expect(message).toContain('Thane');
    expect(message).toContain('CM-WDL-202');
    expect(message).toContain('Dosti Eastern Bay');
    expect(message).toContain('Mulund');
    expect(message).toContain('₹4.5 Cr');
    expect(message).toContain('Contact for Price');
    expect(message).not.toMatch(/wa\.me|\+91|\b\d{10,}\b/);
  });

  it('returns a safe non-empty fallback message for an empty shortlist', () => {
    const message = buildShortlistWhatsAppMessage([]);
    expect(message.length).toBeGreaterThan(10);
    expect(message).not.toMatch(/wa\.me|\+91|\b\d{10,}\b/);
  });
});

describe('readShortlistStorage and writeShortlistStorage', () => {
  const originalWindow = (globalThis as { window?: unknown }).window;

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('degrades safely during SSR when window is undefined', () => {
    delete (globalThis as { window?: unknown }).window;
    expect(readShortlistStorage()).toEqual([]);
    const result = writeShortlistStorage([makeItem(1), makeItem(2), makeItem(3), makeItem(4), makeItem(5)]);
    expect(result).toHaveLength(4);
  });

  it('reads, writes, caps, and dispatches cm:shortlist-changed via window globals', () => {
    const store = new Map<string, string>();
    const dispatched: Array<{ type: string; detail: unknown }> = [];

    class MockCustomEvent {
      type: string;
      detail: unknown;
      constructor(type: string, init?: { detail?: unknown }) {
        this.type = type;
        this.detail = init?.detail;
      }
    }

    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value);
        },
      },
      CustomEvent: MockCustomEvent,
      dispatchEvent: (event: { type: string; detail: unknown }) => {
        dispatched.push(event);
        return true;
      },
    };

    const items = [makeItem(1), makeItem(2)];
    const persisted = writeShortlistStorage(items);
    expect(persisted).toHaveLength(2);
    expect(readShortlistStorage().map((item) => item.id)).toEqual(['prop-1', 'prop-2']);
    expect(dispatched).toHaveLength(1);
    expect(dispatched[0]?.type).toBe(SHORTLIST_CHANGED_EVENT);
  });

  it('catches storage errors gracefully', () => {
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: () => {
          throw new Error('SecurityError');
        },
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
      },
      CustomEvent: class {},
      dispatchEvent: () => true,
    };

    expect(readShortlistStorage()).toEqual([]);
    expect(writeShortlistStorage([makeItem(1)])).toHaveLength(1);
  });
});
