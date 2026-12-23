import type {
  AvailabilityStatus,
  FurnishingStatus,
  LeadStatus,
  LeadType,
  ListingType,
  PossessionStatus,
  PriceVisibility,
  ProjectStatus,
  PropertyCategory,
} from '@/types/database';

/**
 * Format an INR amount into readable Indian real estate notation (Crore / Lakh).
 */
export function formatInrPrice(
  price: number | null | undefined,
  visibility: PriceVisibility = 'exact',
): string {
  if (visibility === 'contact_for_price' || price === null || price === undefined || !Number.isFinite(price)) {
    return 'Contact for Price';
  }
  const prefix = visibility === 'starting_from' ? 'From ' : '';
  if (price >= 10000000) {
    const cr = price / 10000000;
    const formatted = Number.isInteger(cr) ? cr.toFixed(0) : cr.toFixed(2).replace(/\.?0+$/, '');
    return `${prefix}₹${formatted} Cr`;
  }
  if (price >= 100000) {
    const lakh = price / 100000;
    const formatted = Number.isInteger(lakh) ? lakh.toFixed(0) : lakh.toFixed(2).replace(/\.?0+$/, '');
    return `${prefix}₹${formatted} Lakh`;
  }
  return `${prefix}₹${Math.round(price).toLocaleString('en-IN')}`;
}

export function formatArea(sqft: number | null | undefined): string {
  if (sqft === null || sqft === undefined || !Number.isFinite(sqft)) return 'Not specified';
  return `${Math.round(sqft).toLocaleString('en-IN')} sq ft`;
}

export function formatBhk(bedrooms: number | null | undefined, category?: PropertyCategory): string {
  if (category === 'commercial') return 'Commercial';
  if (bedrooms === null || bedrooms === undefined) return 'Configuration on request';
  if (bedrooms === 0) return 'Studio / 1 RK';
  const formatted = Number.isInteger(bedrooms) ? String(bedrooms) : bedrooms.toFixed(1);
  return `${formatted} BHK`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

/**
 * Generates clean, SEO-safe URL slugs. Optionally appends a short suffix for collision safety.
 */
export function slugify(input: string, suffix?: string): string {
  const base = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  const safeBase = base || 'listing';
  if (!suffix) return safeBase;
  const cleanSuffix = suffix.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 8);
  return cleanSuffix ? `${safeBase}-${cleanSuffix}` : safeBase;
}

export const LISTING_TYPE_LABELS: Record<ListingType, string> = {
  builder_project: 'Builder Project',
  new_launch: 'New Launch',
  resale: 'Resale',
  under_construction: 'Under Construction',
  ready_to_move: 'Ready to Move',
};

export const POSSESSION_STATUS_LABELS: Record<PossessionStatus, string> = {
  ready_to_move: 'Ready to Move',
  under_construction: 'Under Construction',
  new_launch: 'New Launch',
};

export const FURNISHING_LABELS: Record<FurnishingStatus, string> = {
  unfurnished: 'Unfurnished',
  semi_furnished: 'Semi-Furnished',
  fully_furnished: 'Fully Furnished',
};

export const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  available: 'Available',
  under_offer: 'Under Offer',
  sold: 'Sold',
  unavailable: 'Unavailable',
};

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  new_launch: 'New Launch',
  under_construction: 'Under Construction',
  ready_to_move: 'Ready to Move',
  completed: 'Completed',
};

export const LEAD_TYPE_LABELS: Record<LeadType, string> = {
  buyer: 'Buyer Enquiry',
  seller: 'Seller Enquiry',
  nri: 'NRI Enquiry',
  site_visit: 'Site Visit',
  requirement: 'Requirement',
  general: 'General Contact',
  builder: 'Builder / Developer',
};

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  qualified: 'Qualified',
  site_visit_scheduled: 'Visit Scheduled',
  negotiation: 'Negotiation',
  closed_won: 'Closed Won',
  closed_lost: 'Closed Lost',
  spam: 'Spam',
};
