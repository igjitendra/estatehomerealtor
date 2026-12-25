import { isValidShortlistItem, type ShortlistItem } from '@/lib/compare';

/** Functional (not analytics) storage: stays on the visitor's device, never sent to the server. */
export const RECENTLY_VIEWED_STORAGE_KEY = 'cm_recently_viewed_v1';
export const MAX_RECENTLY_VIEWED = 6;

export type RecentlyViewedItem = ShortlistItem;

/** Parse stored JSON, dropping malformed or duplicate entries, newest first, capped. */
export function parseRecentlyViewedJson(raw: string | null | undefined): RecentlyViewedItem[] {
  if (!raw || raw.trim() === '') return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];

  const seen = new Set<string>();
  const items: RecentlyViewedItem[] = [];
  for (const entry of parsed) {
    if (!isValidShortlistItem(entry) || seen.has(entry.id)) continue;
    // Only same-site property paths may be rendered as links.
    if (!entry.url.startsWith('/property/')) continue;
    seen.add(entry.id);
    items.push(entry);
    if (items.length >= MAX_RECENTLY_VIEWED) break;
  }
  return items;
}

/** Move the viewed listing to the front of the list. */
export function recordRecentlyViewed(
  items: readonly RecentlyViewedItem[],
  viewed: RecentlyViewedItem,
): RecentlyViewedItem[] {
  return [viewed, ...items.filter((item) => item.id !== viewed.id)].slice(0, MAX_RECENTLY_VIEWED);
}

/** Items to display, excluding the listing currently open. */
export function selectRecentlyViewed(
  items: readonly RecentlyViewedItem[],
  excludeId?: string | null,
): RecentlyViewedItem[] {
  return excludeId ? items.filter((item) => item.id !== excludeId) : [...items];
}

export function readRecentlyViewedStorage(): RecentlyViewedItem[] {
  if (typeof window === 'undefined') return [];
  try {
    return parseRecentlyViewedJson(window.localStorage.getItem(RECENTLY_VIEWED_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function writeRecentlyViewedStorage(items: readonly RecentlyViewedItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      RECENTLY_VIEWED_STORAGE_KEY,
      JSON.stringify(items.slice(0, MAX_RECENTLY_VIEWED)),
    );
  } catch {
    // Private browsing / quota: silently skip.
  }
}
