/**
 * Instant new-lead alerts to Telegram and/or WhatsApp (Meta WhatsApp Cloud API).
 * Each channel silently no-ops when its secrets are not configured.
 *
 * Secrets (Cloudflare Worker secrets only, never commit):
 *   TELEGRAM_BOT_TOKEN        bot token from @BotFather
 *   TELEGRAM_CHAT_ID          one or more chat ids, comma separated
 *   WHATSAPP_CLOUD_TOKEN      Meta permanent access token
 *   WHATSAPP_PHONE_NUMBER_ID  Meta "Phone number ID" of the sending business number
 *   WHATSAPP_NOTIFY_TO        one or more recipient numbers with country code, comma separated
 *   WHATSAPP_TEMPLATE_NAME    approved template name (optional; without it a plain text is sent,
 *                             which Meta only delivers inside a 24h customer-service window)
 *   WHATSAPP_TEMPLATE_LANG    template language code, default "en"
 */
import { LEAD_TYPE_LABELS } from '@/lib/format';
import { buildLeadAlertText, leadSourceLabel, type LeadAlertInput } from '@/lib/leads';

type AlertResult = { channel: string; sent: boolean; skipped?: boolean; error?: string };

function env(key: string): string | undefined {
  const viteEnv =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as Record<string, string | undefined>)
      : undefined;
  const nodeEnv = typeof process !== 'undefined' && process.env ? process.env : undefined;
  const value = (viteEnv?.[key] ?? nodeEnv?.[key])?.trim();
  return value ? value : undefined;
}

function splitList(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

export function isTelegramConfigured(): boolean {
  return Boolean(env('TELEGRAM_BOT_TOKEN') && splitList(env('TELEGRAM_CHAT_ID')).length);
}

export function isWhatsAppAlertConfigured(): boolean {
  return Boolean(
    env('WHATSAPP_CLOUD_TOKEN') && env('WHATSAPP_PHONE_NUMBER_ID') && splitList(env('WHATSAPP_NOTIFY_TO')).length,
  );
}

export async function sendTelegramMessage(text: string): Promise<AlertResult> {
  const token = env('TELEGRAM_BOT_TOKEN');
  const chatIds = splitList(env('TELEGRAM_CHAT_ID'));
  if (!token || chatIds.length === 0) return { channel: 'telegram', sent: false, skipped: true };

  const results = await Promise.allSettled(
    chatIds.map(async (chatId) => {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      });
      if (!res.ok) throw new Error(`http_${res.status}`);
    }),
  );
  const failed = results.filter((r) => r.status === 'rejected');
  if (failed.length) {
    console.error('Telegram lead alert failed for', failed.length, 'chat(s)');
    return { channel: 'telegram', sent: failed.length < chatIds.length, error: 'partial_or_failed' };
  }
  return { channel: 'telegram', sent: true };
}

/** Template params may not contain newlines, tabs or 4+ spaces (Meta rule). */
function templateParam(value: string | null | undefined): string {
  const cleaned = (value ?? '').replace(/\s+/g, ' ').trim();
  return (cleaned || '-').slice(0, 200);
}

export async function sendWhatsAppLeadAlert(lead: LeadAlertInput, text: string): Promise<AlertResult> {
  const token = env('WHATSAPP_CLOUD_TOKEN');
  const phoneNumberId = env('WHATSAPP_PHONE_NUMBER_ID');
  const recipients = splitList(env('WHATSAPP_NOTIFY_TO')).map((n) => n.replace(/\D/g, ''));
  if (!token || !phoneNumberId || recipients.length === 0) {
    return { channel: 'whatsapp', sent: false, skipped: true };
  }
  const templateName = env('WHATSAPP_TEMPLATE_NAME');
  const lang = env('WHATSAPP_TEMPLATE_LANG') ?? 'en';

  const results = await Promise.allSettled(
    recipients.map(async (to) => {
      const body = templateName
        ? {
            messaging_product: 'whatsapp',
            to,
            type: 'template',
            template: {
              name: templateName,
              language: { code: lang },
              components: [
                {
                  type: 'body',
                  // Template body must use {{1}}..{{5}}: type, name, phone, locality, source
                  parameters: [
                    LEAD_TYPE_LABELS[lead.lead_type] ?? 'Enquiry',
                    lead.full_name,
                    lead.phone,
                    lead.preferred_locality,
                    leadSourceLabel(lead.source),
                  ].map((v) => ({ type: 'text', text: templateParam(v) })),
                },
              ],
            },
          }
        : { messaging_product: 'whatsapp', to, type: 'text', text: { body: text, preview_url: false } };

      const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`http_${res.status}`);
    }),
  );
  const failed = results.filter((r) => r.status === 'rejected');
  if (failed.length) {
    console.error('WhatsApp lead alert failed for', failed.length, 'recipient(s)');
    return { channel: 'whatsapp', sent: failed.length < recipients.length, error: 'partial_or_failed' };
  }
  return { channel: 'whatsapp', sent: true };
}

/** Send the new-lead alert on every configured channel. Never throws. */
export async function sendNewLeadAlerts(lead: LeadAlertInput, adminUrl: string): Promise<AlertResult[]> {
  const text = buildLeadAlertText(lead, adminUrl);
  const settled = await Promise.allSettled([sendTelegramMessage(text), sendWhatsAppLeadAlert(lead, text)]);
  return settled.map((s, i) =>
    s.status === 'fulfilled' ? s.value : { channel: i === 0 ? 'telegram' : 'whatsapp', sent: false, error: 'exception' },
  );
}
