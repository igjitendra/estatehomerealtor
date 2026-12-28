import { isLegacyLocalitySlug } from '@/config/redirects';
import { CORE_LOCALITIES, getCoreLocalityBySlug } from '@/config/localities';
import { getBusinessConfig, type BusinessConfig } from '@/config/site';
import { createPublicSupabaseClient } from '@/lib/supabase/client';
import type {
  BlogPost,
  BuilderProject,
  Locality,
  Property,
  PropertySearchFilters,
  SiteSettings,
} from '@/types/database';

const PUBLIC_PROPERTY_COLUMNS = `
  id, reference_code, title, slug, description, property_category, listing_type,
  locality_id, address, address_public, price, price_visibility,
  bedrooms, bathrooms, balconies, carpet_area, built_up_area,
  floor_number, total_floors, parking, furnishing_status, possession_status,
  construction_status, possession_date, builder_id, project_id,
  rera_number, rera_verified, connectivity_details, floor_plan_path, video_url,
  featured, is_demo, availability_status, publication_status,
  seo_title, seo_description, canonical_url, robots_index,
  published_at, created_at, updated_at,
  locality:localities(id, name, slug),
  builder:builders(id, name, slug, verification_status),
  project:builder_projects(id, qr_code_url),
  property_images(id, property_id, storage_path, alt_text, display_order, is_featured, created_at),
  property_amenities(id, property_id, amenity_name)
`;

export function sanitizePublicProperty(property: Property): Property {
  // Defense-in-depth: never expose unapproved street addresses publicly
  return {
    ...property,
    address: property.address_public ? property.address : null,
    rera_number: property.rera_verified ? property.rera_number : null,
  };
}

export async function fetchSiteConfig(requestUrl?: string | URL | null): Promise<BusinessConfig> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return getBusinessConfig(undefined, requestUrl);

  try {
    const { data } = await supabase
      .from('site_settings')
      .select(
        'business_name, tagline, phone, whatsapp_number, email, office_address, city, state, pincode, google_maps_embed_url, maharera_agent_id, business_hours',
      )
      .eq('id', 1)
      .maybeSingle<Partial<SiteSettings>>();
    return getBusinessConfig(data, requestUrl);
  } catch {
    return getBusinessConfig(undefined, requestUrl);
  }
}

export async function fetchPublishedLocalities(): Promise<Locality[]> {
  const supabase = createPublicSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('localities')
        .select('*')
        .eq('publication_status', 'published')
        .order('display_order', { ascending: true });
      // Retired Central Mumbai areas are hidden even if the archive migration has not run yet.
      const current = ((data ?? []) as Locality[]).filter((loc) => !isLegacyLocalitySlug(loc.slug));
      if (!error && current.length > 0) {
        return current;
      }
    } catch {
      // Fall back to curated editorial defaults below
    }
  }
  const now = new Date().toISOString();
  return CORE_LOCALITIES.map((loc) => ({
    ...loc,
    id: `core-${loc.slug}`,
    created_at: now,
    updated_at: now,
  }));
}

export async function fetchLocalityBySlug(slug: string): Promise<Locality | null> {
  if (isLegacyLocalitySlug(slug)) return null;
  const supabase = createPublicSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('localities')
        .select('*')
        .eq('slug', slug)
        .eq('publication_status', 'published')
        .maybeSingle<Locality>();
      if (!error && data) return data;
    } catch {
      // Fallback below
    }
  }
  const core = getCoreLocalityBySlug(slug);
  if (!core) return null;
  const now = new Date().toISOString();
  return {
    ...core,
    id: `core-${core.slug}`,
    created_at: now,
    updated_at: now,
  };
}

export interface SearchPropertiesResult {
  items: Property[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isConfigured: boolean;
  error: string | null;
}

export async function searchPublishedProperties(
  filters: PropertySearchFilters = {},
): Promise<SearchPropertiesResult> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(24, Math.max(1, filters.pageSize ?? 12));
  const supabase = createPublicSupabaseClient();

  if (!supabase) {
    return {
      items: [],
      total: 0,
      page,
      pageSize,
      totalPages: 0,
      isConfigured: false,
      error: null,
    };
  }

