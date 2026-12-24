import type { APIRoute } from 'astro';
import { z } from 'zod';
import { dispatchN8nWebhook } from '@/lib/integrations/n8n';
import { getAuthenticatedStaff } from '@/lib/supabase/client';
import { getPublicStorageUrl } from '@/lib/supabase/queries';
import {
  buildPropertyPatchUpdate,
  normalizeAmenities,
  propertyUpsertSchema,
} from '@/lib/validation/schemas';
import type { PropertyAmenity, PropertyImage, PropertyPrivateDetails } from '@/types/database';

const uuidSchema = z.string().uuid();

export const GET: APIRoute = async ({ params, request, cookies }) => {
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

  const parsedId = uuidSchema.safeParse(params.id);
  if (!parsedId.success) {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid property ID' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const id = parsedId.data;

  const { data: property, error: propertyError } = await session.supabase
    .from('properties')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (propertyError) {
    return new Response(JSON.stringify({ ok: false, error: propertyError.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!property) {
    return new Response(JSON.stringify({ ok: false, error: 'Property not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const isAdmin = session.profile.role === 'super_admin' || session.profile.role === 'admin';

  const [amenitiesRes, imagesRes] = await Promise.all([
    session.supabase
      .from('property_amenities')
      .select('id, property_id, amenity_name')
      .eq('property_id', id)
      .order('amenity_name', { ascending: true }),
    session.supabase
      .from('property_images')
      .select('id, property_id, storage_path, alt_text, display_order, is_featured, created_at')
      .eq('property_id', id)
      .order('is_featured', { ascending: false })
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true }),
  ]);

  if (amenitiesRes.error) {
    return new Response(JSON.stringify({ ok: false, error: amenitiesRes.error.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (imagesRes.error) {
    return new Response(JSON.stringify({ ok: false, error: imagesRes.error.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let privateDetails: PropertyPrivateDetails | null = null;
  if (isAdmin) {
    const { data: priv, error: privError } = await session.supabase
      .from('property_private_details')
      .select(
        'property_id, seller_name, seller_phone, seller_email, exact_unit_number, brokerage_terms, internal_notes, updated_by, updated_at',
      )
      .eq('property_id', id)
      .maybeSingle<PropertyPrivateDetails>();
    if (privError) {
      return new Response(JSON.stringify({ ok: false, error: privError.message }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    privateDetails = priv ?? null;
  }

  const images = ((imagesRes.data ?? []) as PropertyImage[]).map((img) => ({
    ...img,
    url: getPublicStorageUrl('property-images', img.storage_path),
  }));

  return new Response(
    JSON.stringify({
      ok: true,
      property,
      amenities: (amenitiesRes.data ?? []) as PropertyAmenity[],
      images,
      private_details: privateDetails,
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    },
  );
};

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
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

  const parsedId = uuidSchema.safeParse(params.id);
  if (!parsedId.success) {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid property ID' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const id = parsedId.data;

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

  const { data: existing, error: existingError } = await session.supabase
    .from('properties')
    .select('id, publication_status, published_at')
    .eq('id', id)
    .maybeSingle<{ id: string; publication_status: string; published_at: string | null }>();

  if (existingError) {
    return new Response(JSON.stringify({ ok: false, error: existingError.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!existing) {
    return new Response(JSON.stringify({ ok: false, error: 'Property not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const updatePayload = buildPropertyPatchUpdate(body, d, existing);

  const { data: updated, error } = await session.supabase
    .from('properties')
    .update(updatePayload)
    .eq('id', id)
    .select('id, slug, title, publication_status')
    .single();

  if (error || !updated) {
    return new Response(
      JSON.stringify({ ok: false, error: error?.message ?? 'Could not update property' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  if (d.amenities) {
    const normalizedAmenities = normalizeAmenities(d.amenities);
    const { error: deleteAmenitiesError } = await session.supabase
      .from('property_amenities')
      .delete()
      .eq('property_id', id);
    if (deleteAmenitiesError) {
      return new Response(JSON.stringify({ ok: false, error: deleteAmenitiesError.message }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (normalizedAmenities.length > 0) {
      const { error: insertAmenitiesError } = await session.supabase
        .from('property_amenities')
        .insert(
          normalizedAmenities.map((amenity_name) => ({ property_id: id, amenity_name })),
        );
      if (insertAmenitiesError) {
        return new Response(JSON.stringify({ ok: false, error: insertAmenitiesError.message }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }
  }

  if (session.profile.role === 'super_admin' || session.profile.role === 'admin') {
    const { error: privateDetailsError } = await session.supabase
      .from('property_private_details')
      .upsert({
        property_id: id,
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

  if (updated.publication_status === 'published') {
    void dispatchN8nWebhook('property.published', {
      property_id: updated.id,
      title: updated.title,
      slug: updated.slug,
    });
  }

  return new Response(JSON.stringify({ ok: true, property: updated }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

export const DELETE: APIRoute = async ({ params, request, cookies }) => {
  const session = await getAuthenticatedStaff(request, cookies, ['super_admin', 'admin']);
  if (!session) {
    return new Response(JSON.stringify({ ok: false, error: 'Forbidden' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const parsedId = uuidSchema.safeParse(params.id);
  if (!parsedId.success) {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid property ID' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const id = parsedId.data;

  // Archive safely by default unless ?hard=true
  const hard = new URL(request.url).searchParams.get('hard') === 'true';
  const query = hard
    ? session.supabase.from('properties').delete().eq('id', id)
    : session.supabase.from('properties').update({ publication_status: 'archived' }).eq('id', id);

  const { error } = await query;
  if (error) {
    return new Response(JSON.stringify({ ok: false, error: error.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
