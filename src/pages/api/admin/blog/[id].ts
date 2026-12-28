import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getAuthenticatedStaff } from '@/lib/supabase/client';

const uuidSchema = z.string().uuid();
const READ_ONLY_GIT_ERROR =
  'Blog guides are managed in Git under src/content/blog/. Edit the Markdown file and deploy via GitHub.';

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

export const PATCH: APIRoute = async ({ request, cookies }) => {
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

  return new Response(JSON.stringify({ ok: false, error: READ_ONLY_GIT_ERROR }), {
    status: 410,
    headers: { 'Content-Type': 'application/json' },
  });
};

export const DELETE: APIRoute = async ({ request, cookies }) => {
  const session = await getAuthenticatedStaff(request, cookies, ['super_admin', 'admin']);
  if (!session) {
    return new Response(JSON.stringify({ ok: false, error: 'Forbidden' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ ok: false, error: READ_ONLY_GIT_ERROR }), {
    status: 410,
    headers: { 'Content-Type': 'application/json' },
  });
};
