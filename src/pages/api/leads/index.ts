import type { APIRoute } from 'astro';
import { dispatchN8nWebhook } from '@/lib/integrations/n8n';
import { sendLeadEmailNotification } from '@/lib/integrations/email';
import { sendNewLeadAlerts } from '@/lib/integrations/lead-alerts';
import { getBusinessConfig } from '@/config/site';
import {
  checkRateLimit,
  getClientIp,
  sha256Hex,
  verifyTurnstile,
} from '@/lib/security/rate-limit';
import { createServiceSupabaseClient } from '@/lib/supabase/client';
import {
  buyerEnquirySchema,
  chatEnquirySchema,
  nriEnquirySchema,
  sellerEnquirySchema,
  siteVisitSchema,
} from '@/lib/validation/schemas';

async function readPayload(request: Request): Promise<Record<string, unknown>> {
  const contentType = request.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    return (await request.json()) as Record<string, unknown>;
  }
  const form = await request.formData();
  const out: Record<string, unknown> = {};
  for (const [k, v] of form.entries()) {
    out[k] = typeof v === 'string' ? v : v.name;
  }
  return out;
}

export const POST: APIRoute = async ({ request, locals }) => {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`leads:${ip}`, 10, 10 * 60 * 1000);
  if (!rate.allowed) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Too many enquiries submitted recently. Please wait a few minutes before trying again.',
      }),
      { status: 429, headers: { 'Content-Type': 'application/json' } },
    );
  }

  let raw: Record<string, unknown>;
  try {
    raw = await readPayload(request);
  } catch {
    return new Response(
      JSON.stringify({ ok: false, error: 'Invalid enquiry payload.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  // Honeypot silent rejection
  if (typeof raw.website === 'string' && raw.website.trim().length > 0) {
    return new Response(
      JSON.stringify({
        ok: true,
        message: 'Thank you. Your enquiry has been recorded.',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const rawType = typeof raw.lead_type === 'string' ? raw.lead_type : 'buyer';
  const parsed =
    raw.channel === 'chat'
      ? chatEnquirySchema.safeParse(raw)
      : rawType === 'seller'
      ? sellerEnquirySchema.safeParse(raw)
      : rawType === 'nri'
        ? nriEnquirySchema.safeParse(raw)
        : rawType === 'site_visit'
          ? siteVisitSchema.safeParse(raw)
          : buyerEnquirySchema.safeParse(raw);

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return new Response(
      JSON.stringify({
        ok: false,
        error: firstIssue?.message ?? 'Please check the required fields and try again.',
        fields: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const data = parsed.data;
  const turnstileOk = await verifyTurnstile(data.turnstile_token, ip);
  if (!turnstileOk) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Security verification failed. Please refresh and try again.',
      }),
      { status: 403, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    // NEVER claim an enquiry was sent if database storage is unavailable
    return new Response(
      JSON.stringify({
        ok: false,
        error:
          'Enquiry service is not connected to the database yet. Please configure Supabase credentials before accepting live enquiries.',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } },
    );
  }

  // Deduplication check over a 5-minute window
  const bucket = Math.floor(Date.now() / (5 * 60 * 1000));
  const dedupHash = await sha256Hex(
    `${data.lead_type}|${data.phone.replace(/\D/g, '')}|${data.full_name.toLowerCase()}|${bucket}`,
  );

  const { data: dup } = await supabase
    .from('leads')
    .select('id')
    .eq('dedup_hash', dedupHash)
    .maybeSingle<{ id: string }>();

  if (dup) {
    return new Response(
      JSON.stringify({
        ok: true,
        duplicate: true,
        message: 'We have already received this enquiry. Our team will reach out shortly.',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const insertRow: Record<string, unknown> = {
    full_name: data.full_name,
    phone: data.phone,
    email: 'email' in data ? data.email ?? null : null,
    lead_type: data.lead_type,
    country_of_residence: 'country_of_residence' in data ? data.country_of_residence ?? null : null,
    preferred_locality: 'preferred_locality' in data ? data.preferred_locality ?? null : null,
    property_type: 'property_type' in data ? data.property_type ?? null : null,
    bhk: 'bhk' in data ? data.bhk ?? null : null,
    budget_min: 'budget_min' in data ? data.budget_min ?? null : null,
    budget_max: 'budget_max' in data ? data.budget_max ?? null : null,
    expected_selling_price:
      'expected_selling_price' in data ? data.expected_selling_price ?? null : null,
    purchase_purpose: 'purchase_purpose' in data ? data.purchase_purpose ?? null : null,
    property_id: 'property_id' in data ? data.property_id ?? null : null,
    message: data.message ?? null,
    source: data.source ?? 'website',
    campaign: data.campaign ?? null,
    utm_source: data.utm_source ?? null,
    utm_medium: data.utm_medium ?? null,
    utm_campaign: data.utm_campaign ?? null,
    utm_content: data.utm_content ?? null,
    utm_term: data.utm_term ?? null,
    consent_status: true,
    consent_timestamp: new Date().toISOString(),
    lead_status: 'new',
    dedup_hash: dedupHash,
  };

  const { data: createdLead, error: insertError } = await supabase
    .from('leads')
    .insert(insertRow)
    .select('id, lead_type, full_name, preferred_locality, created_at')
    .single();

  if (insertError || !createdLead) {
    console.error('Lead insert failed:', insertError?.message);
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'We could not save your enquiry due to a server error. Please try again shortly.',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }

  if (data.lead_type === 'site_visit') {
    const visitData = data as { property_id: string; requested_date: string; requested_time: string; message?: string };
    const { error: visitError } = await supabase.from('site_visits').insert({
      lead_id: createdLead.id,
      property_id: visitData.property_id,
      requested_date: visitData.requested_date,
      requested_time: visitData.requested_time,
      visit_status: 'requested',
      notes: visitData.message ?? null,
    });
    if (visitError) {
      console.error('Site visit insert failed:', visitError.message);
    }
  }

  // Trigger optional n8n webhook & email notifications without failing saved lead response
  const eventType = data.lead_type === 'site_visit' ? 'site_visit.requested' : 'lead.created';
  const adminUrl = new URL('/admin/leads/', getBusinessConfig(null, request.url).siteUrl).toString();
  const visitFields =
    data.lead_type === 'site_visit'
      ? (data as { requested_date?: string; requested_time?: string })
      : undefined;
  const notifications = Promise.allSettled([
    sendNewLeadAlerts(
      {
        id: createdLead.id,
        full_name: data.full_name,
        phone: data.phone,
        email: (insertRow.email as string | null) ?? null,
        lead_type: data.lead_type,
        preferred_locality: createdLead.preferred_locality,
        bhk: (insertRow.bhk as string | null) ?? null,
        budget_min: (insertRow.budget_min as number | null) ?? null,
        budget_max: (insertRow.budget_max as number | null) ?? null,
        expected_selling_price: (insertRow.expected_selling_price as number | null) ?? null,
        country_of_residence: (insertRow.country_of_residence as string | null) ?? null,
        message: data.message ?? null,
        source: insertRow.source as string,
        requested_date: visitFields?.requested_date ?? null,
        requested_time: visitFields?.requested_time ?? null,
      },
      adminUrl,
    ),
    dispatchN8nWebhook(eventType, {
      lead_id: createdLead.id,
      lead_type: createdLead.lead_type,
      preferred_locality: createdLead.preferred_locality,
      source: insertRow.source,
      utm_source: insertRow.utm_source,
      utm_campaign: insertRow.utm_campaign,
    }),
    sendLeadEmailNotification({
      subject: `New ${data.lead_type.replace('_', ' ')} enquiry — ${createdLead.preferred_locality ?? 'Mumbai & Thane'}`,
      text: `Lead ID: ${createdLead.id}\nType: ${data.lead_type}\nName: ${data.full_name}\nPhone: ${data.phone}\nLocality: ${createdLead.preferred_locality ?? 'Not specified'}`,
    }),
  ]);
  // Workers may cancel work after the response is sent; waitUntil keeps alerts alive.
  const cfContext = (locals as { cfContext?: { waitUntil(p: Promise<unknown>): void } }).cfContext;
  if (cfContext?.waitUntil) cfContext.waitUntil(notifications);
  else void notifications;

  return new Response(
    JSON.stringify({
      ok: true,
      id: createdLead.id,
      message:
        data.lead_type === 'site_visit'
          ? 'Your site visit request has been saved. Our team will confirm availability shortly.'
          : 'Thank you. Your enquiry has been securely recorded and our team will reach out shortly.',
    }),
    { status: 201, headers: { 'Content-Type': 'application/json' } },
  );
};
