/**
 * Optional, server-side n8n webhook dispatcher.
 * Credentials are NEVER exposed to browser code.
 * Gracefully skips when N8N_WEBHOOK_URL is not configured.
 */

export type N8nEventType =
  | 'lead.created'
  | 'lead.status_changed'
  | 'site_visit.requested'
  | 'property.published';

export interface N8nDispatchResult {
  delivered: boolean;
  skipped?: boolean;
  attempts: number;
  error?: string;
}

export async function dispatchN8nWebhook(
  event: N8nEventType,
  payload: Record<string, unknown>,
  options?: { maxRetries?: number; timeoutMs?: number },
): Promise<N8nDispatchResult> {
  const webhookUrl =
    typeof process !== 'undefined' ? process.env.N8N_WEBHOOK_URL?.trim() : undefined;
  const webhookSecret =
    typeof process !== 'undefined' ? process.env.N8N_WEBHOOK_SECRET?.trim() : undefined;

  if (!webhookUrl) {
    return { delivered: false, skipped: true, attempts: 0 };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(webhookUrl);
    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      return { delivered: false, attempts: 0, error: 'invalid_webhook_protocol' };
    }
  } catch {
    return { delivered: false, attempts: 0, error: 'invalid_webhook_url' };
  }

  const maxRetries = options?.maxRetries ?? 2;
  const timeoutMs = options?.timeoutMs ?? 4500;
  const body = JSON.stringify({
    event,
    timestamp: new Date().toISOString(),
    data: payload,
  });

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Webhook-Event': event,
  };
  if (webhookSecret) {
    headers['X-Webhook-Secret'] = webhookSecret;
  }

  let lastError = 'unknown_error';
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(parsedUrl.toString(), {
        method: 'POST',
        headers,
        body,
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        return { delivered: true, attempts: attempt };
      }
      lastError = `http_${res.status}`;
      if (res.status >= 400 && res.status < 500 && res.status !== 429) {
        // Don't retry permanent client errors
        break;
      }
    } catch (err) {
      clearTimeout(timer);
      lastError = err instanceof Error ? err.name : 'network_error';
    }
    if (attempt < maxRetries) {
      await new Promise((resolve) => setTimeout(resolve, 350 * attempt));
    }
  }

  console.warn(`n8n webhook failed for ${event}: ${lastError}`);
  return { delivered: false, attempts: maxRetries, error: lastError };
}
