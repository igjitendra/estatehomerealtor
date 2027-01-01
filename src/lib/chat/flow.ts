/**
 * Website chat flow (button-driven, no AI). Adapted from the owner's WhatsApp lead-bot flow.
 * Every path ends with name → phone → summary + consent → the lead is saved via /api/leads
 * (which stores it in Supabase and sends the Telegram/WhatsApp new-lead alert).
 */
import type { LeadType } from '@/types/database';

export type ChatLeadKind = 'Buyer' | 'Seller' | 'Tenant' | 'Landlord' | 'Commercial' | 'NRI' | 'Site visit' | 'Enquiry';
export type ChatAttrs = Record<string, string>;

export interface ChatOption {
  label: string;
  next: string;
  /** Hot / Warm / Cold lead temperature set when this option is chosen. */
  tag?: 'Hot' | 'Warm' | 'Cold';
}

interface NodeBase {
  body: string;
  /** Fixed attributes saved when the node is entered. */
  set?: ChatAttrs;
}
export interface ChoiceNode extends NodeBase {
  type: 'choice';
  attr?: string;
  options: ChatOption[];
}
export interface AskNode extends NodeBase {
  type: 'ask';
  attr: string;
  input: 'text' | 'name' | 'phone';
  placeholder?: string;
  next: string;
}
/** Shows the summary and asks for consent; choosing a "submit" option sends the lead. */
export interface ConfirmNode extends NodeBase {
  type: 'confirm';
  editNext: string;
}
export interface DoneNode extends NodeBase {
  type: 'done';
}
export type ChatNode = ChoiceNode | AskNode | ConfirmNode | DoneNode;

export const CHAT_AREAS = [
  'Ghodbunder Road',
  'Majiwada',
  'Manpada',
  'Kolshet Road',
  'Pokhran Road',
  'Naupada',
  'Kasarvadavali',
  'New Thane',
  'Anywhere in Thane',
  'Other area',
];

const areaOptions = (next: string, other: string, skipAnywhere = false): ChatOption[] =>
  CHAT_AREAS.filter((a) => !(skipAnywhere && a === 'Anywhere in Thane')).map((a) => ({
    label: a,
    next: a === 'Other area' ? other : next,
  }));
const opts = (labels: string[], next: string): ChatOption[] => labels.map((label) => ({ label, next }));
const timeline = (next: string, labels: [string, string, string]): ChatOption[] => [
  { label: labels[0], next, tag: 'Hot' },
  { label: labels[1], next, tag: 'Warm' },
  { label: labels[2], next, tag: 'Cold' },
];
/** Shared closing steps for one path: name → phone → confirm. */
function closing(prefix: string, summary: string, editNext: string): Record<string, ChatNode> {
  return {
    [`${prefix}_NAME`]: { type: 'ask', attr: 'lead_name', input: 'name', placeholder: 'Your name', body: 'Almost done. What is your name?', next: `${prefix}_PHONE` },
    [`${prefix}_PHONE`]: {
      type: 'ask',
      attr: 'phone',
      input: 'phone',
      placeholder: 'Mobile number',
      body: 'Thanks, $lead_name! Your mobile number, so our team can call or WhatsApp you?',
      next: `${prefix}_OK`,
    },
    [`${prefix}_OK`]: { type: 'confirm', editNext, body: summary },
  };
}

export const CHAT_START = 'W1';

