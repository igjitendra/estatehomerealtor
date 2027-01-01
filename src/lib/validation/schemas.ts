import { z } from 'zod';
import { parseSafeVideoEmbed } from '@/lib/video';
import type { LeadStatus, PropertySearchFilters } from '@/types/database';

// Shared primitives
const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined));

const optionalNumber = (min = 0, max = 1_000_000_000_000) =>
  z.preprocess(
    (val) => {
      if (val === '' || val === null || val === undefined) return undefined;
      const n = Number(val);
      return Number.isFinite(n) ? n : val;
    },
    z.number().min(min).max(max).optional(),
  );

const phoneSchema = z
  .string()
  .trim()
  .min(7, 'Please enter a valid phone number.')
  .max(24, 'Phone number is too long.')
  .regex(/^[+\d][\d\s\-()]{6,23}$/, 'Enter digits with optional country code (e.g. +91 98200 00000).');

const optionalEmail = z
  .string()
  .trim()
  .max(160)
  .optional()
  .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Please enter a valid email address.')
  .transform((v) => (v && v.length > 0 ? v : undefined));

const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only.');

const consentSchema = z.preprocess(
  (v) => v === true || v === 'true' || v === 'on' || v === '1',
  z.literal(true, {
    error: 'Please confirm your consent so our team can respond to your enquiry.',
  }),
);

// UTM / attribution fields
const utmFields = {
  source: optionalTrimmed(80),
  campaign: optionalTrimmed(120),
  utm_source: optionalTrimmed(120),
  utm_medium: optionalTrimmed(120),
  utm_campaign: optionalTrimmed(160),
  utm_content: optionalTrimmed(160),
  utm_term: optionalTrimmed(160),
  website: optionalTrimmed(200), // Honeypot — must stay empty
  turnstile_token: optionalTrimmed(2048),
};

// --- Public Lead Forms ---
export const buyerEnquirySchema = z.object({
  lead_type: z.enum(['buyer', 'requirement', 'general', 'builder']).default('buyer'),
  full_name: z.string().trim().min(2, 'Please enter your full name.').max(120),
  phone: phoneSchema,
  email: optionalEmail,
  preferred_locality: optionalTrimmed(100),
  budget_min: optionalNumber(0, 5_000_000_000),
  budget_max: optionalNumber(0, 5_000_000_000),
  property_type: optionalTrimmed(80),
  bhk: optionalTrimmed(40),
  property_id: z.string().uuid().optional().or(z.literal('').transform(() => undefined)),
  message: optionalTrimmed(2000),
  consent: consentSchema,
  ...utmFields,
});

export const sellerEnquirySchema = z.object({
  lead_type: z.literal('seller').default('seller'),
  full_name: z.string().trim().min(2, 'Please enter your full name.').max(120),
  phone: phoneSchema,
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  preferred_locality: z.string().trim().min(2, 'Please select or enter the property locality.').max(100),
  property_type: z.string().trim().min(2, 'Please select a property type.').max(80),
  bhk: optionalTrimmed(40),
  expected_selling_price: optionalNumber(100_000, 10_000_000_000),
  message: optionalTrimmed(2000),
  consent: consentSchema,
  ...utmFields,
});

export const nriEnquirySchema = z.object({
  lead_type: z.literal('nri').default('nri'),
  full_name: z.string().trim().min(2, 'Please enter your full name.').max(120),
  country_of_residence: z.string().trim().min(2, 'Please enter your country of residence.').max(100),
  phone: phoneSchema,
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  preferred_locality: optionalTrimmed(100),
  budget_min: optionalNumber(0, 5_000_000_000),
  budget_max: optionalNumber(0, 5_000_000_000),
  property_type: optionalTrimmed(80),
  bhk: optionalTrimmed(40),
  purchase_purpose: optionalTrimmed(100),
  message: optionalTrimmed(2000),
  consent: consentSchema,
  ...utmFields,
});

