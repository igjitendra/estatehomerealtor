import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getAuthenticatedStaff } from '@/lib/supabase/client';
import { siteVisitUpdateSchema } from '@/lib/validation/schemas';

const uuidSchema = z.string().uuid();

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const session = await getAuthenticatedStaff(request, cookies, ['super_admin', 'admin', 'sales']);
  if (!session) {
    return new Response(JSON.stringify({ ok: false, error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const parsedId = uuidSchema.safeParse(params.id);
  if (!parsedId.success) {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid site visit ID' }), {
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

  const parsed = siteVisitUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }
  const d = parsed.data;

  const { data: existing, error: existingError } = await session.supabase
    .from('site_visits')
    .select('id, lead_id, visit_status')
    .eq('id', id)
    .maybeSingle<{ id: string; lead_id: string; visit_status: string }>();

  if (existingError) {
    return new Response(JSON.stringify({ ok: false, error: existingError.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!existing) {
    return new Response(JSON.stringify({ ok: false, error: 'Site visit not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const hasNotes = Object.prototype.hasOwnProperty.call(body, 'notes');
  const updatePayload: { visit_status: string; notes?: string | null } = {
    visit_status: d.visit_status,
    ...(hasNotes ? { notes: d.notes ?? null } : {}),
  };

  const { data: updated, error } = await session.supabase
    .from('site_visits')
    .update(updatePayload)
    .eq('id', id)
    .select('id, lead_id, visit_status, notes')
    .single();

  if (error || !updated) {
    return new Response(JSON.stringify({ ok: false, error: error?.message ?? 'Update failed' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const noteSuffix = hasNotes && d.notes ? ` — Notes: ${d.notes}` : '';
  const { error: logError } = await session.supabase.from('activity_logs').insert({
    lead_id: existing.lead_id,
    user_id: session.userId,
    activity_type: 'site_visit_update',
    description: `Site visit status updated from ${existing.visit_status} to ${d.visit_status}${noteSuffix}`,
  });
  if (logError) {
    console.error('Failed to log site visit activity:', logError.message);
  }

  return new Response(JSON.stringify({ ok: true, site_visit: updated }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