export const CHAT_FLOW: Record<string, ChatNode> = {
  W1: {
    type: 'choice',
    body: 'Hello! 👋 Welcome to *Estate Home Realtor*.\n\nBuying, selling or renting a home in Thane? Answer a few quick questions and our team will contact you personally.\n\nWhat would you like to do?',
    options: [
      { label: '🏠 Buy a home', next: 'B1' },
      { label: '💰 Sell my property', next: 'S1' },
      { label: '🔑 Rent', next: 'R1' },
      { label: '🏢 Shop or office', next: 'C1' },
      { label: '🌍 NRI services', next: 'N1' },
      { label: '📅 Book a site visit', next: 'V1' },
      { label: '💬 Ask a question', next: 'Q1' },
    ],
  },

  // Buy
  B1: { type: 'choice', attr: 'bhk', set: { lead_type: 'Buyer' }, body: 'Great! How many bedrooms do you need?', options: opts(['1 BHK', '2 BHK', '3 BHK', '4 BHK or larger', 'Not decided yet'], 'B2') },
  B2: { type: 'choice', attr: 'budget', body: 'What is your total budget? (Stamp duty and registration are extra.)', options: opts(['Up to ₹1 Cr', '₹1 Cr to ₹1.5 Cr', '₹1.5 Cr to ₹2 Cr', '₹2 Cr to ₹3 Cr', 'Above ₹3 Cr', 'Not decided yet'], 'B3') },
  B3: { type: 'choice', attr: 'area', body: 'Which area do you prefer?', options: areaOptions('B4', 'B3x') },
  B3x: { type: 'ask', attr: 'area', input: 'text', placeholder: 'Area name', body: 'No problem. Please type the area name.', next: 'B4' },
  B4: { type: 'choice', attr: 'possession', body: 'Ready home, or is under construction fine too?', options: opts(['Ready to move', 'Under construction', 'Both are fine'], 'B5') },
  B5: { type: 'choice', attr: 'timeline', body: 'When are you planning to buy?', options: timeline('B6', ['Within 1 month', 'In 1 to 3 months', 'Just exploring']) },
  B6: { type: 'choice', attr: 'loan', body: 'Will you take a home loan or use your own funds?', options: opts(['Need a home loan', 'Loan approved', 'Own funds'], 'B_NAME') },
  ...closing('B', 'Here is your requirement, $lead_name:\n\n🏠 $bhk, $possession\n💰 $budget\n📍 $area\n⏰ $timeline\n🏦 $loan\n📞 $phone', 'B1'),

  // Sell
  S1: { type: 'choice', attr: 'property_type', set: { lead_type: 'Seller' }, body: 'Happy to help. What are you selling?', options: opts(['1 BHK', '2 BHK', '3 BHK', '4 BHK or larger', 'Shop or office', 'Plot or bungalow'], 'S2') },
  S2: { type: 'choice', attr: 'area', body: 'Which area is the property in?', options: areaOptions('S3', 'S2x', true) },
  S2x: { type: 'ask', attr: 'area', input: 'text', placeholder: 'Area name', body: 'Please type the area name.', next: 'S3' },
  S3: { type: 'ask', attr: 'property_details', input: 'text', placeholder: 'e.g. Sunrise CHS, 650 sq ft', body: 'Building name and carpet area?\n\nExample: Sunrise CHS, 650 sq ft', next: 'S4' },
  S4: { type: 'ask', attr: 'expected_price', input: 'text', placeholder: 'e.g. 1.4 Cr or Not sure', body: 'What price are you expecting? Example: 1.4 Cr\n\nNot sure? Type "Not sure".', next: 'S5' },
  S5: { type: 'choice', attr: 'occupancy', body: 'Current status of the property?', options: opts(['Vacant', 'We live there', 'Rented out'], 'S6') },
  S6: { type: 'choice', attr: 'timeline', body: 'When would you like to sell?', options: timeline('S_NAME', ['Within 1 month', 'In 1 to 3 months', 'Just want a price']) },
  ...closing('S', 'Here are your property details, $lead_name:\n\n🏠 $property_type, $area\n📐 $property_details\n💰 $expected_price\n🔑 $occupancy\n⏰ $timeline\n📞 $phone', 'S1'),

  // Rent
  R1: { type: 'choice', body: 'What do you need help with?', options: [{ label: 'Find a rental home', next: 'R2' }, { label: 'Rent out my property', next: 'T1' }] },
  R2: { type: 'choice', attr: 'bhk', set: { lead_type: 'Tenant' }, body: 'What size of home do you need?', options: opts(['1 RK', '1 BHK', '2 BHK', '3 BHK or larger'], 'R3') },
  R3: { type: 'choice', attr: 'budget', body: 'Monthly rent budget?', options: opts(['Up to ₹20,000', '₹20,000 to ₹35,000', '₹35,000 to ₹50,000', 'Above ₹50,000'], 'R4') },
  R4: { type: 'choice', attr: 'area', body: 'Which area do you prefer?', options: areaOptions('R5', 'R4x') },
  R4x: { type: 'ask', attr: 'area', input: 'text', placeholder: 'Area name', body: 'Please type the area name.', next: 'R5' },
  R5: { type: 'choice', attr: 'timeline', body: 'When do you want to move in?', options: timeline('R_NAME', ['Within 15 days', 'Within 1 month', 'Later']) },
  ...closing('R', 'You are looking to rent, $lead_name:\n\n🏠 $bhk\n💰 $budget / month\n📍 $area\n⏰ $timeline\n📞 $phone', 'R2'),
  T1: { type: 'choice', attr: 'property_type', set: { lead_type: 'Landlord' }, body: 'What do you want to rent out?', options: opts(['1 RK', '1 BHK', '2 BHK', '3 BHK or larger', 'Shop or office'], 'T2') },
  T2: { type: 'ask', attr: 'property_details', input: 'text', placeholder: 'e.g. Sunrise CHS, Majiwada', body: 'Building name and area?\n\nExample: Sunrise CHS, Majiwada', next: 'T3' },
  T3: { type: 'ask', attr: 'expected_price', input: 'text', placeholder: 'e.g. 32,000', body: 'Expected monthly rent? Example: 32,000', next: 'T4' },
  T4: { type: 'choice', attr: 'timeline', body: 'When will it be available?', options: timeline('T_NAME', ['Available now', 'Within 1 month', 'Later']) },
  ...closing('T', 'You want to rent out, $lead_name:\n\n🏠 $property_type\n📍 $property_details\n💰 $expected_price / month\n⏰ $timeline\n📞 $phone', 'T1'),

  // Commercial
  C1: { type: 'choice', attr: 'need', set: { lead_type: 'Commercial' }, body: 'What would you like to do with a shop or office?', options: opts(['Buy', 'Take on rent', 'Sell or rent out'], 'C2') },
  C2: { type: 'choice', attr: 'property_type', body: 'What type of property?', options: opts(['Shop', 'Office', 'Showroom', 'Godown or industrial'], 'C3') },
  C3: { type: 'ask', attr: 'property_details', input: 'text', placeholder: 'e.g. Naupada, 300 sq ft, 80 lakh', body: 'Area, size and budget or price in one line.\n\nExample: Naupada, 300 sq ft, 80 lakh', next: 'C4' },
  C4: { type: 'choice', attr: 'timeline', body: 'What is your timeline?', options: timeline('C_NAME', ['Within 1 month', 'In 1 to 3 months', 'Just exploring']) },
  ...closing('C', 'Here is your requirement, $lead_name:\n\n🏢 $property_type: $need\n📍 $property_details\n⏰ $timeline\n📞 $phone', 'C1'),

  // NRI
  N1: { type: 'choice', attr: 'need', set: { lead_type: 'NRI' }, body: 'We help clients living outside India. What do you need?', options: opts(['Buy', 'Sell', 'Documents or POA'], 'N2') },
  N2: { type: 'ask', attr: 'country', input: 'text', placeholder: 'e.g. UAE', body: 'Which country do you live in?', next: 'N3' },
  N3: { type: 'ask', attr: 'property_details', input: 'text', placeholder: 'e.g. 2 BHK, Kolshet Road, up to 2 Cr', body: 'Describe the property or your requirement in one line.\n\nExample: 2 BHK, Kolshet Road, up to 2 Cr', next: 'N4' },
  N4: { type: 'ask', attr: 'call_time', input: 'text', placeholder: 'e.g. 8–10 PM IST', body: 'Good time to call you (India time)?', next: 'N_NAME' },
  ...closing('N', 'Here are your details, $lead_name:\n\n🌍 $country\n📝 $need: $property_details\n🕐 Call time: $call_time\n📞 $phone', 'N1'),

  // Site visit
  V1: { type: 'ask', attr: 'visit_property', set: { lead_type: 'Site visit' }, input: 'text', placeholder: 'Building, area or BHK', body: 'Which property would you like to visit? Building name, area, or just BHK and area.', next: 'V2' },
  V2: {
    type: 'choice',
    attr: 'visit_day',
    body: 'Which day suits you?',
    options: [
      { label: 'Today', next: 'V3', tag: 'Hot' },
      { label: 'Tomorrow', next: 'V3', tag: 'Hot' },
      { label: 'This weekend', next: 'V3', tag: 'Hot' },
      { label: 'Next week', next: 'V3', tag: 'Warm' },
    ],
  },
  V3: { type: 'choice', attr: 'visit_time', body: 'What time works best?', options: opts(['10 AM to 1 PM', '1 PM to 4 PM', '4 PM to 7 PM'], 'V_NAME') },
  ...closing('V', 'Your visit request, $lead_name:\n\n📍 $visit_property\n📅 $visit_day, $visit_time\n📞 $phone\n\nThe visit is booked only after our team confirms it.', 'V1'),

  // Question
  Q1: { type: 'ask', attr: 'question', set: { lead_type: 'Enquiry' }, input: 'text', placeholder: 'Type your question', body: 'Sure. Type your question and our team will reply personally.', next: 'Q_NAME' },
  ...closing('Q', 'Your question, $lead_name:\n\n💬 $question\n📞 $phone', 'Q1'),

  DONE: {
    type: 'done',
    body: 'All done! ✅ Our team has received your details and will contact you soon.\n\nWant a faster reply? Continue on WhatsApp or call us.',
  },
};

