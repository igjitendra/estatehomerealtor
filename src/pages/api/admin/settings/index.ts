import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getAuthenticatedStaff } from '@/lib/supabase/client';

const settingsSchema = z.object({
  business_name: z.string().trim().max(160).nullable().optional(),
  tagline: z.string().trim().max(200).nullable().optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  whatsapp_number: z.string().trim().max(30).nullable().optional(),
  email: z.string().trim().email().or(z.literal('')).nullable().optional(),
  office_address: z.string().trim().max(400).nullable().optional(),
  pincode: z.string().trim().max(12).nullable().optional(),
  google_maps_embed_url: z.string().trim().url().or(z.literal('')).nullable().optional(),
  maharera_agent_id: z.string().trim().max(80).nullable().optional(),
  business_hours: z.string().trim().max(160).nullable().optional(),
  brokerage_disclosure: z.string().trim().max(1000).nullable().optional(),
});

export const PATCH: APIRoute = async ({ request, cookies }) => {
  const session = await getAuthenticatedStaff(request, cookies, ['super_admin', 'admin']);
  if (!session) {
    return new Response(JSON.stringify({ ok: false, error: 'Forbidden' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const body = (await request.json()) as Record<string, unknown>;
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid settings' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const clean = (v: string | null | undefined) => (v && v.trim().length > 0 ? v.trim() : null);
  const d = parsed.data;
  const { error } = await session.supabase
    .from('site_settings')
    .update({
      business_name: clean(d.business_name),
      tagline: clean(d.tagline),
      phone: clean(d.phone),
      whatsapp_number: clean(d.whatsapp_number),
      email: clean(d.email),
      office_address: clean(d.office_address),
      pincode: clean(d.pincode),
      google_maps_embed_url: clean(d.google_maps_embed_url),
      maharera_agent_id: clean(d.maharera_agent_id),
      business_hours: clean(d.business_hours),
      brokerage_disclosure: clean(d.brokerage_disclosure),
      updated_by: session.userId,
    })
    .eq('id', 1);

  if (error) {
    return new Response(JSON.stringify({ ok: false, error: error.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
