# Deployment Guide (Cloudflare Workers)

## 1. Prepare Supabase
1. Create a Supabase project (select **Mumbai `ap-south-1`** region for low latency).
2. Run both SQL migrations in `supabase/migrations/` in order.
3. Run `supabase/seed.sql` to populate the 8 service-area localities (Mumbai’s Central Suburbs & Thane).
4. Create your admin user in Supabase Auth and promote to `super_admin` in `public.profiles`.

## 2. Configure Cloudflare Environment Variables & Secrets
- Public build-time vars: `PUBLIC_SITE_URL`, `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, `PUBLIC_BUSINESS_*`, optional analytics/Turnstile site keys.
- Encrypted Worker secrets (NEVER put in `cloudflare.config.ts` or Git):
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `N8N_WEBHOOK_URL`, `N8N_WEBHOOK_SECRET` (optional)
  - `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM_ADDRESS`, `EMAIL_NOTIFY_TO` (optional)
  - `TURNSTILE_SECRET_KEY` (optional)

## 3. Deploy
```bash
npm ci
npm run typecheck
npm run test
npm run validate:seo
npx cf build
npx cf deploy --prebuilt --secrets-file .secrets
```

## 4. Custom Domain
Attach your production domain in the Cloudflare Dashboard under **Workers & Pages → Settings → Domains & Routes**, enable HTTPS/TLS, and ensure `PUBLIC_SITE_URL` matches exactly.

## Production Readiness Checklist
- [ ] Real agency name, phone, WhatsApp, email, and address entered.
- [ ] `PUBLIC_ALLOW_DEMO_DATA=false`.
- [ ] All demo properties deleted or left `is_demo = true` / `draft`.
- [ ] Legal pages reviewed by a qualified professional.
- [ ] MahaRERA project & agent numbers verified on official portal.
- [ ] End-to-end test: submit buyer enquiry → confirm saved in Supabase → confirm visible in `/admin/leads/`.
- [ ] Submit `/sitemap.xml` in Google Search Console.