/** Replaces $attr tokens with saved answers; lines whose tokens are all empty are dropped. */
export function fillTemplate(text: string, attrs: ChatAttrs): string {
  return text
    .split('\n')
    .map((line) => {
      const tokens = line.match(/\$[a-z_]+/g);
      if (!tokens) return line;
      const values = tokens.map((t) => attrs[t.slice(1)]?.trim() ?? '');
      if (values.every((v) => !v)) return null;
      return line.replace(/\$[a-z_]+/g, (t) => attrs[t.slice(1)]?.trim() || '—');
    })
    .filter((l): l is string => l !== null)
    .join('\n')
    .replace(/, —/g, '')
    .replace(/\n{3,}/g, '\n\n');
}

/** 10-digit Indian mobile, or an international number with + and country code. */
export function normalizeChatPhone(raw: string): string | null {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (trimmed.startsWith('+')) return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  if (digits.length === 10 && /^[6-9]/.test(digits)) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2))) return `+${digits}`;
  if (digits.length === 11 && digits.startsWith('0') && /^[6-9]/.test(digits.slice(1))) return `+91${digits.slice(1)}`;
  return null;
}

export function isValidChatName(raw: string): boolean {
  const v = raw.trim();
  return v.length >= 2 && v.length <= 80 && /\p{L}/u.test(v);
}

