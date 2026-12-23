/**
 * Consent-aware analytics event tracker & UTM persistence helper.
 * Never sends phone numbers, emails, names, or sensitive personal data to analytics.
 */

export type AnalyticsEventName =
  | 'page_view'
  | 'property_view'
  | 'property_search'
  | 'filter_used'
  | 'buyer_enquiry_submit'
  | 'seller_enquiry_submit'
  | 'nri_enquiry_submit'
  | 'site_visit_request'
  | 'phone_click'
  | 'whatsapp_click'
  | 'email_click';

export const UTM_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
] as const;

export type UtmParams = Partial<Record<(typeof UTM_KEYS)[number], string>>;

export function extractUtmParams(search: string): UtmParams {
  const params = new URLSearchParams(search);
  const out: UtmParams = {};
  for (const key of UTM_KEYS) {
    const val = params.get(key)?.trim();
    if (val) out[key] = val.slice(0, 120);
  }
  return out;
}

export function isAnalyticsConsentGranted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem('cm_analytics_consent') === 'granted';
  } catch {
    return false;
  }
}

export function trackEvent(
  eventName: AnalyticsEventName,
  params: Record<string, string | number | boolean | undefined> = {},
): void {
  if (typeof window === 'undefined' || !isAnalyticsConsentGranted()) return;
  // Strip any accidental PII keys
  const blocked = new Set(['email', 'phone', 'whatsapp', 'full_name', 'name', 'message']);
  const safeParams: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (blocked.has(k.toLowerCase()) || v === undefined) continue;
    safeParams[k] = v;
  }

  const win = window as unknown as {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (cmd: string, name: string, payload?: Record<string, unknown>) => void;
  };
  if (typeof win.gtag === 'function') {
    win.gtag('event', eventName, safeParams);
  } else if (Array.isArray(win.dataLayer)) {
    win.dataLayer.push({ event: eventName, ...safeParams });
  }
}
