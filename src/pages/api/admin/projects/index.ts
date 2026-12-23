import type { APIRoute } from 'astro';
import { z } from 'zod';
import { slugify } from '@/lib/format';
import { getAuthenticatedStaff } from '@/lib/supabase/client';

const projectSchema = z.object({
  builder_name: z.string().trim().min(2).max(140),
  project_name: z.string().trim().min(2).max(160),
  locality_id: z.string().uuid(),
  project_type: z.enum(['residential', 'commercial', 'mixed_use']).default('residential'),
  project_status: z
    .enum(['new_launch', 'under_construction', 'ready_to_move', 'completed'])
    .default('new_launch'),
  rera_number: z.string().trim().max(80).optional(),
  rera_verified: z.boolean().default(false),
  configurations: z.string().trim().max(160).optional(),
  starting_price: z.coerce.number().positive().optional(),
  possession_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
  official_website_url: z.string().trim().url().optional().or(z.literal('')),
  description: z.string().trim().max(4000).default(''),
  publication_status: z.enum(['draft', 'published', 'archived']).default('draft'),
});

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
  const body = (await request.json()) as Record<string, unknown>;
  const parsed = projectSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }
  const d = parsed.data;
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

  const { data: project, error } = await session.supabase
    .from('builder_projects')
    .insert({
      builder_id: builder.id,
      locality_id: d.locality_id,
      project_name: d.project_name,
      slug: slugify(d.project_name, Math.random().toString(36).slice(2, 6)),
      project_type: d.project_type,
      project_status: d.project_status,
      rera_number: d.rera_number || null,
      rera_verified: d.rera_verified,
      configurations: d.configurations || null,
      starting_price: d.starting_price ?? null,
      possession_date: d.possession_date || null,
      official_website_url: d.official_website_url || null,
      description: d.description,
      publication_status: d.publication_status,
      is_demo: false,
    })
    .select('id, slug, project_name')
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
