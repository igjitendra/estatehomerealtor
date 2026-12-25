import type { Property } from '@/types/database';

/** Candidates priced within ±25% of the current listing count as "same budget". */
export const SIMILAR_PRICE_BAND = 0.25;

type SimilarFields = Pick<
  Property,
  | 'id'
  | 'listing_type'
  | 'property_category'
  | 'bedrooms'
  | 'price'
  | 'price_visibility'
  | 'availability_status'
> & { locality?: { slug?: string | null } | null; locality_id?: string | null };

function hasPublicPrice(p: SimilarFields): p is SimilarFields & { price: number } {
  return (
    p.price_visibility !== 'contact_for_price' &&
    typeof p.price === 'number' &&
    Number.isFinite(p.price) &&
    p.price > 0
  );
}

function sameLocality(a: SimilarFields, b: SimilarFields): boolean {
  const aSlug = a.locality?.slug;
  const bSlug = b.locality?.slug;
  if (aSlug && bSlug) return aSlug === bSlug;
  return Boolean(a.locality_id && a.locality_id === b.locality_id);
}

/**
 * Score how similar a candidate is to the current listing. Returns null when the candidate
 * must never be shown (same listing, different category, sold or unavailable).
 */
export function scoreSimilarProperty(current: SimilarFields, candidate: SimilarFields): number | null {
  if (candidate.id === current.id) return null;
  if (candidate.property_category !== current.property_category) return null;
  if (candidate.availability_status === 'sold' || candidate.availability_status === 'unavailable') {
    return null;
  }

  let score = 0;
  if (sameLocality(current, candidate)) score += 4;
  if (candidate.listing_type === current.listing_type) score += 2;

  if (typeof current.bedrooms === 'number' && typeof candidate.bedrooms === 'number') {
    const diff = Math.abs(current.bedrooms - candidate.bedrooms);
    if (diff === 0) score += 2;
    else if (diff === 1) score += 1;
  }

  if (hasPublicPrice(current) && hasPublicPrice(candidate)) {
    const ratio = Math.abs(candidate.price - current.price) / current.price;
    if (ratio <= SIMILAR_PRICE_BAND) score += 3;
  }

  if (candidate.availability_status === 'under_offer') score -= 1;
  return score;
}

/**
 * Rank candidate listings by similarity, de-duplicated, keeping input order (latest first)
 * as the tie-breaker.
 */
export function rankSimilarProperties<T extends SimilarFields>(
  current: SimilarFields,
  candidates: readonly T[],
  limit = 3,
): T[] {
  const seen = new Set<string>();
  const scored: { item: T; score: number; index: number }[] = [];

  candidates.forEach((item, index) => {
    if (seen.has(item.id)) return;
    seen.add(item.id);
    const score = scoreSimilarProperty(current, item);
    if (score === null) return;
    scored.push({ item, score, index });
  });

  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.slice(0, Math.max(0, limit)).map((s) => s.item);
}
