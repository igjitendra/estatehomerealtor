/**
 * Pure helpers for lead management and new-lead alerts (unit-tested; no I/O).
 */
import { formatInrPrice, LEAD_TYPE_LABELS } from '@/lib/format';
import type { LeadStatus, LeadType } from '@/types/database';

/** Where a manually added lead came from. Stored in leads.source (free text column). */
export const LEAD_SOURCE_OPTIONS = [
  { value: 'website', label: 'Website' },
  { value: 'website_chat', label: 'Website chat' },
  { value: 'walk_in', label: 'Walk-in (office)' },
  { value: 'phone_call', label: 'Phone call' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'referral', label: 'Referral' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'google', label: 'Google' },
  { value: '99acres', label: '99acres' },
  { value: 'magicbricks', label: 'MagicBricks' },
  { value: 'housing', label: 'Housing.com' },
  { value: 'site_board', label: 'Site board / hoarding' },
  { value: 'other', label: 'Other' },
] as const;

export const LEAD_SOURCE_LABELS: Record<string, string> = Object.fromEntries(
  LEAD_SOURCE_OPTIONS.map((o) => [o.value, o.label]),
);

export function leadSourceLabel(source: string | null | undefined): string {
  if (!source) return 'Website';
  return LEAD_SOURCE_LABELS[source] ?? source.replace(/_/g, ' ');
}

/** Statuses that mean the lead no longer needs follow-up. */
export const CLOSED_LEAD_STATUSES: LeadStatus[] = ['closed_won', 'closed_lost', 'spam'];

export type LeadView = 'all' | 'new' | 'today' | 'overdue' | 'week' | 'won';

export const LEAD_VIEWS: Array<{ value: LeadView; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'today', label: 'Follow-up today' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'week', label: 'Last 7 days' },
  { value: 'won', label: 'Closed won' },
];

export function parseLeadView(raw: string | null | undefined): LeadView {
  return LEAD_VIEWS.some((v) => v.value === raw) ? (raw as LeadView) : 'all';
}

/** Today's date (YYYY-MM-DD) in India, so "due today" matches the office calendar. */
export function todayInIndia(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
}

export function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Follow-up state of a single lead, for badges. */
export function followUpState(
  followUpDate: string | null | undefined,
  status: LeadStatus,
  today: string,
): 'none' | 'overdue' | 'today' | 'upcoming' {
  if (!followUpDate || CLOSED_LEAD_STATUSES.includes(status)) return 'none';
  if (followUpDate < today) return 'overdue';
  if (followUpDate === today) return 'today';
  return 'upcoming';
}

/** Digits-only phone for tel: links. */
export function telHref(phone: string | null | undefined): string | null {
  const cleaned = (phone ?? '').replace(/[^\d+]/g, '');
  return cleaned.length >= 7 ? `tel:${cleaned}` : null;
}

/** wa.me link; 10-digit Indian numbers get the 91 country code. */
export function waMeHref(phone: string | null | undefined, text?: string): string | null {
  const digits = (phone ?? '').replace(/\D/g, '');
  if (digits.length < 10) return null;
  const full = digits.length === 10 ? `91${digits}` : digits.replace(/^0+/, '');
  return `https://wa.me/${full}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function leadGreetingMessage(params: {
  leadName: string;
  ownerName: string;
  siteName: string;
  locality?: string | null;
}): string {
  const first = params.leadName.trim().split(/\s+/)[0] ?? params.leadName;
  const area = params.locality ? ` for ${params.locality}` : '';
  return `Namaste ${first}, this is ${params.ownerName} from ${params.siteName}. Thank you for your enquiry${area}. When is a good time to talk?`;
}

export interface LeadAlertInput {
  id: string;
  full_name: string;
  phone: string;
  email?: string | null;
  lead_type: LeadType;
  preferred_locality?: string | null;
  bhk?: string | null;
  budget_min?: number | null;
  budget_max?: number | null;
  expected_selling_price?: number | null;
  country_of_residence?: string | null;
  message?: string | null;
  source?: string | null;
  requested_date?: string | null;
  requested_time?: string | null;
}

function budgetText(lead: LeadAlertInput): string | null {
  if (lead.expected_selling_price) return `Expected price: ${formatInrPrice(lead.expected_selling_price)}`;
  if (lead.budget_min && lead.budget_max) {
    return `Budget: ${formatInrPrice(lead.budget_min)} – ${formatInrPrice(lead.budget_max)}`;
  }
  if (lead.budget_max) return `Budget: up to ${formatInrPrice(lead.budget_max)}`;
  if (lead.budget_min) return `Budget: from ${formatInrPrice(lead.budget_min)}`;
  return null;
}

/** Plain-text alert body shared by Telegram and WhatsApp. */
export function buildLeadAlertText(lead: LeadAlertInput, adminUrl: string): string {
  const lines: Array<string | null> = [
    `🔔 New ${LEAD_TYPE_LABELS[lead.lead_type] ?? 'enquiry'}`,
    '',
    `👤 ${lead.full_name}`,
    `📞 ${lead.phone}`,
    lead.email ? `✉️ ${lead.email}` : null,
    lead.preferred_locality ? `📍 ${lead.preferred_locality}` : null,
    lead.bhk ? `🏠 ${lead.bhk}` : null,
    budgetText(lead) ? `💰 ${budgetText(lead)}` : null,
    lead.country_of_residence ? `🌍 ${lead.country_of_residence}` : null,
    lead.requested_date
      ? `📅 Visit: ${lead.requested_date}${lead.requested_time ? `, ${lead.requested_time}` : ''}`
      : null,
    lead.message ? `💬 ${lead.message.slice(0, 400)}` : null,
    `🔗 Source: ${leadSourceLabel(lead.source)}`,
    '',
    `Open in admin: ${adminUrl}`,
  ];
  return lines.filter((l): l is string => l !== null).join('\n');
}
