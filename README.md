# Mumbai & Thane Real Estate Platform

A complete, SEO-focused, security-hardened real estate consultancy platform for **Mumbai’s Central Suburbs & Thane, Maharashtra, India** (Thane, New Thane, Mulund, Bhandup, Kanjurmarg, Vikhroli, Powai and Chembur).

Built with **Astro 7**, **TypeScript (strict)**, **Tailwind CSS v4**, **Supabase (PostgreSQL + Auth + Storage + RLS)**, and **Cloudflare Workers (`@astrojs/cloudflare` v15)**.

## Quick Start

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:4321`.

## Key Commands

- `npm run dev` — Start local Astro dev server
- `npm run typecheck` — Run `astro check && tsc --noEmit`
- `npm run lint` — Run ESLint across TS/JS/MJS files
- `npm run test` — Run Vitest unit & validation suites
- `npm run validate:seo` — Run static SEO & secret-leak checks
- `npm run build` — Build production bundle
- `npm run deploy` — Build & deploy to Cloudflare Workers (`cf deploy --prebuilt`)

## Important Pre-Launch Safeguards

- No business name, address, phone number, WhatsApp number, MahaRERA ID, testimonial, or property listing has been fabricated.
- Enter verified business details in `.env` / Cloudflare secrets or via `/admin/settings/`.
- Run `supabase/migrations/20261223000001_initial_schema.sql` and `20261223000002_rls_and_storage.sql` before accepting live enquiries or enabling `/admin/`.
- See the `docs/` folder for full architecture, database, SEO, admin, deployment, n8n, and content guides.
