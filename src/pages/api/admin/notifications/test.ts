import type { APIRoute } from 'astro';
import {
  isTelegramConfigured,
  isWhatsAppAlertConfigured,
  sendTelegramMessage,
  sendWhatsAppLeadAlert,
} from '@/lib/integrations/lead-alerts';
import { getAuthenticatedStaff } from '@/lib/supabase/client';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** Admin-only: shows which alert channels are configured, and sends a test message. */
export const GET: APIRoute = async ({ request, cookies }) => {
  const session = await getAuthenticatedStaff(request, cookies, ['super_admin', 'admin']);
  if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
  return json({ ok: true, telegram: isTelegramConfigured(), whatsapp: isWhatsAppAlertConfigured() });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const session = await getAuthenticatedStaff(request, cookies, ['super_admin', 'admin']);
  if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);

  const text = `✅ Test alert from Estate Home Realtor admin.\nNew lead notifications are working.\nSent by ${session.profile.full_name ?? 'admin'}.`;
  const [telegram, whatsapp] = await Promise.all([
    sendTelegramMessage(text),
    sendWhatsAppLeadAlert(
      { id: 'test', full_name: 'Test Customer', phone: 'test', lead_type: 'general', source: 'website' },
      text,
    ),
  ]);
  return json({ ok: telegram.sent || whatsapp.sent, telegram, whatsapp });
};
