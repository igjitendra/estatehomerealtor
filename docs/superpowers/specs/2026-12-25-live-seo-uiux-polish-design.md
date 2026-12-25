# Design Spec: Live SEO Origin Resilience, Cloudflare Config Sync & UI/UX Polish

**Date:** 2026-12-25
**Target Branch:** `main`
**Domain:** `https://estatehomerealtor.com`

## 1. Intent & Why

The first deployment on `https://estatehomerealtor.com/` is live, and Google Search Console verified domain ownership via DNS TXT. However, inspecting the live deployment revealed two concrete problems before connecting Supabase:

1. **Google Search Console reported `31 errors` on `/sitemap.xml`:** Without `PUBLIC_SITE_URL` configured in Cloudflare Workers Builds/Runtime, `src/config/site.ts` falls back to `http://localhost:4321`, emitting `localhost:4321` URLs across `/sitemap.xml`, `<link rel="canonical">`, Open Graph `og:url`, and JSON-LD nodes. `public/robots.txt` also uses a relative `/sitemap.xml` reference, and `cloudflare.config.ts` still uses the starter name `central-mumbai-real-estate` while the deployed project uses `estatehomerealtor`.
2. **Public Frontend UI/UX & Buyer Flow Polish:** Now that public pages are live ahead of DB inventory, visitors currently encounter templated `01..08` markers on non-sequential locality cards, repetitive `→` link suffixes, hidden top-level access to the new `/calculators/` and `/compare/` buyer tools, a developer-facing empty-database notice on `/buy/`, and potential overlap between mobile sticky CTA, compare shortlist bar, and analytics consent banner.

## 2. Two-Pass Design Direction (`frontend-design`)

- **Palette & Identity:** Preserve the Central Mumbai consultancy palette — Deep Harbour Navy (`#081322`, `#0B192C`), Warm Limestone Cream (`#F9F7F3`, `#F0ECE3`), Sand Hairline (`#E2DCD0`), Charcoal Ink (`#171D24`), and Burnished Gold (`#A68446` / `#C8A96E`) with Emerald (`#16653F`) for WhatsApp & verified actions.
- **Typography:** Editorial Serif (`Lora`) with sans body (`Plus Jakarta Sans` + `Noto Sans Devanagari`) and `tabular-nums` for INR budgets and carpet areas.
- **Anti-Template Self-Critique Fixes:**
  - Remove artificial step numbering (`01`–`08`) from non-sequential locality cards; keep step numbers strictly on the chronological 4-step buying process.
  - Remove repetitive `→` characters appended to links/buttons.
  - Replace repeating identical card shadows in `Browse by Category` with a structured architectural hairline grid.
  - Replace passive empty-state boilerplate with an interactive Central Mumbai **Pocket Matcher** on `/` and buyer-focused consultation actions in `/buy/`.

## 3. Scope, Constraints & Approaches

### Approaches Considered

1. **Env-only fix (no code origin fallback):** Require manual `PUBLIC_SITE_URL` in both Cloudflare Build & Runtime settings. *Rejected* as sole fix because any preview, staging, or unconfigured runtime deployment silently regresses back to `localhost:4321`.
2. **Request-origin resolution + production default + env override (Chosen):** Explicit non-placeholder `PUBLIC_SITE_URL` wins first; otherwise derive origin from the incoming HTTP request (`https://estatehomerealtor.com` normalized cleanly across `www`/apex), falling back to `https://estatehomerealtor.com` in production and `http://localhost:4321` locally. Guarantees zero `localhost:4321` leaks in production SSR, canonical tags, JSON-LD, or `/sitemap.xml` while still honoring Cloudflare environment variables and preview URLs.

### Non-Goals & Guardrails

- **Zero Fabrication:** Never invent property listings, prices, landmarks, travel minutes, testimonials, or unverified MahaRERA IDs.
- **Admin & DB untouched:** Supabase migrations, RLS policies, and `/api/leads` contracts remain unchanged.
- **Public Route Compatibility:** Preserve all existing routes, URLs, form fields, `data-compare-*` attributes, and `scripts/seo/validate-seo.mjs` invariants.

## 4. Planned Deliverables

1. **SEO Origin Resolution & Cloudflare Sync:** Pure `resolveSiteUrl()` in `src/config/site.ts`, request-URL plumbing across `queries.ts`, layouts, `sitemap.xml.ts`, and pages; absolute sitemap URL in `public/robots.txt`; updated defaults in `astro.config.mjs` and `cloudflare.config.ts`.
2. **Top-Level Tool Discovery & Quick Filters:** Add `Calculators` to `PRIMARY_NAV_ITEMS`, expose desktop utility & mobile popover access to `/compare/` (with live shortlist badge), and add `HERO_QUICK_FILTERS` preset chips below the hero search controls.
3. **Micro-Market Cards & Locality Briefs:** Add verified qualitative `LOCALITY_HIGHLIGHTS` (transit corridor & typical housing stock aligned with `CORE_LOCALITIES` copy) in `src/config/localities.ts`, redesign `LocalityCard.astro`, and add a quick Micro-Market Brief strip to `properties-in-[locality]/index.astro`.
4. **Homepage & Empty Search UX Upgrade:** Architectural hairline category grid, interactive pocket selector inside the Featured Inventory fallback block, and buyer-safe empty state messaging in `PropertyResultsGrid.astro`.
5. **Mobile Bar Stacking & Live Compare Count Sync:** Coordinate `CompareBar.astro` and `ConsentBanner.astro` offsets on narrow mobile viewports and sync `[data-header-compare-count]` on shortlist mutations.
