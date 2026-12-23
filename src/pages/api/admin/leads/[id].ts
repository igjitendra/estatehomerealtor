import type { APIRoute } from 'astro';
import { dispatchN8nWebhook } from '@/lib/integrations/n8n';
import { getAuthenticatedStaff } from '@/lib/supabase/client';
import { leadUpdateSchema } from '@/lib/validation/schemas';

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const session = await getAuthenticatedStaff(request, cookies, ['super_admin', 'admin', 'sales']);
  if (!session) {
    return new Response(JSON.stringify({ ok: false, error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const id = params.id;
  if (!id) {
    return new Response(JSON.stringify({ ok: false, error: 'Missing lead ID' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const body = (await request.json()) as Record<string, unknown>;
  const parsed = leadUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }
  const d = parsed.data;
  const updateFields: Record<string, unknown> = {};
  if (d.lead_status !== undefined) updateFields.lead_status = d.lead_status;
  if (d.assigned_to !== undefined) updateFields.assigned_to = d.assigned_to;
  if (d.follow_up_date !== undefined) updateFields.follow_up_date = d.follow_up_date;
  if (d.internal_notes !== undefined) updateFields.internal_notes = d.internal_notes;

  const { data: updated, error } = await session.supabase
    .from('leads')
    .update(updateFields)
    .eq('id', id)
    .select('id, lead_status, follow_up_date, assigned_to')
    .single();

  if (error || !updated) {
    return new Response(JSON.stringify({ ok: false, error: error?.message ?? 'Update failed' }), {
      status: 400,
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
