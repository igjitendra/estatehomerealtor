import type { APIRoute } from 'astro';
import { getAuthenticatedStaff } from '@/lib/supabase/client';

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

  return new Response(
    JSON.stringify({
      ok: false,
      error:
        'Locality guides are managed in Git under src/content/localities/. Edit the Markdown file and deploy via GitHub.',
    }),
    { status: 410, headers: { 'Content-Type': 'application/json' } },
  );
};
