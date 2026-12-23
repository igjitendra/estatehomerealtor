import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createServerClient, parseCookieHeader } from '@supabase/ssr';
import type { AstroCookies } from 'astro';
import type { Profile, UserRole } from '@/types/database';

function getEnvValue(key: string): string | undefined {
  const viteEnv =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as Record<string, string | undefined>)
      : undefined;
  const nodeEnv = typeof process !== 'undefined' && process.env ? process.env : undefined;
  const raw = viteEnv?.[key] ?? nodeEnv?.[key];
  const trimmed = raw?.trim();
  return trimmed ? trimmed : undefined;
}

export function getSupabaseEnv() {
  const url = getEnvValue('PUBLIC_SUPABASE_URL');
  const anonKey = getEnvValue('PUBLIC_SUPABASE_ANON_KEY');
  const serviceRoleKey = getEnvValue('SUPABASE_SERVICE_ROLE_KEY');
  return { url, anonKey, serviceRoleKey };
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabaseEnv();
  return Boolean(url && anonKey);
}

/**
 * Public read-only anon client (respects RLS strictly).
 */
export function createPublicSupabaseClient(): SupabaseClient | null {
  const { url, anonKey } = getSupabaseEnv();
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * SERVER-ONLY service-role client. NEVER import or expose in client bundles.
 * Used exclusively inside server API routes (lead submission, admin operations).
 */
export function createServiceSupabaseClient(): SupabaseClient | null {
  const { url, serviceRoleKey } = getSupabaseEnv();
  if (!url || !serviceRoleKey) return null;
  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Cookie-backed SSR client for authenticated admin pages & API endpoints.
 */
export function createRequestSupabaseClient(
  request: Request,
  cookies: AstroCookies,
): SupabaseClient | null {
  const { url, anonKey } = getSupabaseEnv();
  if (!url || !anonKey) return null;

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return parseCookieHeader(request.headers.get('Cookie') ?? '').map((c) => ({
          name: c.name,
          value: c.value ?? '',
        }));
      },
      setAll(cookiesToSet) {
        const isHttps = request.url.startsWith('https://');
        for (const { name, value, options } of cookiesToSet) {
          cookies.set(name, value, {
            ...options,
            path: options?.path ?? '/',
            httpOnly: true,
            sameSite: 'lax',
            secure: isHttps,
          });
        }
      },
    },
  });
}

export interface StaffSession {
  userId: string;
  email: string;
  profile: Profile;
  supabase: SupabaseClient;
}

const STAFF_ROLES: UserRole[] = ['super_admin', 'admin', 'sales', 'content_editor'];

export async function getAuthenticatedStaff(
  request: Request,
  cookies: AstroCookies,
  allowedRoles: UserRole[] = STAFF_ROLES,
): Promise<StaffSession | null> {
  const supabase = createRequestSupabaseClient(request, cookies);
  if (!supabase) return null;

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user || !user.email) return null;

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, full_name, email, role, created_at, updated_at')
    .eq('id', user.id)
    .maybeSingle<Profile>();

  if (profileError || !profile) return null;
  if (!allowedRoles.includes(profile.role)) return null;

  return {
    userId: user.id,
    email: user.email,
    profile,
    supabase,
  };
}
