/**
 * Google reviews shown on the homepage, copied word-for-word from the agency's Google Business Profile.
 *
 * Rules:
 * - Add only real reviews that are publicly visible on Google, with the reviewer's consent to show their first name.
 * - Never edit, combine or invent reviews; never add star ratings that are not on Google.
 * - No review/aggregateRating schema is emitted for these (self-serving reviews are not eligible).
 * The homepage section stays hidden while this list is empty.
 */
export interface Testimonial {
  /** Reviewer's first name (or initials) exactly as shown on Google. */
  name: string;
  /** Review text exactly as written on Google. */
  quote: string;
  /** Optional area the reviewer bought in, only if they stated it. */
  area?: string;
}

export const GOOGLE_REVIEWS: Testimonial[] = [];

/** Public Google Business Profile link ("Read all reviews on Google"). Leave empty until confirmed. */
export const GOOGLE_BUSINESS_PROFILE_URL = '';
