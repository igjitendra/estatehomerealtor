/**
 * Optional server-side email notification integration (Resend-compatible HTTP API).
 * Safely no-ops when credentials are not configured.
 */

export async function sendLeadEmailNotification(params: {
  subject: string;
  text: string;
}): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
  const apiKey =
    typeof process !== 'undefined' ? process.env.EMAIL_PROVIDER_API_KEY?.trim() : undefined;
  const from = typeof process !== 'undefined' ? process.env.EMAIL_FROM_ADDRESS?.trim() : undefined;
  const to = typeof process !== 'undefined' ? process.env.EMAIL_NOTIFY_TO?.trim() : undefined;

  if (!apiKey || !from || !to) {
    return { sent: false, skipped: true };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: to.split(',').map((addr) => addr.trim()).filter(Boolean),
        subject: params.subject,
        text: params.text,
      }),
    });
    if (!res.ok) {
      return { sent: false, error: `http_${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    console.error('Email notification failed:', err);
    return { sent: false, error: 'network_error' };
  }
}
