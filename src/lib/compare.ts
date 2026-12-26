import { formatArea, formatBhk, formatInrPrice } from '@/lib/format';
import type { PriceVisibility, PropertyCategory } from '@/types/database';

export const SHORTLIST_STORAGE_KEY = 'cm_shortlist_v1';
export const SHORTLIST_CHANGED_EVENT = 'cm:shortlist-changed';
export const MAX_SHORTLIST_ITEMS = 4;

export interface ShortlistItem {
  id: string;
  slug: string;
  referenceCode: string;
  title: string;
  locality: string;
  listingTypeLabel: string;
  price: number | null;
  priceVisibility: PriceVisibility;
  carpetArea: number | null;
  bedrooms: number | null;
  propertyCategory: PropertyCategory;
  possessionLabel: string;
  furnishingLabel: string;
  parking: string | null;
  reraVerified: boolean;
  reraNumber: string | null;
  imageUrl: string | null;
  url: string;
}

const VALID_PRICE_VISIBILITIES = new Set<PriceVisibility>([
  'exact',
  'starting_from',
  'contact_for_price',
]);

const VALID_PROPERTY_CATEGORIES = new Set<PropertyCategory>(['residential', 'commercial']);

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isNullableFiniteNumber(value: unknown): value is number | null {
  return value === null || (typeof value === 'number' && Number.isFinite(value));
}

export function isValidShortlistItem(value: unknown): value is ShortlistItem {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const record = value as Record<string, unknown>;

  return (
    isNonEmptyString(record.id) &&
    isNonEmptyString(record.slug) &&
    isNonEmptyString(record.referenceCode) &&
    isNonEmptyString(record.title) &&
    typeof record.locality === 'string' &&
    typeof record.listingTypeLabel === 'string' &&
    isNullableFiniteNumber(record.price) &&
    typeof record.priceVisibility === 'string' &&
    VALID_PRICE_VISIBILITIES.has(record.priceVisibility as PriceVisibility) &&
    isNullableFiniteNumber(record.carpetArea) &&
    isNullableFiniteNumber(record.bedrooms) &&
    typeof record.propertyCategory === 'string' &&
    VALID_PROPERTY_CATEGORIES.has(record.propertyCategory as PropertyCategory) &&
    typeof record.possessionLabel === 'string' &&
    typeof record.furnishingLabel === 'string' &&
    isNullableString(record.parking) &&
    typeof record.reraVerified === 'boolean' &&
    isNullableString(record.reraNumber) &&
    isNullableString(record.imageUrl) &&
    typeof record.url === 'string'
  );
}

/**
 * Parse and validate persisted shortlist JSON, discarding malformed or duplicate entries
 * and capping to MAX_SHORTLIST_ITEMS.
 */
export function parseShortlistJson(raw: string | null | undefined): ShortlistItem[] {
  if (!raw || typeof raw !== 'string' || raw.trim() === '') {
    return [];
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) {
    return [];
  }

  const seenIds = new Set<string>();
  const items: ShortlistItem[] = [];

  for (const entry of parsed) {
    if (!isValidShortlistItem(entry) || seenIds.has(entry.id)) {
      continue;
    }
    seenIds.add(entry.id);
    items.push(entry);
    if (items.length >= MAX_SHORTLIST_ITEMS) {
      break;
    }
  }

  return items;
}

/**
 * Add a property to the shortlist while enforcing uniqueness and the max-4 item cap.
 */
export function addToShortlist(
  items: ShortlistItem[],
  candidate: ShortlistItem,
): { items: ShortlistItem[]; status: 'added' | 'exists' | 'limit_reached' } {
  if (items.some((item) => item.id === candidate.id)) {
    return { items: [...items], status: 'exists' };
  }
  if (items.length >= MAX_SHORTLIST_ITEMS) {
    return { items: [...items], status: 'limit_reached' };
  }
  return { items: [...items, candidate], status: 'added' };
}

/**
 * Remove a property from the shortlist by ID.
 */
export function removeFromShortlist(items: ShortlistItem[], id: string): ShortlistItem[] {
  return items.filter((item) => item.id !== id);
}

/**
 * Toggle a property in or out of the shortlist, reporting active state and cap status.
 */
export function toggleShortlist(
  items: ShortlistItem[],
  candidate: ShortlistItem,
): { items: ShortlistItem[]; active: boolean; limitReached: boolean } {
  if (items.some((item) => item.id === candidate.id)) {
    return {
      items: removeFromShortlist(items, candidate.id),
      active: false,
      limitReached: false,
    };
  }

  const result = addToShortlist(items, candidate);
  if (result.status === 'limit_reached') {
    return {
      items: result.items,
      active: false,
      limitReached: true,
    };
  }

  return {
    items: result.items,
    active: true,
    limitReached: false,
  };
}

/**
 * Compute rounded INR price per sq ft on carpet area when pricing is public and area is positive.
 */
export function computeCarpetPricePerSqft(
  price: number | null,
  visibility: PriceVisibility,
  carpetArea: number | null,
): number | null {
  if (visibility === 'contact_for_price') {
    return null;
  }
  if (price === null || !Number.isFinite(price) || price <= 0) {
    return null;
  }
  if (carpetArea === null || !Number.isFinite(carpetArea) || carpetArea <= 0) {
    return null;
  }
  return Math.round(price / carpetArea);
}

/**
 * Build a WhatsApp enquiry message summarizing the shortlisted properties without hardcoded numbers.
 */
export function buildShortlistWhatsAppMessage(items: ShortlistItem[]): string {
  if (items.length === 0) {
    return 'Hello, I would like assistance shortlisting properties in Mumbai’s Central Suburbs & Thane.';
  }

  const lines = items.map((item, index) => {
    const config = formatBhk(item.bedrooms, item.propertyCategory);
    const area = item.carpetArea !== null ? formatArea(item.carpetArea) : null;
    const price = formatInrPrice(item.price, item.priceVisibility);
    const summary = [config, area, price].filter(Boolean).join(' · ');
    return `${index + 1}. ${item.title} (${item.referenceCode}) — ${item.locality} | ${summary}`;
  });

  return [
    'Hello, I have shortlisted these Mumbai & Thane properties for comparison:',
    ...lines,
    'Please share availability, floor plans, and site visit slots.',
  ].join('\n');
}

/**
 * Read shortlisted properties safely from browser localStorage.
 */
export function readShortlistStorage(): ShortlistItem[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    return parseShortlistJson(window.localStorage.getItem(SHORTLIST_STORAGE_KEY));
  } catch {
    return [];
  }
}

/**
 * Persist shortlisted properties safely to browser localStorage and notify listeners.
 */
export function writeShortlistStorage(items: ShortlistItem[]): ShortlistItem[] {
  const normalized = items.slice(0, MAX_SHORTLIST_ITEMS);
  if (typeof window === 'undefined') {
    return normalized;
  }
  try {
    window.localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(normalized));
    window.dispatchEvent(
      new window.CustomEvent(SHORTLIST_CHANGED_EVENT, {
        detail: { items: normalized },
      }),
    );
  } catch {
    // Ignore storage quota or restricted storage errors in private browsing.
  }
  return normalized;
}
