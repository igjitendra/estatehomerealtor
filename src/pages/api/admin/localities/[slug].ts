import type { APIRoute } from 'astro';
import { getAuthenticatedStaff } from '@/lib/supabase/client';
import { localityUpdateSchema } from '@/lib/validation/schemas';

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
  const slug = params.slug;
  if (!slug) {
    return new Response(JSON.stringify({ ok: false, error: 'Missing locality slug' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const body = (await request.json()) as Record<string, unknown>;
  const parsed = localityUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ ok: false, error: parsed.error.issues[0]?.message ?? 'Validation failed' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const { data, error } = await session.supabase
    .from('localities')
    .update(parsed.data)
    .eq('slug', slug)
    .select('id, slug, publication_status')
    .single();

  if (error || !data) {
    return new Response(JSON.stringify({ ok: false, error: error?.message ?? 'Update failed' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return new Response(JSON.stringify({ ok: true, locality: data }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
