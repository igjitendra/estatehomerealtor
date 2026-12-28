/**
 * Centralized business & site configuration for Estate Home Realtor.
 * Only user-confirmed details are set as defaults.
 * Unknown details (Maps embed, business hours) stay null until provided.
 */

export interface BusinessConfig {
  siteUrl: string;
  siteName: string;
  hasConfiguredName: boolean;
  ownerName: string;
  tagline: string;
  phone: string | null;
  secondaryPhone: string | null;
  whatsappNumber: string | null;
  email: string | null;
  officeAddress: string | null;
  officeCity: string;
  officeState: string;
  officePincode: string | null;
  googleMapsEmbedUrl: string | null;
  mahareraAgentId: string | null;
  businessHours: string | null;
  ga4Id: string | null;
  gtmId: string | null;
  metaPixelId: string | null;
  googleSiteVerification: string | null;
  bingSiteVerification: string | null;
  turnstileSiteKey: string | null;
  allowDemoData: boolean;
}

const CONFIRMED_BUSINESS_NAME = 'Estate Home Realtor';
const CONFIRMED_OWNER_NAME = 'Vikash Kushwaha';
const CONFIRMED_PHONE = '+91 83819 57745';
const CONFIRMED_SECONDARY_PHONE = '+91 99209 41293';
const CONFIRMED_EMAIL = 'ehrestatehomerealtor@gmail.com';
const CONFIRMED_OFFICE_ADDRESS = 'P10, Ajit Glass Garden Rd, Amrut Nagar, Jogeshwari West';
const CONFIRMED_OFFICE_PINCODE = '400102';
/** From the MahaRERA certificate (Individual agent, valid 23/04/2026 – 22/04/2031). */
export const CONFIRMED_MAHARERA_AGENT_ID = 'A011172600250';
/** Name exactly as printed on the MahaRERA certificate (spelling differs from the site owner name). */
export const CONFIRMED_MAHARERA_AGENT_NAME = 'Vikas Kushwaha';
export const MAHARERA_PORTAL_URL = 'https://maharera.maharashtra.gov.in/';
export const DEFAULT_PRODUCTION_SITE_URL = 'https://estatehomerealtor.com';

const PLACEHOLDER_SITE_URLS = new Set([
  'http://localhost:4321',
  'http://127.0.0.1:4321',
  'https://example.com',
  'http://example.com',
]);

function clean(value: string | undefined | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (trimmed.includes('PLACEHOLDER') || trimmed.startsWith('[')) return null;
  return trimmed;
}

