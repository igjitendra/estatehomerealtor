import type { APIRoute } from 'astro';
import { createRequestSupabaseClient } from '@/lib/supabase/client';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const supabase = createRequestSupabaseClient(request, cookies);
  if (supabase) {
    await supabase.auth.signOut();
  }
  return redirect('/admin/login/');
};
