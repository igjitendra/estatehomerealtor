import type { APIRoute } from 'astro';
import { escapeCsvCell } from '@/lib/security/rate-limit';
import { getAuthenticatedStaff } from '@/lib/supabase/client';

export const GET: APIRoute = async ({ request, cookies, url }) => {
  const session = await getAuthenticatedStaff(request, cookies, ['super_admin', 'admin', 'sales']);
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }

  let query = session.supabase
    .from('leads')
    .select(
      'id, created_at, lead_type, lead_status, full_name, phone, email, country_of_residence, preferred_locality, property_type, bhk, budget_max, expected_selling_price, source, utm_source, utm_medium, utm_campaign, follow_up_date, message',
    )
    .order('created_at', { ascending: false })
    .limit(5000);
  const type = url.searchParams.get('type')?.trim();
  const status = url.searchParams.get('status')?.trim();
  const from = url.searchParams.get('from')?.trim();
  const to = url.searchParams.get('to')?.trim();
  if (type && /^[a-z_]+$/.test(type)) query = query.eq('lead_type', type);
  if (status && /^[a-z_]+$/.test(status)) query = query.eq('lead_status', status);
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) query = query.gte('created_at', `${from}T00:00:00+05:30`);
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) query = query.lte('created_at', `${to}T23:59:59+05:30`);
  const { data, error } = await query;

  if (error) {
    return new Response('Failed to export leads', { status: 500 });
  }

  const headers = [
    'ID',
    'Created At',
    'Type',
    'Status',
    'Name',
    'Phone',
    'Email',
    'Country',
    'Locality',
    'Property Type',
    'BHK',
    'Budget Max (INR)',
    'Expected Price (INR)',
    'Source',
    'UTM Source',
    'UTM Medium',
    'UTM Campaign',
    'Follow-Up Date',
    'Message',
  ];

  const rows = (data ?? []).map((l) =>
    [
      l.id,
      l.created_at,
      l.lead_type,
      l.lead_status,
      l.full_name,
      l.phone,
      l.email,
      l.country_of_residence,
      l.preferred_locality,
      l.property_type,
      l.bhk,
      l.budget_max,
      l.expected_selling_price,
      l.source,
      l.utm_source,
      l.utm_medium,
      l.utm_campaign,
      l.follow_up_date,
      l.message,
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="leads-export-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
};