/** Website chat widget: the visitor gives only name + phone; answers arrive as a readable brief in `message`. */
export const chatEnquirySchema = z.object({
  channel: z.literal('chat'),
  lead_type: z.enum(['buyer', 'seller', 'nri', 'requirement', 'general']).default('general'),
  full_name: z.string().trim().min(2, 'Please enter your name.').max(120),
  phone: phoneSchema,
  email: optionalEmail,
  preferred_locality: optionalTrimmed(100),
  property_type: optionalTrimmed(80),
  bhk: optionalTrimmed(40),
  country_of_residence: optionalTrimmed(100),
  budget_min: optionalNumber(0, 5_000_000_000),
  budget_max: optionalNumber(0, 5_000_000_000),
  message: optionalTrimmed(2000),
  consent: consentSchema,
  ...utmFields,
});

export const siteVisitSchema = z.object({
  lead_type: z.literal('site_visit').default('site_visit'),
  full_name: z.string().trim().min(2, 'Please enter your full name.').max(120),
  phone: phoneSchema,
  email: optionalEmail,
  property_id: z.string().uuid('Please select a valid property.'),
  requested_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Please choose a valid date.'),
  requested_time: z.string().trim().min(2, 'Please choose a preferred time slot.').max(40),
  message: optionalTrimmed(1000),
  consent: consentSchema,
  ...utmFields,
});

// --- Property Search Query Params ---
export const propertySearchSchema = z.object({
  locality: optionalTrimmed(80),
  category: z.enum(['residential', 'commercial']).optional(),
  listing_type: z
    .enum(['builder_project', 'new_launch', 'resale', 'under_construction', 'ready_to_move'])
    .optional(),
  min_price: optionalNumber(0, 5_000_000_000),
  max_price: optionalNumber(0, 5_000_000_000),
  bedrooms: optionalNumber(0, 20),
  min_area: optionalNumber(0, 100_000),
  max_area: optionalNumber(0, 100_000),
  possession: z.enum(['ready_to_move', 'under_construction', 'new_launch']).optional(),
  furnishing: z.enum(['unfurnished', 'semi_furnished', 'fully_furnished']).optional(),
  sort: z.enum(['latest', 'price_asc', 'price_desc', 'area_desc']).default('latest'),
  page: z.preprocess((v) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= 1 && n <= 500 ? n : 1;
  }, z.number().int().min(1).max(500).default(1)),
});

// --- Admin Management Schemas ---
export const propertyUpsertSchema = z
  .object({
    title: z.string().trim().min(5, 'Title must be at least 5 characters.').max(180),
    slug: slugSchema.optional(),
    description: z.string().trim().max(10000).default(''),
    property_category: z.enum(['residential', 'commercial']),
    listing_type: z.enum([
      'builder_project',
      'new_launch',
      'resale',
      'under_construction',
      'ready_to_move',
    ]),
    locality_id: z.string().uuid('Please choose a valid locality.'),
    address: optionalTrimmed(300),
    address_public: z.boolean().default(false),
    price: optionalNumber(100_000, 10_000_000_000),
    price_visibility: z
      .enum(['exact', 'starting_from', 'contact_for_price'])
      .default('contact_for_price'),
    bedrooms: optionalNumber(0, 20),
    bathrooms: optionalNumber(0, 20),
    balconies: optionalNumber(0, 10),
    carpet_area: optionalNumber(50, 100_000),
    built_up_area: optionalNumber(50, 150_000),
    floor_number: optionalNumber(-3, 150),
    total_floors: optionalNumber(1, 150),
    parking: optionalTrimmed(80),
    furnishing_status: z
      .enum(['unfurnished', 'semi_furnished', 'fully_furnished'])
      .optional(),
    possession_status: z
      .enum(['ready_to_move', 'under_construction', 'new_launch'])
      .optional(),
    construction_status: optionalTrimmed(120),
    possession_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .or(z.literal('').transform(() => undefined)),
    builder_id: z.string().uuid().optional().or(z.literal('').transform(() => undefined)),
    rera_number: optionalTrimmed(80),
    rera_verified: z.boolean().default(false),
    connectivity_details: optionalTrimmed(2000),
    video_url: z
      .string()
      .trim()
      .max(500, 'Video URL is too long.')
      .optional()
      .refine(
        (v) => !v || parseSafeVideoEmbed(v) !== null,
        'Enter a valid HTTPS YouTube, Vimeo, or Cloudflare Stream video URL.',
      )
      .transform((v) => (v && v.length > 0 ? v : undefined)),
    featured: z.boolean().default(false),
    availability_status: z
      .enum(['available', 'under_offer', 'sold', 'unavailable'])
      .default('available'),
    publication_status: z.enum(['draft', 'published', 'archived']).default('draft'),
    seo_title: optionalTrimmed(120),
    seo_description: optionalTrimmed(260),
    canonical_url: z.string().trim().url().optional().or(z.literal('').transform(() => undefined)),
    robots_index: z.boolean().default(true),
    amenities: z.array(z.string().trim().min(2).max(80)).max(40).optional(),
    // Private seller fields stored in property_private_details
    seller_name: optionalTrimmed(120),
    seller_phone: optionalTrimmed(40),
    seller_email: optionalEmail,
    internal_notes: optionalTrimmed(2000),
  })
  .refine(
    (data) => data.price_visibility === 'contact_for_price' || typeof data.price === 'number',
    {
      message: 'Price is required when visibility is not set to "Contact for Price".',
      path: ['price'],
    },
  )
  .refine(
    (data) =>
      typeof data.floor_number !== 'number' ||
      typeof data.total_floors !== 'number' ||
      data.floor_number <= data.total_floors,
    {
      message: 'Floor number cannot exceed total floors.',
      path: ['floor_number'],
    },
  )
  .refine(
    (data) =>
      typeof data.built_up_area !== 'number' ||
      typeof data.carpet_area !== 'number' ||
      data.built_up_area >= data.carpet_area,
    {
      message: 'Built-up area must be greater than or equal to carpet area.',
      path: ['built_up_area'],
    },
  );

