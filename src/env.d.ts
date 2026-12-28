/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_SITE_URL?: string;
  readonly PUBLIC_BUSINESS_NAME?: string;
  readonly PUBLIC_BUSINESS_TAGLINE?: string;
  readonly PUBLIC_BUSINESS_PHONE?: string;
  readonly PUBLIC_BUSINESS_PHONE_SECONDARY?: string;
  readonly PUBLIC_WHATSAPP_NUMBER?: string;
  readonly PUBLIC_BUSINESS_EMAIL?: string;
  readonly PUBLIC_OFFICE_ADDRESS?: string;
  readonly PUBLIC_OFFICE_CITY?: string;
  readonly PUBLIC_OFFICE_STATE?: string;
  readonly PUBLIC_OFFICE_PINCODE?: string;
  readonly PUBLIC_GOOGLE_MAPS_EMBED_URL?: string;
  readonly PUBLIC_MAHARERA_AGENT_ID?: string;
  readonly PUBLIC_BUSINESS_HOURS?: string;
  readonly PUBLIC_ALLOW_DEMO_DATA?: string;
  readonly PUBLIC_SUPABASE_URL?: string;
  readonly PUBLIC_SUPABASE_ANON_KEY?: string;
  readonly PUBLIC_TURNSTILE_SITE_KEY?: string;
  readonly PUBLIC_GA4_ID?: string;
  readonly PUBLIC_GTM_ID?: string;
  readonly PUBLIC_META_PIXEL_ID?: string;
  readonly PUBLIC_GOOGLE_SITE_VERIFICATION?: string;
  readonly PUBLIC_BING_SITE_VERIFICATION?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
