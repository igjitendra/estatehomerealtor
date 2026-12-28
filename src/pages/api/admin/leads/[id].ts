import type { APIRoute } from 'astro';
import { z } from 'zod';
import { dispatchN8nWebhook } from '@/lib/integrations/n8n';
import { getAuthenticatedStaff } from '@/lib/supabase/client';
import {
  buildLeadUpdateFields,
  leadUpdateSchema,
  resolveLeadSideEffects,
  type ExistingLeadState,
} from '@/lib/validation/schemas';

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
    return new Response(JSON.stringify({ ok: false, error: 'Invalid lead ID' }), {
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

  const parsed = leadUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }
  const d = parsed.data;
  const isAdmin = session.profile.role === 'super_admin' || session.profile.role === 'admin';
  if (d.assigned_to !== undefined && !isAdmin) {
    return new Response(
      JSON.stringify({ ok: false, error: 'Only admins can reassign leads.' }),
      { status: 403, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const updateFields = buildLeadUpdateFields(d);
  const hasUpdateFields = Object.keys(updateFields).length > 0;

  if (!hasUpdateFields && !d.note_to_log) {
    return new Response(JSON.stringify({ ok: false, error: 'No fields to update' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { data: existing, error: existingError } = await session.supabase
    .from('leads')
    .select('id, lead_status, follow_up_date, assigned_to, internal_notes')
    .eq('id', id)
    .maybeSingle<ExistingLeadState & { id: string }>();

  if (existingError) {
    return new Response(JSON.stringify({ ok: false, error: existingError.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!existing) {
    return new Response(JSON.stringify({ ok: false, error: 'Lead not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { data: updated, error } = hasUpdateFields
    ? await session.supabase
        .from('leads')
        .update(updateFields)
        .eq('id', id)
        .select('id, lead_status, follow_up_date, assigned_to, internal_notes')
        .maybeSingle()
    : { data: existing, error: null };

  if (error) {
    return new Response(JSON.stringify({ ok: false, error: error.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!updated) {
    return new Response(JSON.stringify({ ok: false, error: 'Lead not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const sideEffects = resolveLeadSideEffects(d, existing);

  if (sideEffects.activityLog) {
    const { error: logError } = await session.supabase.from('activity_logs').insert({
      lead_id: id,
      user_id: session.userId,
      activity_type: sideEffects.activityLog.activity_type,
      description: sideEffects.activityLog.description,
    });
    if (logError) {
      console.error('Failed to log lead activity:', logError.message);
    }
  }

  if (sideEffects.shouldDispatchStatusWebhook && d.lead_status) {
    void dispatchN8nWebhook('lead.status_changed', {
      lead_id: id,
      new_status: d.lead_status,
      updated_by: session.profile.full_name,
    });
  }

  return new Response(JSON.stringify({ ok: true, lead: updated }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

/** Admins only (RLS also enforces is_admin()). Use for spam/test entries. */
export const DELETE: APIRoute = async ({ params, request, cookies }) => {
  const session = await getAuthenticatedStaff(request, cookies, ['super_admin', 'admin']);
  if (!session) {
    return new Response(JSON.stringify({ ok: false, error: 'Only admins can delete leads.' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const parsedId = uuidSchema.safeParse(params.id);
  if (!parsedId.success) {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid lead ID' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const { data, error } = await session.supabase
    .from('leads')
    .delete()
    .eq('id', parsedId.data)
    .select('id');
  if (error) {
    return new Response(JSON.stringify({ ok: false, error: error.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!data || data.length === 0) {
    return new Response(JSON.stringify({ ok: false, error: 'Lead not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
