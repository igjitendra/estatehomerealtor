import type { APIRoute } from 'astro';
import { dispatchN8nWebhook } from '@/lib/integrations/n8n';
import { slugify } from '@/lib/format';
import { getAuthenticatedStaff } from '@/lib/supabase/client';
import { normalizeAmenities, propertyUpsertSchema } from '@/lib/validation/schemas';

export const POST: APIRoute = async ({ request, cookies }) => {
  const session = await getAuthenticatedStaff(request, cookies, [
    'super_admin',
    'admin',
    'content_editor',
  ]);
  if (!session) {
    return new Response(JSON.stringify({ ok: false, error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid JSON payload' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const parsed = propertyUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Validation failed',
        issues: parsed.error.issues,
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const d = parsed.data;
  const suffix = Math.random().toString(36).slice(2, 6);
  const finalSlug = d.slug || slugify(d.title, suffix);

  const { data: created, error } = await session.supabase
    .from('properties')
    .insert({
      title: d.title,
      slug: finalSlug,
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
      construction_status: d.construction_status ?? null,
      possession_date: d.possession_date ?? null,
      builder_id: d.builder_id ?? null,
      rera_number: d.rera_number ?? null,
      rera_verified: d.rera_verified,
      connectivity_details: d.connectivity_details ?? null,
      video_url: d.video_url ?? null,
      featured: d.featured,
      availability_status: d.availability_status,
      publication_status: d.publication_status,
      seo_title: d.seo_title ?? null,
      seo_description: d.seo_description ?? null,
      canonical_url: d.canonical_url ?? null,
      robots_index: d.robots_index,
      is_demo: false,
      published_at: d.publication_status === 'published' ? new Date().toISOString() : null,
    })
    .select('id, slug, title, publication_status')
    .single();

  if (error || !created) {
    return new Response(
      JSON.stringify({ ok: false, error: error?.message ?? 'Could not create property' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const normalizedAmenities = normalizeAmenities(d.amenities);
  if (normalizedAmenities.length > 0) {
    const { error: insertAmenitiesError } = await session.supabase
      .from('property_amenities')
      .insert(
        normalizedAmenities.map((amenity_name) => ({ property_id: created.id, amenity_name })),
      );
    if (insertAmenitiesError) {
      return new Response(JSON.stringify({ ok: false, error: insertAmenitiesError.message }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  // Save confidential seller fields only when admin
  if (
    (session.profile.role === 'super_admin' || session.profile.role === 'admin') &&
    (d.seller_name || d.seller_phone || d.seller_email || d.internal_notes)
  ) {
    const { error: privateDetailsError } = await session.supabase
      .from('property_private_details')
      .upsert({
        property_id: created.id,
        seller_name: d.seller_name ?? null,
        seller_phone: d.seller_phone ?? null,
        seller_email: d.seller_email ?? null,
        internal_notes: d.internal_notes ?? null,
        updated_by: session.userId,
      });
    if (privateDetailsError) {
      return new Response(JSON.stringify({ ok: false, error: privateDetailsError.message }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  if (created.publication_status === 'published') {
    void dispatchN8nWebhook('property.published', {
      property_id: created.id,
      title: created.title,
      slug: created.slug,
    });
  }

  return new Response(JSON.stringify({ ok: true, property: created }), {
    status: 201,
    headers: { 'Content-Type': 'application/json' },
  });
};
