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
/** Public pages must not hang if Supabase is paused or slow: give up and use fallbacks. */
export const PUBLIC_QUERY_TIMEOUT_MS = 4000;
/** After a failure, skip the database for this long so one page doesn't wait on every query. */
export const PUBLIC_CIRCUIT_OPEN_MS = 30_000;

let publicDbDownUntil = 0;

export function isPublicDbCircuitOpen(now = Date.now()): boolean {
  return now < publicDbDownUntil;
}

export function resetPublicDbCircuit(): void {
  publicDbDownUntil = 0;
}

/**
 * fetch with a hard timeout and a small circuit breaker (per Worker isolate).
 * Network errors, timeouts and 5xx answers (paused project, outage) open the circuit;
 * while open, calls fail instantly and the caller serves its built-in fallback content.
 */
export function fetchWithTimeout(timeoutMs: number, baseFetch: typeof fetch = fetch): typeof fetch {
  return async (input, init) => {
    if (isPublicDbCircuitOpen()) {
      throw new Error('Supabase temporarily unavailable (circuit open)');
    }
    const timeoutSignal = AbortSignal.timeout(timeoutMs);
    const signal = init?.signal ? AbortSignal.any([init.signal, timeoutSignal]) : timeoutSignal;
    try {
      const res = await baseFetch(input, { ...init, signal });
      if (res.status >= 500) publicDbDownUntil = Date.now() + PUBLIC_CIRCUIT_OPEN_MS;
      return res;
    } catch (err) {
      // Do not trip the isolate-wide circuit breaker when the caller cancelled its own request.
      if (!init?.signal?.aborted) {
        publicDbDownUntil = Date.now() + PUBLIC_CIRCUIT_OPEN_MS;
      }
      throw err;
    }
  };
}

export function createPublicSupabaseClient(): SupabaseClient | null {
  const { url, anonKey } = getSupabaseEnv();
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    // No automatic retries on public pages: fall back fast instead of waiting.
    db: { retry: false },
    global: { fetch: fetchWithTimeout(PUBLIC_QUERY_TIMEOUT_MS) },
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
