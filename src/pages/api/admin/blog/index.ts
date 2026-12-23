import type { APIRoute } from 'astro';
import { slugify } from '@/lib/format';
import { getAuthenticatedStaff } from '@/lib/supabase/client';
import { blogUpsertSchema } from '@/lib/validation/schemas';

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
  const parsed = blogUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ ok: false, error: parsed.error.issues[0]?.message ?? 'Validation failed' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }
  const d = parsed.data;
  const slug = d.slug || slugify(d.title);

  const { data, error } = await session.supabase
    .from('blog_posts')
    .upsert(
      {
        title: d.title,
        slug,
        excerpt: d.excerpt,
        content: d.content,
        featured_image: d.featured_image ?? null,
        featured_image_alt: d.featured_image_alt ?? null,
        author_id: session.userId,
        author_name: d.author_name ?? session.profile.full_name,
        category: d.category,
        tags: d.tags,
        seo_title: d.seo_title ?? null,
        seo_description: d.seo_description ?? null,
        canonical_url: d.canonical_url ?? null,
        robots_index: d.robots_index,
        publication_status: d.publication_status,
        published_at:
          d.published_at ??
          (d.publication_status === 'published' ? new Date().toISOString() : null),
      },
      { onConflict: 'slug' },
    )
    .select('id, slug, title, publication_status')
    .single();

  if (error || !data) {
    return new Response(JSON.stringify({ ok: false, error: error?.message ?? 'Save failed' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return new Response(JSON.stringify({ ok: true, post: data }), {
    status: 201,
    headers: { 'Content-Type': 'application/json' },
  });
};
