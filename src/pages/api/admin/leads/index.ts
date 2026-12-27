import type { APIRoute } from 'astro';
import { getBusinessConfig } from '@/config/site';
import { sendNewLeadAlerts } from '@/lib/integrations/lead-alerts';
import { getAuthenticatedStaff } from '@/lib/supabase/client';
import { buildManualLeadRow, manualLeadSchema } from '@/lib/validation/schemas';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** Staff add a lead by hand (walk-in, phone call, referral, property portal…). */
export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const session = await getAuthenticatedStaff(request, cookies, ['super_admin', 'admin', 'sales']);
  if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return json({ ok: false, error: 'Invalid JSON payload' }, 400);
  }
  const parsed = manualLeadSchema.safeParse(raw);
  if (!parsed.success) {
    return json({ ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }, 400);
  }
  const d = parsed.data;
  const row = buildManualLeadRow(d, session.userId, new Date().toISOString());

  const { data: created, error } = await session.supabase
    .from('leads')
    .insert(row)
    .select('id')
    .single<{ id: string }>();
  if (error || !created) {
    return json({ ok: false, error: error?.message ?? 'Could not save the lead.' }, 400);
  }

  const { error: logError } = await session.supabase.from('activity_logs').insert({
    lead_id: created.id,
    user_id: session.userId,
    activity_type: 'lead_created',
    description: `Lead added manually by ${session.profile.full_name ?? 'staff'} (source: ${d.source}).`,
  });
  if (logError) console.error('Failed to log manual lead:', logError.message);

  if (d.notify) {
    const adminUrl = new URL('/admin/leads/', getBusinessConfig(null, request.url).siteUrl).toString();
    const alerts = sendNewLeadAlerts(
      {
        id: created.id,
        full_name: d.full_name,
        phone: d.phone,
        email: d.email ?? null,
        lead_type: d.lead_type,
        preferred_locality: d.preferred_locality ?? null,
        bhk: d.bhk ?? null,
        budget_min: (row.budget_min as number | null) ?? null,
        budget_max: (row.budget_max as number | null) ?? null,
        country_of_residence: d.country_of_residence ?? null,
        message: d.message ?? null,
        source: d.source,
      },
      adminUrl,
    );
    const cfContext = (locals as { cfContext?: { waitUntil(p: Promise<unknown>): void } }).cfContext;
    if (cfContext?.waitUntil) cfContext.waitUntil(alerts);
    else await alerts;
  }

  return json({ ok: true, id: created.id }, 201);
};