export type PropertyUpsertInput = z.infer<typeof propertyUpsertSchema>;

export function normalizeAmenities(amenities: string[] | undefined): string[] {
  if (!amenities || amenities.length === 0) return [];
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const item of amenities) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push(trimmed);
  }
  return normalized;
}

/**
 * Builds the `properties` PATCH update payload while protecting fields that the
 * `/admin/properties/` Edit form does not render.
 *
 * - Form-owned optional fields always write `?? null` so clearing them in the UI
 *   (where `|| undefined` drops the key during JSON serialization) clears them in DB.
 * - Non-form fields (`construction_status`, `possession_date`, `builder_id`,
 *   `connectivity_details`, `canonical_url`, `robots_index`) are only included when
 *   explicitly present as own properties on `rawBody`.
 */
export function buildPropertyPatchUpdate(
  rawBody: Record<string, unknown>,
  d: PropertyUpsertInput,
  existing: { published_at: string | null },
  nowIso: string = new Date().toISOString(),
) {
  const hasOwn = (key: string) => Object.prototype.hasOwnProperty.call(rawBody, key);
  const publishedAt =
    d.publication_status === 'published'
      ? (existing.published_at ?? nowIso)
      : null;

  return {
    title: d.title,
    ...(d.slug ? { slug: d.slug } : {}),
    description: d.description,
    property_category: d.property_category,
    listing_type: d.listing_type,
    locality_id: d.locality_id,
    address: d.address ?? null,
    address_public: d.address_public,
    price: d.price ?? null,
    price_visibility: d.price_visibility,
    bedrooms: d.bedrooms ?? null,
    bathrooms: d.bathrooms ?? null,
    balconies: d.balconies ?? null,
    carpet_area: d.carpet_area ?? null,
    built_up_area: d.built_up_area ?? null,
    floor_number: d.floor_number ?? null,
    total_floors: d.total_floors ?? null,
    parking: d.parking ?? null,
    furnishing_status: d.furnishing_status ?? null,
    possession_status: d.possession_status ?? null,
    ...(hasOwn('construction_status')
      ? { construction_status: d.construction_status ?? null }
      : {}),
    ...(hasOwn('possession_date')
      ? { possession_date: d.possession_date ?? null }
      : {}),
    ...(hasOwn('builder_id') ? { builder_id: d.builder_id ?? null } : {}),
    rera_number: d.rera_number ?? null,
    rera_verified: d.rera_verified,
    ...(hasOwn('connectivity_details')
      ? { connectivity_details: d.connectivity_details ?? null }
      : {}),
    video_url: d.video_url ?? null,
    featured: d.featured,
    availability_status: d.availability_status,
    publication_status: d.publication_status,
    seo_title: d.seo_title ?? null,
    seo_description: d.seo_description ?? null,
    ...(hasOwn('canonical_url') ? { canonical_url: d.canonical_url ?? null } : {}),
    ...(hasOwn('robots_index') ? { robots_index: d.robots_index } : {}),
    published_at: publishedAt,
  };
}

