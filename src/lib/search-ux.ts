import {
  FURNISHING_LABELS,
  formatBhk,
  formatInrPrice,
  LISTING_TYPE_LABELS,
  POSSESSION_STATUS_LABELS,
} from '@/lib/format';
import type { PropertySearchFilters } from '@/types/database';

/** URL parameters that narrow results (sort and page are not filters). */
export const FILTER_PARAM_KEYS = [
  'locality',
  'category',
  'listing_type',
  'bedrooms',
  'min_price',
  'max_price',
  'min_area',
  'max_area',
  'possession',
  'furnishing',
] as const;

export type FilterParamKey = (typeof FILTER_PARAM_KEYS)[number];

export interface FilterChip {
  key: FilterParamKey;
  label: string;
  removeHref: string;
}

function titleCaseSlug(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function localityLabel(slug: string, localityNames: Record<string, string>): string {
  return localityNames[slug] ?? titleCaseSlug(slug);
}

function bedroomsLabel(bedrooms: number): string {
  return bedrooms >= 4 ? '4+ BHK' : formatBhk(bedrooms);
}

function hrefWithout(basePath: string, params: URLSearchParams, keys: readonly string[]): string {
  const next = new URLSearchParams(params);
  for (const key of keys) next.delete(key);
  next.delete('page');
  const qs = next.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function chipLabel(
  key: FilterParamKey,
  filters: PropertySearchFilters,
  localityNames: Record<string, string>,
): string | null {
  switch (key) {
    case 'locality':
      return filters.locality ? localityLabel(filters.locality, localityNames) : null;
    case 'category':
      return filters.category === 'commercial'
        ? 'Commercial'
        : filters.category === 'residential'
          ? 'Residential'
          : null;
    case 'listing_type':
      return filters.listing_type ? LISTING_TYPE_LABELS[filters.listing_type] : null;
    case 'bedrooms':
      return typeof filters.bedrooms === 'number' ? bedroomsLabel(filters.bedrooms) : null;
    case 'min_price':
      return typeof filters.min_price === 'number' ? `Min ${formatInrPrice(filters.min_price)}` : null;
    case 'max_price':
      return typeof filters.max_price === 'number' ? `Max ${formatInrPrice(filters.max_price)}` : null;
    case 'min_area':
      return typeof filters.min_area === 'number'
        ? `Min ${Math.round(filters.min_area).toLocaleString('en-IN')} sq ft`
        : null;
    case 'max_area':
      return typeof filters.max_area === 'number'
        ? `Max ${Math.round(filters.max_area).toLocaleString('en-IN')} sq ft`
        : null;
    case 'possession':
      return filters.possession ? POSSESSION_STATUS_LABELS[filters.possession] : null;
    case 'furnishing':
      return filters.furnishing ? FURNISHING_LABELS[filters.furnishing] : null;
  }
}

/**
 * Build removable chips for filters the visitor chose. Filters locked by the page itself
 * (e.g. /commercial/ locks category) are not shown because they cannot be removed.
 */
export function buildFilterChips(options: {
  filters: PropertySearchFilters;
  searchParams: URLSearchParams;
  basePath: string;
  localityNames: Record<string, string>;
  lockedKeys?: readonly string[];
}): FilterChip[] {
  const { filters, searchParams, basePath, localityNames, lockedKeys = [] } = options;
  const chips: FilterChip[] = [];
  for (const key of FILTER_PARAM_KEYS) {
    if (lockedKeys.includes(key) || !searchParams.has(key)) continue;
    const label = chipLabel(key, filters, localityNames);
    if (!label) continue;
    chips.push({ key, label, removeHref: hrefWithout(basePath, searchParams, [key]) });
  }
  return chips;
}

/** Remove every filter while keeping the visitor's sort order. */
export function buildClearFiltersHref(basePath: string, searchParams: URLSearchParams): string {
  return hrefWithout(basePath, searchParams, FILTER_PARAM_KEYS);
}

/** Link to the requirement form carrying the current search so the visitor need not retype it. */
export function buildRequirementHref(filters: PropertySearchFilters): string {
  const params = new URLSearchParams();
  for (const key of FILTER_PARAM_KEYS) {
    const value = filters[key];
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `/property-requirement/?${qs}` : '/property-requirement/';
}

/** Plain-English requirement brief built from search filters, for prefilling the message box. */
export function buildRequirementMessage(
  filters: PropertySearchFilters,
  localityNames: Record<string, string>,
): string {
  const hasAny = FILTER_PARAM_KEYS.some((key) => filters[key] !== undefined);
  if (!hasAny) return '';

  const what: string[] = [];
  if (typeof filters.bedrooms === 'number' && filters.category !== 'commercial') {
    what.push(bedroomsLabel(filters.bedrooms));
  }
  if (filters.furnishing) what.push(FURNISHING_LABELS[filters.furnishing].toLowerCase());
  if (filters.listing_type) what.push(LISTING_TYPE_LABELS[filters.listing_type].toLowerCase());
  else if (filters.possession) what.push(POSSESSION_STATUS_LABELS[filters.possession].toLowerCase());
  what.push(filters.category === 'commercial' ? 'commercial property' : 'property');

  let sentence = `I am looking for a ${what.join(' ')}`;
  sentence += filters.locality
    ? ` in ${localityLabel(filters.locality, localityNames)}`
    : ' in Mumbai’s Central Suburbs & Thane';

  const hasMin = typeof filters.min_price === 'number';
  const hasMax = typeof filters.max_price === 'number';
  if (hasMin && hasMax) {
    sentence += `, budget ${formatInrPrice(filters.min_price)} – ${formatInrPrice(filters.max_price)}`;
  } else if (hasMax) {
    sentence += `, budget up to ${formatInrPrice(filters.max_price)}`;
  } else if (hasMin) {
    sentence += `, budget from ${formatInrPrice(filters.min_price)}`;
  }

  if (typeof filters.min_area === 'number') {
    sentence += `, minimum ${Math.round(filters.min_area).toLocaleString('en-IN')} sq ft carpet`;
  }

  return `${sentence}. I could not find a matching listing on the website.`;
}
