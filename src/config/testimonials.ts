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
  /** Star rating exactly as shown on Google (1-5). */
  rating?: 1 | 2 | 3 | 4 | 5;
}

/** Google Maps place ID of the agency's public Business Profile (Mulund East). */
const GOOGLE_PLACE_ID = 'ChIJqZcrMpYeXKoRRvLlRemap9I';

/** Copied from the public Google Maps listing on 26 Dec 2026 (all three public reviews). */
export const GOOGLE_REVIEWS: Testimonial[] = [
  {
    name: 'Aditya',
    quote:
      'Very responsive team. They answered every query patiently and helped us get a better deal from the developer.',
    rating: 5,
  },
  {
    name: 'Abhishek',
    quote:
      'A big thank you to Vikas ji and the entire EHR Team. They were available at every stage and made sure all concerns were addressed before booking',
    rating: 5,
  },
  {
    name: 'Anurag',
    quote: 'Very knowledgeable team with excellent understanding of Mumbai real estate.',
    rating: 5,
  },
];

/** Public Google Business Profile link ("Read all reviews on Google"). */
export const GOOGLE_BUSINESS_PROFILE_URL = `https://www.google.com/maps/place/?q=place_id:${GOOGLE_PLACE_ID}`;

/** Google's own "write a review" link for the same profile. */
export const GOOGLE_WRITE_REVIEW_URL = `https://search.google.com/local/writereview?placeid=${GOOGLE_PLACE_ID}`;