const LEAD_TYPE_FOR: Record<ChatLeadKind, LeadType> = {
  Buyer: 'buyer',
  Seller: 'seller',
  NRI: 'nri',
  Tenant: 'requirement',
  Landlord: 'general',
  Commercial: 'requirement',
  'Site visit': 'requirement',
  Enquiry: 'general',
};

const BUDGET_RANGES: Record<string, [number | undefined, number | undefined]> = {
  'Up to ₹1 Cr': [undefined, 10_000_000],
  '₹1 Cr to ₹1.5 Cr': [10_000_000, 15_000_000],
  '₹1.5 Cr to ₹2 Cr': [15_000_000, 20_000_000],
  '₹2 Cr to ₹3 Cr': [20_000_000, 30_000_000],
  'Above ₹3 Cr': [30_000_000, undefined],
};

const ATTR_LABELS: Array<[string, string]> = [
  ['need', 'Need'],
  ['property_type', 'Property'],
  ['bhk', 'BHK'],
  ['budget', 'Budget'],
  ['area', 'Area'],
  ['possession', 'Possession'],
  ['property_details', 'Details'],
  ['expected_price', 'Expected price/rent'],
  ['occupancy', 'Status'],
  ['visit_property', 'Visit'],
  ['visit_day', 'Day'],
  ['visit_time', 'Time'],
  ['country', 'Country'],
  ['call_time', 'Call time'],
  ['timeline', 'Timeline'],
  ['loan', 'Loan'],
  ['question', 'Question'],
  ['contact_pref', 'Contact'],
];

/** Readable multi-line brief used for the lead message, Telegram alert and WhatsApp hand-off. */
export function buildChatBrief(attrs: ChatAttrs, tag?: string): string {
  const kind = attrs.lead_type || 'Enquiry';
  const lines = [`Website chat: ${kind}${tag ? ` (${tag})` : ''}`];
  for (const [key, label] of ATTR_LABELS) {
    const v = attrs[key]?.trim();
    if (v) lines.push(`${label}: ${v}`);
  }
  return lines.join('\n');
}

/** Payload for POST /api/leads (channel "chat" uses the chat schema: email optional). */
export function buildChatLeadPayload(attrs: ChatAttrs, tag?: string): Record<string, string | boolean | number> {
  const kind = (attrs.lead_type as ChatLeadKind) || 'Enquiry';
  const payload: Record<string, string | boolean | number> = {
    channel: 'chat',
    lead_type: LEAD_TYPE_FOR[kind] ?? 'general',
    full_name: attrs.lead_name?.trim() ?? '',
    phone: attrs.phone ?? '',
    message: buildChatBrief(attrs, tag).slice(0, 2000),
    consent: true,
    source: 'website_chat',
  };
  const area = attrs.area && attrs.area !== 'Anywhere in Thane' && attrs.area !== 'Other area' ? attrs.area : undefined;
  if (area) payload.preferred_locality = area.slice(0, 100);
  if (attrs.bhk && attrs.bhk !== 'Not decided yet') payload.bhk = attrs.bhk.slice(0, 40);
  if (attrs.property_type) payload.property_type = attrs.property_type.slice(0, 80);
  if (attrs.country) payload.country_of_residence = attrs.country.slice(0, 100);
  if (kind === 'Buyer' && attrs.budget && BUDGET_RANGES[attrs.budget]) {
    const [min, max] = BUDGET_RANGES[attrs.budget]!;
    if (min !== undefined) payload.budget_min = min;
    if (max !== undefined) payload.budget_max = max;
  }
  return payload;
}