export const leadUpdateSchema = z.object({
  lead_status: z
    .enum([
      'new',
      'contacted',
      'qualified',
      'site_visit_scheduled',
      'negotiation',
      'closed_won',
      'closed_lost',
      'spam',
    ])
    .optional(),
  assigned_to: z.string().uuid().nullable().optional(),
  follow_up_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  internal_notes: z.string().trim().max(4000).nullable().optional(),
  note_to_log: optionalTrimmed(1000),
});

export function buildLeadUpdateFields(
  d: z.infer<typeof leadUpdateSchema>,
): Record<string, unknown> {
  const updateFields: Record<string, unknown> = {};
  if (d.lead_status !== undefined) updateFields.lead_status = d.lead_status;
  if (d.assigned_to !== undefined) updateFields.assigned_to = d.assigned_to;
  if (d.follow_up_date !== undefined) updateFields.follow_up_date = d.follow_up_date;
  if (d.internal_notes !== undefined) {
    updateFields.internal_notes = d.internal_notes === '' ? null : d.internal_notes;
  }
  return updateFields;
}

export interface ExistingLeadState {
  lead_status: LeadStatus;
  follow_up_date: string | null;
  assigned_to: string | null;
  internal_notes: string | null;
}

export interface LeadSideEffectsResult {
  statusChanged: boolean;
  shouldDispatchStatusWebhook: boolean;
  activityLog: {
    activity_type: 'status_change' | 'note' | 'update';
    description: string;
  } | null;
}

export function didLeadStatusChange(
  requestedStatus: LeadStatus | undefined,
  existingStatus: LeadStatus,
): boolean {
  return requestedStatus !== undefined && requestedStatus !== existingStatus;
}

export function resolveLeadSideEffects(
  d: z.infer<typeof leadUpdateSchema>,
  existing: ExistingLeadState,
): LeadSideEffectsResult {
  const statusChanged = didLeadStatusChange(d.lead_status, existing.lead_status);
  if (statusChanged && d.lead_status !== undefined) {
    return {
      statusChanged: true,
      shouldDispatchStatusWebhook: true,
      activityLog: {
        activity_type: 'status_change',
        description: d.note_to_log ?? `Status updated to ${d.lead_status}`,
      },
    };
  }

  if (d.note_to_log) {
    return {
      statusChanged: false,
      shouldDispatchStatusWebhook: false,
      activityLog: {
        activity_type: 'note',
        description: d.note_to_log,
      },
    };
  }

  const normalizedNotes = d.internal_notes === '' ? null : d.internal_notes;
  const notesChanged =
    d.internal_notes !== undefined && normalizedNotes !== existing.internal_notes;
  const followUpChanged =
    d.follow_up_date !== undefined && d.follow_up_date !== existing.follow_up_date;
  const assignedChanged =
    d.assigned_to !== undefined && d.assigned_to !== existing.assigned_to;

  const changedParts: string[] = [];
  if (assignedChanged) changedParts.push('assignment');
  if (followUpChanged) changedParts.push('follow-up date');
  if (notesChanged) changedParts.push('internal notes');

  if (changedParts.length > 0) {
    return {
      statusChanged: false,
      shouldDispatchStatusWebhook: false,
      activityLog: {
        activity_type: notesChanged && changedParts.length === 1 ? 'note' : 'update',
        description: `Lead details updated (${changedParts.join(', ')})`,
      },
    };
  }

  return {
    statusChanged: false,
    shouldDispatchStatusWebhook: false,
    activityLog: null,
  };
}

export const siteVisitUpdateSchema = z.object({
  visit_status: z.enum([
    'requested',
    'confirmed',
    'rescheduled',
    'completed',
    'cancelled',
    'no_show',
  ]),
  notes: z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined;
      if (v === null || v.length === 0) return null;
      return v;
    }),
});

