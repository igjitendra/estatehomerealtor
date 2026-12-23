# Architecture & Deployment Platform Decision

## Rendering Architecture
Astro 7 runs in `output: 'server'` mode backed by **Cloudflare Workers (`@astrojs/cloudflare` v15)** so live Supabase inventory, property search filtering, `/sitemap.xml`, lead capture (`POST /api/leads/`), and the protected `/admin/` console reflect changes immediately without requiring full rebuilds. Static assets (`_astro/*`, `favicon.svg`, `robots.txt`) are served directly from Cloudflare's edge network with long-lived immutable caching headers via `public/_headers`.

## Primary Deployment Platform Choice
**Selected Platform: Cloudflare Workers (via `@astrojs/cloudflare` v15 and `cf` CLI)**
- Why: Aligns directly with the prompt's preference for Cloudflare, offers zero cold-start edge SSR close to Mumbai (`BOM` PoP), generous free/low-cost tier suited for a ₹5,000–₹10,000/month marketing budget, native static asset serving, and built-in security/DDoS protection.
- Note: `@astrojs/cloudflare` v15 replaces legacy Wrangler config and Cloudflare Pages with Cloudflare Workers and `cloudflare.config.ts` (`cf` package).
- Alternative: Vercel (`@astrojs/vercel`) can be swapped in if a future Node-only integration is needed.

## Security Boundaries
1. **Browser Code**: Zero service-role keys, webhook secrets, or email API keys ever reach the client.
2. **Confidential Seller Data**: Stored in `public.property_private_details` with RLS restricted strictly to `super_admin`, `admin`, and `sales`.
3. **Public Lead Ingestion**: Goes strictly through `POST /api/leads/` (honeypot + IP rate limit + optional Turnstile + Zod validation + 5-minute dedup hash + server-side service-role insert). Direct anonymous inserts into `public.leads` are blocked by RLS.
4. **Markdown CMS**: Blog articles are rendered through `renderSafeMarkdown()` which escapes raw HTML and blocks unsafe URI schemes (`javascript:`).
