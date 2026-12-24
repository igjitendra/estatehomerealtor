import type { APIRoute } from 'astro';
import { z } from 'zod';
import { dispatchN8nWebhook } from '@/lib/integrations/n8n';
import { getAuthenticatedStaff } from '@/lib/supabase/client';
import { leadUpdateSchema } from '@/lib/validation/schemas';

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

  const updateFields: Record<string, unknown> = {};
  if (d.lead_status !== undefined) updateFields.lead_status = d.lead_status;
  if (d.assigned_to !== undefined) updateFields.assigned_to = d.assigned_to;
  if (d.follow_up_date !== undefined) updateFields.follow_up_date = d.follow_up_date;
  if (d.internal_notes !== undefined) {
    updateFields.internal_notes = d.internal_notes === '' ? null : d.internal_notes;
  }

  if (Object.keys(updateFields).length === 0 && !d.note_to_log) {
    return new Response(JSON.stringify({ ok: false, error: 'No fields to update' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { data: updated, error } = await session.supabase
    .from('leads')
    .update(updateFields)
    .eq('id', id)
    .select('id, lead_status, follow_up_date, assigned_to, internal_notes')
    .maybeSingle();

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

  if (d.lead_status || d.note_to_log) {
    await session.supabase.from('activity_logs').insert({
      lead_id: id,
      user_id: session.userId,
      activity_type: d.lead_status ? 'status_change' : 'note',
      description: d.note_to_log ?? `Status updated to ${d.lead_status}`,
    });
  }

  if (d.lead_status) {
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