function normalizeHttpOrigin(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (host === 'estatehomerealtor.com' || host === 'www.estatehomerealtor.com') {
      return DEFAULT_PRODUCTION_SITE_URL;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Resolves the canonical site base URL: honors explicit non-placeholder env config,
 * falls back to the incoming request origin in SSR (preventing localhost:4321 leaks),
 * and defaults to the production domain in production environments.
 */
export function resolveSiteUrl(
  configuredUrl: string | undefined | null,
  requestUrl?: string | URL | null,
  isProd = false,
): string {
  const cleanedConfigured = clean(configuredUrl)?.replace(/\/+$/, '');
  if (cleanedConfigured && !PLACEHOLDER_SITE_URLS.has(cleanedConfigured.toLowerCase())) {
    const normalized = normalizeHttpOrigin(cleanedConfigured);
    if (normalized) return normalized;
  }

  if (requestUrl) {
    const normalizedRequest = normalizeHttpOrigin(String(requestUrl));
    if (normalizedRequest) return normalizedRequest;
  }

  return isProd ? DEFAULT_PRODUCTION_SITE_URL : 'http://localhost:4321';
}

export function getBusinessConfig(
  overrides?: Partial<{
    business_name: string | null;
    tagline: string | null;
    phone: string | null;
    secondary_phone: string | null;
    whatsapp_number: string | null;
    email: string | null;
    office_address: string | null;
    city: string | null;
    state: string | null;
    pincode: string | null;
    google_maps_embed_url: string | null;
    maharera_agent_id: string | null;
    business_hours: string | null;
  }> | null,
  requestUrl?: string | URL | null,
): BusinessConfig {
  const env =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env
      : ({} as Record<string, string | undefined>);
  const penv =
    typeof process !== 'undefined' && process.env
      ? process.env
      : ({} as Record<string, string | undefined>);

  const allowDemoRaw = (env.PUBLIC_ALLOW_DEMO_DATA ?? penv.PUBLIC_ALLOW_DEMO_DATA ?? '').toLowerCase();
  const isProd = Boolean(env.PROD) || penv.NODE_ENV === 'production';
  const siteUrl = resolveSiteUrl(env.PUBLIC_SITE_URL ?? penv.PUBLIC_SITE_URL, requestUrl, isProd);

  // If caller explicitly passed { business_name: null }, treat as unconfigured (for strict JSON-LD checks/tests)
  const explicitNullName = overrides !== undefined && overrides !== null && overrides.business_name === null;
  const configuredName = explicitNullName
    ? null
    : clean(overrides?.business_name) ??
      clean(env.PUBLIC_BUSINESS_NAME ?? penv.PUBLIC_BUSINESS_NAME) ??
      CONFIRMED_BUSINESS_NAME;

  return {
    siteUrl,
    siteName: configuredName ?? CONFIRMED_BUSINESS_NAME,
    hasConfiguredName: Boolean(configuredName),
    ownerName: CONFIRMED_OWNER_NAME,
    tagline:
      clean(overrides?.tagline) ??
      clean(env.PUBLIC_BUSINESS_TAGLINE ?? penv.PUBLIC_BUSINESS_TAGLINE) ??
      "Property Advisory for Mumbai's Central Suburbs & Thane",
    phone:
      clean(overrides?.phone) ??
      clean(env.PUBLIC_BUSINESS_PHONE ?? penv.PUBLIC_BUSINESS_PHONE) ??
      CONFIRMED_PHONE,
    secondaryPhone:
      clean(overrides?.secondary_phone) ??
      clean(env.PUBLIC_BUSINESS_PHONE_SECONDARY ?? penv.PUBLIC_BUSINESS_PHONE_SECONDARY) ??
      CONFIRMED_SECONDARY_PHONE,
    whatsappNumber:
      clean(overrides?.whatsapp_number) ??
      clean(env.PUBLIC_WHATSAPP_NUMBER ?? penv.PUBLIC_WHATSAPP_NUMBER) ??
      CONFIRMED_PHONE,
    email:
      clean(overrides?.email) ??
      clean(env.PUBLIC_BUSINESS_EMAIL ?? penv.PUBLIC_BUSINESS_EMAIL) ??
      CONFIRMED_EMAIL,
    officeAddress:
      clean(overrides?.office_address) ??
      clean(env.PUBLIC_OFFICE_ADDRESS ?? penv.PUBLIC_OFFICE_ADDRESS) ??
      CONFIRMED_OFFICE_ADDRESS,
    officeCity:
      clean(overrides?.city) ??
      clean(env.PUBLIC_OFFICE_CITY ?? penv.PUBLIC_OFFICE_CITY) ??
      'Mumbai',
    officeState:
      clean(overrides?.state) ??
      clean(env.PUBLIC_OFFICE_STATE ?? penv.PUBLIC_OFFICE_STATE) ??
      'Maharashtra',
    officePincode:
      clean(overrides?.pincode) ??
      clean(env.PUBLIC_OFFICE_PINCODE ?? penv.PUBLIC_OFFICE_PINCODE) ??
      CONFIRMED_OFFICE_PINCODE,
    googleMapsEmbedUrl:
      clean(overrides?.google_maps_embed_url) ??
      clean(env.PUBLIC_GOOGLE_MAPS_EMBED_URL ?? penv.PUBLIC_GOOGLE_MAPS_EMBED_URL),
    mahareraAgentId:
      clean(overrides?.maharera_agent_id) ??
      clean(env.PUBLIC_MAHARERA_AGENT_ID ?? penv.PUBLIC_MAHARERA_AGENT_ID) ??
      CONFIRMED_MAHARERA_AGENT_ID,
    businessHours:
      clean(overrides?.business_hours) ??
      clean(env.PUBLIC_BUSINESS_HOURS ?? penv.PUBLIC_BUSINESS_HOURS),
    ga4Id: clean(env.PUBLIC_GA4_ID ?? penv.PUBLIC_GA4_ID),
    gtmId: clean(env.PUBLIC_GTM_ID ?? penv.PUBLIC_GTM_ID),
    metaPixelId: clean(env.PUBLIC_META_PIXEL_ID ?? penv.PUBLIC_META_PIXEL_ID),
    googleSiteVerification: clean(
      env.PUBLIC_GOOGLE_SITE_VERIFICATION ?? penv.PUBLIC_GOOGLE_SITE_VERIFICATION,
    ),
    bingSiteVerification: clean(
      env.PUBLIC_BING_SITE_VERIFICATION ?? penv.PUBLIC_BING_SITE_VERIFICATION,
    ),
    turnstileSiteKey: clean(env.PUBLIC_TURNSTILE_SITE_KEY ?? penv.PUBLIC_TURNSTILE_SITE_KEY),
    allowDemoData: !isProd && allowDemoRaw === 'true',
  };
}

/** Returns unique non-empty phone numbers in display order, deduplicating formatting differences. */
export function getPhoneNumbers(config: Pick<BusinessConfig, 'phone' | 'secondaryPhone'>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of [config.phone, config.secondaryPhone]) {
    const trimmed = raw?.trim();
    if (!trimmed) continue;
    const key = trimmed.replace(/\D/g, '') || trimmed;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

/** Formats a display phone number into a safe tel: URI. */
export function toTelHref(phone: string): string {
  return `tel:${phone.replace(/\s+/g, '')}`;
}

/** Returns the single-line full office address when configured, or null if officeAddress is missing. */
export function formatFullOfficeAddress(
  config: Pick<BusinessConfig, 'officeAddress' | 'officeCity' | 'officeState' | 'officePincode'>,
): string | null {
  if (!config.officeAddress) return null;
  const parts = [config.officeAddress, config.officeCity, config.officeState]
    .map((p) => p?.trim())
    .filter((p): p is string => Boolean(p));
  const base = parts.join(', ');
  return config.officePincode ? `${base} ${config.officePincode}` : base;
}

/** Owner portrait, confirmed by the user on 2026-12-26. Set to null to fall back to an initials avatar. */
export const OWNER_PHOTO_URL: string | null = '/images/owner-vikash-kushwaha-office-avatar.webp';
/** Larger 3:4 portrait used in the homepage advisor card. */
export const OWNER_PORTRAIT_URL: string | null = '/images/owner-vikash-kushwaha-office.webp';

/**
 * Locality cover photos. Add only owned or licensed images, e.g.
 * `thane: '/images/localities/thane.webp'`. Missing entries fall back to a skyline graphic.
 */
export const LOCALITY_IMAGES: Partial<Record<string, string>> = {};

export const PRIMARY_NAV_ITEMS = [
  { label: 'Buy', href: '/buy/' },
  { label: 'New Projects', href: '/new-projects/' },
  { label: 'Resale', href: '/resale/' },
  { label: 'Sell', href: '/sell/' },
  { label: 'NRI Services', href: '/nri-property-services/' },
  { label: 'Calculators', href: '/calculators/' },
  { label: 'Guides', href: '/blog/' },
] as const;

export const HERO_QUICK_FILTERS = [
  { label: '2 BHK in Thane', href: '/buy/?locality=thane&bedrooms=2' },
  { label: 'Mulund Homes', href: '/buy/?locality=mulund' },
  { label: 'Ready to Move', href: '/ready-to-move/' },
  { label: '₹1 Cr – ₹2 Cr', href: '/buy/?min_price=10000000&max_price=20000000' },
  { label: 'Powai Homes', href: '/properties-in-powai/' },
  { label: 'EMI & Stamp Duty', href: '/calculators/' },
] as const;

export const PROPERTY_CATEGORY_NAV = [
  { label: 'Residential Properties', href: '/residential/' },
  { label: 'Commercial Properties', href: '/commercial/' },
  { label: 'Ready-to-Move', href: '/ready-to-move/' },
  { label: 'Under Construction', href: '/under-construction/' },
  { label: 'New Builder Projects', href: '/new-projects/' },
  { label: 'Resale Properties', href: '/resale/' },
] as const;

export const BUDGET_PRESETS = [
  { label: '₹1 Cr – ₹1.5 Cr', min: 10000000, max: 15000000 },
  { label: '₹1.5 Cr – ₹2 Cr', min: 15000000, max: 20000000 },
  { label: '₹2 Cr – ₹3 Cr', min: 20000000, max: 30000000 },
  { label: '₹3 Cr – ₹5 Cr', min: 30000000, max: 50000000 },
  { label: '₹5 Cr+', min: 50000000, max: undefined },
] as const;

export const BLOG_CATEGORIES = [
  'Mumbai & Thane Property Guides',
  'Locality Guides',
  'Home Buying Guides',
  'Resale Property Guides',
  'New Builder Projects',
  'Investment Guides',
  'NRI Property Guides',
  'Property Selling Guides',
] as const;

export const LOCALITY_TAGS: Record<string, string> = {
  thane: 'City of Lakes',
  'new-thane': 'Growth Corridor',
  mulund: 'Family Suburb',
  bhandup: 'Emerging Suburb',
  kanjurmarg: 'Near Powai',
  vikhroli: 'Planned Suburb',
  powai: 'Lakeside Living',
  chembur: 'Established Suburb',
};