  try {
    let localityId: string | undefined;
    if (filters.locality) {
      const { data: loc } = await supabase
        .from('localities')
        .select('id')
        .eq('slug', filters.locality)
        .maybeSingle<{ id: string }>();
      if (!loc) {
        return { items: [], total: 0, page, pageSize, totalPages: 0, isConfigured: true, error: null };
      }
      localityId = loc.id;
    }

    let query = supabase
      .from('properties')
      .select(PUBLIC_PROPERTY_COLUMNS, { count: 'exact' })
      .eq('publication_status', 'published')
      .eq('is_demo', false);

    if (localityId) query = query.eq('locality_id', localityId);
    if (filters.category) query = query.eq('property_category', filters.category);
    if (filters.listing_types?.length) {
      if (filters.listing_type && filters.listing_types.includes(filters.listing_type)) {
        query = query.eq('listing_type', filters.listing_type);
      } else {
        query = query.in('listing_type', filters.listing_types);
      }
    } else if (filters.listing_type) {
      query = query.eq('listing_type', filters.listing_type);
    }
    if (filters.possession) query = query.eq('possession_status', filters.possession);
    if (filters.furnishing) query = query.eq('furnishing_status', filters.furnishing);
    if (typeof filters.bedrooms === 'number') {
      query = filters.bedrooms >= 4 ? query.gte('bedrooms', 4) : query.eq('bedrooms', filters.bedrooms);
    }
    if (typeof filters.min_price === 'number') {
      query = query.gte('price', filters.min_price).neq('price_visibility', 'contact_for_price');
    }
    if (typeof filters.max_price === 'number') {
      query = query.lte('price', filters.max_price).neq('price_visibility', 'contact_for_price');
    }
    if (typeof filters.min_area === 'number') query = query.gte('carpet_area', filters.min_area);
    if (typeof filters.max_area === 'number') query = query.lte('carpet_area', filters.max_area);

    switch (filters.sort) {
      case 'price_asc':
        query = query.order('price', { ascending: true, nullsFirst: false });
        break;
      case 'price_desc':
        query = query.order('price', { ascending: false, nullsFirst: false });
        break;
      case 'area_desc':
        query = query.order('carpet_area', { ascending: false, nullsFirst: false });
        break;
      default:
        query = query.order('published_at', { ascending: false, nullsFirst: false });
        break;
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, count, error } = await query.range(from, to);

    if (error) {
      console.error('searchPublishedProperties error:', error.message);
      return {
        items: [],
        total: 0,
        page,
        pageSize,
        totalPages: 0,
        isConfigured: true,
        error: 'Unable to load listings right now. Please try again shortly.',
      };
    }

    const total = count ?? 0;
    const items = ((data ?? []) as unknown as Property[]).map(sanitizePublicProperty);
    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      isConfigured: true,
      error: null,
    };
  } catch (err) {
    console.error('searchPublishedProperties exception:', err);
    return {
      items: [],
      total: 0,
      page,
      pageSize,
      totalPages: 0,
      isConfigured: true,
      error: 'Unable to load listings right now. Please try again shortly.',
    };
  }
}

export async function fetchFeaturedProperties(limit = 6): Promise<Property[]> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('properties')
      .select(PUBLIC_PROPERTY_COLUMNS)
      .eq('publication_status', 'published')
      .eq('is_demo', false)
      .eq('featured', true)
      .order('published_at', { ascending: false })
      .limit(limit);
    if (error || !data) return [];
    return (data as unknown as Property[]).map(sanitizePublicProperty);
  } catch {
    return [];
  }
}

export async function fetchPropertyBySlug(slug: string): Promise<Property | null> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('properties')
      .select(PUBLIC_PROPERTY_COLUMNS)
      .eq('slug', slug)
      .eq('publication_status', 'published')
      .eq('is_demo', false)
      .maybeSingle();
    if (error || !data) return null;
    return sanitizePublicProperty(data as unknown as Property);
  } catch {
    return null;
  }
}

export async function fetchPublishedBuilderProjects(limit = 12): Promise<BuilderProject[]> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('builder_projects')
      .select(
        `*, builder:builders(id, name, slug, verification_status), locality:localities(id, name, slug)`,
      )
      .eq('publication_status', 'published')
      .eq('is_demo', false)
      // MahaRERA agent condition: never show a project without its registration, verification and QR code.
      .eq('rera_verified', true)
      .not('rera_number', 'is', null)
      .not('qr_code_url', 'is', null)
      .order('updated_at', { ascending: false })
      .limit(limit);
    if (error || !data) return [];
    return data as unknown as BuilderProject[];
  } catch {
    return [];
  }
}

export async function fetchPublishedBlogPosts(limit = 20): Promise<BlogPost[]> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];
  try {
    const nowIso = new Date().toISOString();
    const { data, error } = await supabase
      .from('blog_posts')
      .select('*')
      .eq('publication_status', 'published')
      .or(`published_at.is.null,published_at.lte.${nowIso}`)
      .order('published_at', { ascending: false })
      .limit(limit);
    if (error || !data) return [];
    return data as BlogPost[];
  } catch {
    return [];
  }
}

export type BlogLookup =
  | { status: 'found'; post: BlogPost }
  | { status: 'not_found' }
  | { status: 'unavailable' };

/**
 * Distinguishes "no such post" from "database unreachable" so pages can answer
 * 503 (search engines retry later) instead of a 404 that drops the URL from the index.
 */
export async function lookupBlogPostBySlug(slug: string): Promise<BlogLookup> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return { status: 'not_found' };
  try {
    const nowIso = new Date().toISOString();
    const { data, error } = await supabase
      .from('blog_posts')
      .select('*')
      .eq('slug', slug)
      .eq('publication_status', 'published')
      .or(`published_at.is.null,published_at.lte.${nowIso}`)
      .maybeSingle<BlogPost>();
    if (error) return { status: 'unavailable' };
    return data ? { status: 'found', post: data } : { status: 'not_found' };
  } catch {
    return { status: 'unavailable' };
  }
}

export async function fetchBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  const result = await lookupBlogPostBySlug(slug);
  return result.status === 'found' ? result.post : null;
}

export function getPublicStorageUrl(bucket: 'property-images' | 'blog-images', path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const supabaseUrl =
    (typeof import.meta !== 'undefined' && import.meta.env?.PUBLIC_SUPABASE_URL) ||
    (typeof process !== 'undefined' ? process.env.PUBLIC_SUPABASE_URL : undefined);
  if (!supabaseUrl) return null;
  const cleanBase = supabaseUrl.replace(/\/+$/, '');
  const cleanPath = path.replace(/^\/+/, '');
  return `${cleanBase}/storage/v1/object/public/${bucket}/${cleanPath}`;
}
