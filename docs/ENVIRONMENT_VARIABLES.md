# Environment Variables Reference

Copy `.env.example` to `.env` locally (and `.dev.vars` for Cloudflare local runtime).

| Variable | Required | Scope | Purpose |
| :--- | :--- | :--- | :--- |
| `PUBLIC_SITE_URL` | Yes | Public | Canonical production HTTPS origin |
| `PUBLIC_SUPABASE_URL` | Yes | Public | Supabase project URL |
| `PUBLIC_SUPABASE_ANON_KEY` | Yes | Public | Supabase anon key (RLS protected) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (for leads) | Server only | Lead inserts & admin server operations |
| `PUBLIC_BUSINESS_NAME` | Pre-launch | Public | Agency display name |
| `PUBLIC_BUSINESS_PHONE` | Pre-launch | Public | Verified phone number |
| `PUBLIC_WHATSAPP_NUMBER` | Pre-launch | Public | WhatsApp number (with country code) |
| `PUBLIC_BUSINESS_EMAIL` | Pre-launch | Public | Verified contact email |
| `PUBLIC_OFFICE_ADDRESS` | Pre-launch | Public | Verified Mumbai office address |
| `PUBLIC_MAHARERA_AGENT_ID` | Optional | Public | Verified MahaRERA agent registration |
| `PUBLIC_ALLOW_DEMO_DATA` | No (`false`) | Public | Local preview guard only |
| `PUBLIC_TURNSTILE_SITE_KEY` | Optional | Public | Cloudflare Turnstile widget key |
| `TURNSTILE_SECRET_KEY` | Optional | Server only | Cloudflare Turnstile server verification |
| `N8N_WEBHOOK_URL` | Optional | Server only | Server-side n8n webhook endpoint |
| `N8N_WEBHOOK_SECRET` | Optional | Server only | Shared secret sent as `X-Webhook-Secret` |
| `EMAIL_PROVIDER_API_KEY` | Optional | Server only | Resend-compatible email notification key |
| `EMAIL_FROM_ADDRESS` | Optional | Server only | Verified sender email |
| `EMAIL_NOTIFY_TO` | Optional | Server only | Team recipient email(s), comma-separated |
| `PUBLIC_GA4_ID` | Optional | Public | GA4 Measurement ID (consent-gated) |
| `PUBLIC_GTM_ID` | Optional | Public | GTM Container ID (consent-gated) |
| `PUBLIC_META_PIXEL_ID` | Optional | Public | Meta Pixel ID (consent-gated) |
| `PUBLIC_GOOGLE_SITE_VERIFICATION` | Optional | Public | Google Search Console meta token |
| `PUBLIC_BING_SITE_VERIFICATION` | Optional | Public | Bing Webmaster meta token |
