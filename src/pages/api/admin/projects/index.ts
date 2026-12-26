import type { APIRoute } from 'astro';
import { slugify } from '@/lib/format';
import { getAuthenticatedStaff } from '@/lib/supabase/client';
import { projectUpsertSchema } from '@/lib/validation/schemas';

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

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid JSON payload' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid JSON payload' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const parsed = projectUpsertSchema.safeParse(rawBody);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }
  const d = parsed.data;
  const isAdmin = session.profile.role === 'super_admin' || session.profile.role === 'admin';

  let builderId: string;
  if (d.builder_id) {
    builderId = d.builder_id;
  } else if (d.builder_name) {
    if (!isAdmin) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'Only admins can add new builders. Choose an existing builder instead.',
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } },
      );
    }

    const builderSlug = slugify(d.builder_name);
    const { data: builder, error: builderErr } = await session.supabase
      .from('builders')
      .upsert({ name: d.builder_name, slug: builderSlug }, { onConflict: 'slug' })
      .select('id')
      .single();

    if (builderErr || !builder) {
      return new Response(
        JSON.stringify({ ok: false, error: builderErr?.message ?? 'Builder upsert failed' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }
    builderId = builder.id;
  } else {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Select an existing builder or enter a new builder name.',
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const { data: project, error } = await session.supabase
    .from('builder_projects')
    .insert({
      builder_id: builderId,
      locality_id: d.locality_id,
      project_name: d.project_name,
      slug: slugify(d.project_name, Math.random().toString(36).slice(2, 6)),
      project_type: d.project_type,
      project_status: d.project_status,
      rera_number: d.rera_number ?? null,
      rera_verified: d.rera_verified,
      configurations: d.configurations ?? null,
      starting_price: d.starting_price ?? null,
      possession_date: d.possession_date ?? null,
      official_website_url: d.official_website_url ?? null,
      qr_code_url: d.qr_code_url ?? null,
      description: d.description,
      publication_status: d.publication_status,
      is_demo: false,
    })
    .select('id, slug, project_name, publication_status')
    .single();

  if (error || !project) {
    return new Response(JSON.stringify({ ok: false, error: error?.message ?? 'Create failed' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return new Response(JSON.stringify({ ok: true, project }), {
    status: 201,
    headers: { 'Content-Type': 'application/json' },
  });
};
