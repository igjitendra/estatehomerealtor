import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getAuthenticatedStaff } from '@/lib/supabase/client';

const uuidSchema = z.string().uuid();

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
    return new Response(JSON.stringify({ ok: false, error: 'Invalid image ID' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const id = parsedId.data;

  const { data: image, error: fetchError } = await session.supabase
    .from('property_images')
    .select('id, property_id')
    .eq('id', id)
    .maybeSingle<{ id: string; property_id: string }>();

  if (fetchError) {
    return new Response(JSON.stringify({ ok: false, error: fetchError.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!image) {
    return new Response(JSON.stringify({ ok: false, error: 'Image not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { error: resetError } = await session.supabase
    .from('property_images')
    .update({ is_featured: false })
    .eq('property_id', image.property_id);

  if (resetError) {
    return new Response(JSON.stringify({ ok: false, error: resetError.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { data: updated, error: updateError } = await session.supabase
    .from('property_images')
    .update({ is_featured: true })
    .eq('id', id)
    .select('id, property_id, is_featured')
    .single();

  if (updateError || !updated) {
    return new Response(
      JSON.stringify({ ok: false, error: updateError?.message ?? 'Could not update featured image' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  return new Response(JSON.stringify({ ok: true, image: updated }), {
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
    return new Response(JSON.stringify({ ok: false, error: 'Invalid image ID' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const id = parsedId.data;

  const { data: image, error: fetchError } = await session.supabase
    .from('property_images')
    .select('id, property_id, storage_path')
    .eq('id', id)
    .maybeSingle<{ id: string; property_id: string; storage_path: string }>();

  if (fetchError) {
    return new Response(JSON.stringify({ ok: false, error: fetchError.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!image) {
    return new Response(JSON.stringify({ ok: false, error: 'Image not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { error: storageError } = await session.supabase.storage
    .from('property-images')
    .remove([image.storage_path]);

  if (storageError) {
    return new Response(JSON.stringify({ ok: false, error: storageError.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { error: deleteError } = await session.supabase
    .from('property_images')
    .delete()
    .eq('id', id);

  if (deleteError) {
    return new Response(JSON.stringify({ ok: false, error: deleteError.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
