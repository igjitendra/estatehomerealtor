import type { APIRoute } from 'astro';
import { sanitizeFilename } from '@/lib/security/rate-limit';
import { getAuthenticatedStaff } from '@/lib/supabase/client';
import { validateImageFile } from '@/lib/validation/schemas';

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

  const form = await request.formData();
  const file = form.get('file');
  const propertyId = String(form.get('property_id') ?? '').trim();
  const altText = String(form.get('alt_text') ?? '').trim();
  const isFeatured = form.get('is_featured') === 'true';

  if (!(file instanceof File)) {
    return new Response(JSON.stringify({ ok: false, error: 'Please select an image file.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const fileError = validateImageFile(file);
  if (fileError) {
    return new Response(JSON.stringify({ ok: false, error: fileError }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!propertyId || altText.length < 3) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Property ID and descriptive alt text (min 3 characters) are required.',
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const storagePath = `${propertyId}/${sanitizeFilename(file.name)}`;
  const { error: uploadError } = await session.supabase.storage
    .from('property-images')
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return new Response(JSON.stringify({ ok: false, error: uploadError.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { data: row, error: dbError } = await session.supabase
    .from('property_images')
    .insert({
      property_id: propertyId,
      storage_path: storagePath,
      alt_text: altText,
      is_featured: isFeatured,
      display_order: 0,
    })
    .select('id, storage_path, alt_text, is_featured')
    .single();

  if (dbError) {
    return new Response(JSON.stringify({ ok: false, error: dbError.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ ok: true, image: row }), {
    status: 201,
    headers: { 'Content-Type': 'application/json' },
  });
};
