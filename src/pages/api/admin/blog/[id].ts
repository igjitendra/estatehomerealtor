import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getAuthenticatedStaff } from '@/lib/supabase/client';
import { blogUpsertSchema } from '@/lib/validation/schemas';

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
    return new Response(JSON.stringify({ ok: false, error: 'Invalid article ID' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const id = parsedId.data;

  const { data: post, error } = await session.supabase
    .from('blog_posts')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    return new Response(JSON.stringify({ ok: false, error: error.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!post) {
    return new Response(JSON.stringify({ ok: false, error: 'Article not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ ok: true, post }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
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
    return new Response(JSON.stringify({ ok: false, error: 'Invalid article ID' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const id = parsedId.data;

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
  const body = rawBody as Record<string, unknown>;

  const parsed = blogUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ ok: false, error: parsed.error.issues[0]?.message ?? 'Validation failed' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }
  const d = parsed.data;

  const { data: existing, error: existingError } = await session.supabase
    .from('blog_posts')
    .select('id, publication_status, published_at, faqs')
    .eq('id', id)
    .maybeSingle<{
      id: string;
      publication_status: string;
      published_at: string | null;
      faqs: unknown;
    }>();

  if (existingError) {
    return new Response(JSON.stringify({ ok: false, error: existingError.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!existing) {
    return new Response(JSON.stringify({ ok: false, error: 'Article not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const hasOwn = (key: string) => Object.prototype.hasOwnProperty.call(body, key);
  const publishedAt =
    d.published_at ??
    (d.publication_status === 'published'
      ? (existing.published_at ?? new Date().toISOString())
      : null);

  const updatePayload = {
    title: d.title,
    ...(d.slug ? { slug: d.slug } : {}),
    excerpt: d.excerpt,
    content: d.content,
    ...(hasOwn('featured_image') ? { featured_image: d.featured_image ?? null } : {}),
    ...(hasOwn('featured_image_alt')
      ? { featured_image_alt: d.featured_image_alt ?? null }
      : {}),
    author_name: d.author_name ?? null,
    category: d.category,
    tags: d.tags,
    seo_title: d.seo_title ?? null,
    seo_description: d.seo_description ?? null,
    ...(hasOwn('canonical_url') ? { canonical_url: d.canonical_url ?? null } : {}),
    ...(hasOwn('robots_index') ? { robots_index: d.robots_index } : {}),
    publication_status: d.publication_status,
    published_at: publishedAt,
  };

  const { data: post, error } = await session.supabase
    .from('blog_posts')
    .update(updatePayload)
    .eq('id', id)
    .select('id, slug, title, publication_status')
    .single();

  if (error || !post) {
    return new Response(JSON.stringify({ ok: false, error: error?.message ?? 'Save failed' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ ok: true, post }), {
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
    return new Response(JSON.stringify({ ok: false, error: 'Invalid article ID' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const id = parsedId.data;

  const hard = new URL(request.url).searchParams.get('hard') === 'true';
  const query = hard
    ? session.supabase.from('blog_posts').delete().eq('id', id).select('id').maybeSingle()
    : session.supabase
        .from('blog_posts')
        .update({ publication_status: 'archived' })
        .eq('id', id)
        .select('id')
        .maybeSingle();

  const { data, error } = await query;
  if (error) {
    return new Response(JSON.stringify({ ok: false, error: error.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!data) {
    return new Response(JSON.stringify({ ok: false, error: 'Article not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
