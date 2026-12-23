/**
 * WhatsApp click-to-chat URL builder and future WhatsApp Business Platform API adapter.
 * No phone numbers are hardcoded here. No unofficial WhatsApp Web automation.
 */

export function normalizeWhatsAppDigits(rawPhone: string | null | undefined): string | null {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}

export function buildWhatsAppUrl(
  rawPhone: string | null | undefined,
  message: string,
): string | null {
  const digits = normalizeWhatsAppDigits(rawPhone);
  if (!digits) return null;
  const encoded = encodeURIComponent(message.trim());
  return `https://wa.me/${digits}?text=${encoded}`;
}

export function buildPropertyWhatsAppMessage(params: {
  title: string;
  url: string;
  locality: string;
  referenceCode: string;
}): string {
  return [
    'Hello, I would like details about this Central Mumbai property:',
    `• Property: ${params.title}`,
    `• Locality: ${params.locality}`,
    `• Ref ID: ${params.referenceCode}`,
    `• Link: ${params.url}`,
    'Please share current availability, carpet area details, and site visit slots.',
  ].join('\n');
}

export function buildGeneralWhatsAppMessage(context?: string): string {
  if (context) {
    return `Hello, I am enquiring regarding ${context} in Central Mumbai. Please connect with me.`;
  }
  return 'Hello, I would like assistance with property options in Central Mumbai.';
}

/**
 * Future official WhatsApp Business Platform (Cloud API) template sender.
 * Requires verified Meta Business credentials in server environment variables.
 * Safely no-ops when credentials are absent.
 */
export async function sendWhatsAppTemplateMessage(params: {
  toE164Digits: string;
  templateName: string;
  languageCode?: string;
  bodyParameters?: string[];
  hasUserConsent: boolean;
}): Promise<{ sent: boolean; skipped?: boolean; reason?: string }> {
  if (!params.hasUserConsent) {
    return { sent: false, skipped: true, reason: 'no_consent' };
  }
  const token =
    typeof process !== 'undefined' ? process.env.WHATSAPP_CLOUD_API_TOKEN?.trim() : undefined;
  const phoneNumberId =
    typeof process !== 'undefined' ? process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() : undefined;
  if (!token || !phoneNumberId) {
    return { sent: false, skipped: true, reason: 'not_configured' };
  }

  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: params.toE164Digits,
        type: 'template',
        template: {
          name: params.templateName,
          language: { code: params.languageCode ?? 'en' },
          components: params.bodyParameters?.length
            ? [
                {
                  type: 'body',
                  parameters: params.bodyParameters.map((text) => ({ type: 'text', text })),
                },
              ]
            : [],
        },
      }),
    });
    if (!res.ok) {
      return { sent: false, reason: `http_${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    console.error('WhatsApp Cloud API error:', err);
    return { sent: false, reason: 'network_error' };
  }
}