export const projectUpsertSchema = z
  .object({
    builder_id: z.preprocess(
      (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
      z.string().uuid('Please choose a valid builder.').optional(),
    ),
    builder_name: z.preprocess(
      (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
      z
        .string()
        .trim()
        .min(2, 'Builder name must be at least 2 characters.')
        .max(140)
        .optional(),
    ),
    project_name: z.string().trim().min(2, 'Project name must be at least 2 characters.').max(160),
    locality_id: z.string().uuid('Please choose a valid locality.'),
    project_type: z.enum(['residential', 'commercial', 'mixed_use']).default('residential'),
    project_status: z
      .enum(['new_launch', 'under_construction', 'ready_to_move', 'completed'])
      .default('new_launch'),
    rera_number: optionalTrimmed(80),
    rera_verified: z.boolean().default(false),
    configurations: optionalTrimmed(160),
    starting_price: z.preprocess(
      (val) => {
        if (val === '' || val === null || val === undefined) return undefined;
        const n = Number(val);
        return Number.isFinite(n) ? n : val;
      },
      z.number().positive('Starting price must be greater than zero.').max(10_000_000_000).optional(),
    ),
    possession_date: z.preprocess(
      (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
      z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please enter a valid date (YYYY-MM-DD).').optional(),
    ),
    official_website_url: z.preprocess(
      (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
      z
        .string()
        .trim()
        .url('Please enter a valid official website URL.')
        .refine(
          (v) => /^https?:\/\//i.test(v),
          'Official website URL must start with http:// or https://.',
        )
        .optional(),
    ),
    qr_code_url: z.preprocess(
      (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
      z
        .string()
        .trim()
        .max(500)
        .refine(
          (v) => /^https:\/\//i.test(v) || /^\/[^/]/.test(v),
          'MahaRERA QR code must be an https:// image URL or a site path like /images/qr/project.png.',
        )
        .optional(),
    ),
    description: z.string().trim().max(4000).default(''),
    publication_status: z.enum(['draft', 'published', 'archived']).default('draft'),
  })
  .refine((data) => Boolean(data.builder_id || data.builder_name), {
    message: 'Select an existing builder or enter a new builder name.',
    path: ['builder_id'],
  })
  .refine(
    (data) =>
      data.publication_status !== 'published' ||
      Boolean(data.rera_number && data.rera_verified && data.qr_code_url),
    {
      message:
        'Cannot publish: a project needs its MahaRERA registration number, the "RERA verified" tick and the MahaRERA QR code. Save it as a draft until all three are available.',
      path: ['publication_status'],
    },
  );

export const blogUpsertSchema = z.object({
  title: z.string().trim().min(5).max(180),
  slug: slugSchema.optional(),
  excerpt: z.string().trim().max(500).default(''),
  content: z.string().trim().min(20, 'Article content must be at least 20 characters.').max(100_000),
  featured_image: optionalTrimmed(500),
  featured_image_alt: optionalTrimmed(240),
  author_name: optionalTrimmed(120),
  category: z.string().trim().min(2).max(100),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  seo_title: optionalTrimmed(120),
  seo_description: optionalTrimmed(260),
  canonical_url: z.string().trim().url().optional().or(z.literal('').transform(() => undefined)),
  robots_index: z.boolean().default(true),
  publication_status: z.enum(['draft', 'scheduled', 'published', 'archived']).default('draft'),
  published_at: optionalTrimmed(60),
});

export function resolveBlogPublishedAt(
  publicationStatus: 'draft' | 'scheduled' | 'published' | 'archived',
  requestedPublishedAt: string | undefined,
  existingPublishedAt: string | null,
  nowIso: string = new Date().toISOString(),
): string | null {
  return (
    requestedPublishedAt ??
    (publicationStatus === 'published'
      ? (existingPublishedAt ?? nowIso)
      : publicationStatus === 'scheduled'
        ? existingPublishedAt
        : null)
  );
}

export const localityUpdateSchema = z.object({
  description: z.string().trim().max(600),
  overview: z.string().trim().max(4000),
  connectivity_content: z.string().trim().max(4000),
  lifestyle_content: z.string().trim().max(4000),
  buyer_considerations: z.string().trim().max(4000),
  price_band_note: optionalTrimmed(300),
  seo_title: optionalTrimmed(120),
  seo_description: optionalTrimmed(260),
  publication_status: z.enum(['draft', 'published', 'archived']),
});

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateImageFile(file: { type: string; size: number; name: string }): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return 'Only JPEG, PNG, WebP, or AVIF images are allowed.';
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    return 'Image file size must be between 1 byte and 5 MB.';
  }
  return null;
}

export function parseSearchParams(urlParams: URLSearchParams) {
  const raw: Record<string, string | undefined> = {};
  for (const key of [
    'locality',
    'category',
    'listing_type',
    'min_price',
    'max_price',
    'bedrooms',
    'min_area',
    'max_area',
    'possession',
    'furnishing',
    'sort',
    'page',
  ]) {
    const val = urlParams.get(key)?.trim();
    if (val) raw[key] = val;
  }
  return propertySearchSchema.safeParse(raw);
}

export function mergeLockedPropertyFilters(
  userFilters: PropertySearchFilters,
  lockedFilters: Partial<PropertySearchFilters>,
): PropertySearchFilters {
  const merged: PropertySearchFilters = {
    ...userFilters,
    ...lockedFilters,
  };

  if (
    merged.listing_types &&
    merged.listing_types.length > 0 &&
    merged.listing_type &&
    !merged.listing_types.includes(merged.listing_type)
  ) {
    delete merged.listing_type;
  }

  return merged;
}

export interface ProjectEnquiryPrefill {
  projectName: string;
  contextLabel?: string;
  defaultMessage: string;
}

export function buildProjectEnquiryPrefill(
  rawProject: string | null | undefined,
): ProjectEnquiryPrefill {
  const projectName = (rawProject ?? '').trim().slice(0, 160).trim();
  if (!projectName) {
    return {
      projectName: '',
      contextLabel: undefined,
      defaultMessage: '',
    };
  }
  return {
    projectName,
    contextLabel: `Builder Project: ${projectName}`,
    defaultMessage: `I would like verified details, floor plans, and availability for ${projectName}.`,
  };
}

/** Staff-entered lead (walk-in, phone call, referral, portal…). Budgets are typed in ₹ Lakh. */
export const manualLeadSchema = z
  .object({
    full_name: z.string().trim().min(2, 'Enter the customer name.').max(120),
    phone: phoneSchema,
    email: optionalEmail,
    whatsapp_number: optionalTrimmed(24),
    lead_type: z.enum(['buyer', 'seller', 'nri', 'site_visit', 'requirement', 'general', 'builder']),
    source: z.string().trim().min(2).max(80).default('walk_in'),
    preferred_locality: optionalTrimmed(120),
    property_type: optionalTrimmed(80),
    bhk: optionalTrimmed(40),
    budget_min_lakh: optionalNumber(0, 1_000_000),
    budget_max_lakh: optionalNumber(0, 1_000_000),
    purchase_purpose: optionalTrimmed(80),
    country_of_residence: optionalTrimmed(80),
    message: optionalTrimmed(2000),
    follow_up_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .or(z.literal('').transform(() => undefined)),
    notify: z.preprocess((v) => v === true || v === 'true' || v === 'on', z.boolean()).default(false),
  })
  .refine(
    (d) => d.budget_min_lakh === undefined || d.budget_max_lakh === undefined || d.budget_min_lakh <= d.budget_max_lakh,
    { message: 'Minimum budget cannot be more than maximum budget.', path: ['budget_min_lakh'] },
  );

export type ManualLeadInput = z.infer<typeof manualLeadSchema>;

export function buildManualLeadRow(d: ManualLeadInput, userId: string, nowIso: string): Record<string, unknown> {
  const lakh = (v: number | undefined) => (v === undefined ? null : Math.round(v * 100000));
  return {
    full_name: d.full_name,
    phone: d.phone,
    email: d.email ?? null,
    whatsapp_number: d.whatsapp_number ?? null,
    lead_type: d.lead_type,
    source: d.source,
    preferred_locality: d.preferred_locality ?? null,
    property_type: d.property_type ?? null,
    bhk: d.bhk ?? null,
    budget_min: lakh(d.budget_min_lakh),
    budget_max: lakh(d.budget_max_lakh),
    purchase_purpose: d.purchase_purpose ?? null,
    country_of_residence: d.country_of_residence ?? null,
    message: d.message ?? null,
    follow_up_date: d.follow_up_date ?? null,
    assigned_to: userId,
    lead_status: 'new',
    // Staff confirm verbal consent to be contacted when adding the lead manually.
    consent_status: true,
    consent_timestamp: nowIso,
  };
}
