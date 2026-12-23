import type { APIRoute } from 'astro';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { createRequestSupabaseClient } from '@/lib/supabase/client';
import type { Profile } from '@/types/database';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`auth:${ip}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return new Response(
      JSON.stringify({ ok: false, error: 'Too many login attempts. Please wait 15 minutes.' }),
      { status: 429, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const contentType = request.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  let email = '';
  let password = '';

  if (isJson) {
    const body = (await request.json()) as { email?: string; password?: string };
    email = String(body.email ?? '').trim();
    password = String(body.password ?? '');
  } else {
    const form = await request.formData();
    email = String(form.get('email') ?? '').trim();
    password = String(form.get('password') ?? '');
  }

  if (!email || !password) {
    if (isJson) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Email and password are required.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return redirect('/admin/login/?error=missing');
  }

  const supabase = createRequestSupabaseClient(request, cookies);
  if (!supabase) {
    if (isJson) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Supabase authentication is not configured yet.' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return redirect('/admin/login/?error=unconfigured');
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    if (isJson) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Invalid email or password.' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return redirect('/admin/login/?error=invalid');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .maybeSingle<Pick<Profile, 'role'>>();

  if (!profile || !['super_admin', 'admin', 'sales', 'content_editor'].includes(profile.role)) {
    await supabase.auth.signOut();
    if (isJson) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Account is not authorized for admin access.' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return redirect('/admin/login/?error=unauthorized');
  }

  if (isJson) {
    return new Response(JSON.stringify({ ok: true, redirect: '/admin/' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return redirect('/admin/');
};
