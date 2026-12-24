# Estate Home Realtor — Buyer Features, Video Tour, Turnstile & Admin CRUD Design

**Date:** 2026-12-24  
**Status:** Approved by user  
**Target Repo:** Central Mumbai Real Estate Consultancy Platform (Astro 7, TypeScript strict, Tailwind CSS v4, Supabase, Cloudflare Workers)

---

## 1. Intent & Why

The core public site, lead ingestion API, database schema, and initial admin console are implemented, but high-intent Central Mumbai buyers (`₹1 Cr – ₹3 Cr+`) lack interactive financial/comparison tools and property video tours, while the 2–3 person internal team cannot yet edit existing properties, manage uploaded photos, update site visit statuses, track lead notes/logs, or activate Cloudflare Turnstile cleanly.

This upgrade turns the platform into a complete, self-service consultancy product:
- Buyers can estimate monthly EMI + Maharashtra landed cost, compare shortlisted flats side-by-side, and watch safe embedded property video tours.
- Staff can run day-to-day operations entirely inside `/admin/` without manual SQL edits.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **EMI & Maharashtra Stamp Duty / Landed Cost Calculator**: Dedicated `/calculators/` route + contextual calculator widget on `/property/[slug]/` pre-filled with the property's price and construction status.
2. **Shortlist & Side-by-Side Compare**: Browser `localStorage`-backed shortlist (up to 4 listings), floating bottom compare bar, `/compare/` comparison page with carpet-area price/sq ft and WhatsApp shortlist sharing.
3. **Property Video Tour**: Support verified external video tour URLs (YouTube, Vimeo, Cloudflare Stream) via new `properties.video_url` column, admin input, and privacy-enhanced responsive embed on `/property/[slug]/`.
4. **Turnstile Client Fix**: Load Cloudflare Turnstile `api.js` once when `PUBLIC_TURNSTILE_SITE_KEY` is configured and map `cf-turnstile-response` to `turnstile_token` in [LeadForm.astro](file:///storage/emulated/0/MT2/estate-home-realtor/src/components/forms/LeadForm.astro).
5. **Complete Admin CRUD & `/new-projects/` Alignment**:
   - `/admin/properties/`: Edit existing properties, delete/set-featured uploaded property images.
   - `/admin/site-visits/`: Update `visit_status` (`requested`, `confirmed`, `rescheduled`, `completed`, `cancelled`, `no_show`) and notes.
   - `/admin/leads/`: Edit `internal_notes`, `assigned_to` (for `super_admin`/`admin`), and view `activity_logs`.
   - `/admin/projects/` & `/admin/blog/`: Edit and archive/delete existing builder projects and blog articles.
   - `/new-projects/`: Display published `builder_projects` cards alongside new-launch `properties`.

### Non-Goals
- No buyer user accounts / server-side saved favorites (shortlist stays client-side in `localStorage`).
- No raw MP4 video file uploads into Supabase Storage.
- No hardcoded or claimed live government/bank rates as guaranteed legal figures — calculator rates remain editable with explicit legal/CA verification disclaimers.
- No staff user invitation/role management UI in this scope (`profiles.role` promotion stays SQL-controlled).

### Anti-Goals
- Never expose private seller details (`property_private_details`) to `content_editor` or public routes.
- Never allow arbitrary iframe/HTML URLs in `video_url` (strict HTTPS allowlist only).
- Never invent property prices, landmarks, or MahaRERA verification flags.

---

## 3. Constraints

- **Stack**: Astro 7 SSR (`@astrojs/cloudflare` v15), TypeScript (`astro/tsconfigs/strictest`, `noUncheckedIndexedAccess`), Tailwind CSS v4, Zod v4, Vitest, ESLint.
- **Visual Design**: Preserve existing editorial luxury aesthetic (`--color-navy-950` `#081322`, `--color-navy-900` `#0b192c`, `--color-gold-500` `#a68446`, `--color-cream` `#f9f7f3`, `Lora` serif + `Plus Jakarta Sans`).
- **Accessibility & Mobile**: WCAG 2.1 AA contrast, minimum 48px touch targets, semantic landmarks, zero clash between floating Compare pill and mobile sticky CTA bar (`MobileCtaBar.astro` sits at `bottom-0 md:hidden`, so floating Compare pill sits above it on mobile).
- **Security**: `checkOrigin: true` stays enabled; all new admin endpoints enforce `getAuthenticatedStaff(...)` with matching RBAC roles; zero client-side exposure of `SUPABASE_SERVICE_ROLE_KEY`.

---

## 4. Approaches Considered & Selected Decisions

### Approach 1 — Video Tour Storage
- **Option A (Selected): Allowlisted External Video Embeds (`video_url`)** — Admin pastes YouTube (`youtube.com`, `youtu.be`), Vimeo, or Cloudflare Stream `https://` URLs; parsed via a strict server/client allowlist helper into `youtube-nocookie.com` / `player.vimeo.com` / Stream iframe embeds. Zero Supabase Storage bloat, fast streaming on mobile networks.
- **Option B (Rejected): Direct MP4 Upload to Supabase Storage** — Hits 5–10 MB bucket ceilings quickly and degrades mobile page loads.

### Approach 2 — Calculator Architecture
- **Option A (Selected): Pure TypeScript Math Engine (`src/lib/calculators.ts`) + Shared `CalculatorWidget.astro`** — Pure functions tested directly with Vitest, rendered cleanly in `/calculators/` and embedded on `/property/[slug]/` with pre-filled values and editable Stamp Duty / Interest / GST inputs.
- **Option B (Rejected): Standalone page only** — Misses high-intent buyers already inspecting a specific flat's price.

### Approach 3 — Shortlist / Compare Storage
- **Option A (Selected): Browser `localStorage` (`cm_shortlist_v1`, max 4 items) + Pure Helper (`src/lib/compare.ts`)** — Zero login friction, instant state across `/buy/`, `/properties-in-[locality]/`, `/property/[slug]/`, and `/compare/`, plus WhatsApp shortlist export.
- **Option B (Rejected): Cookie/DB session persistence** — Adds cookie bloat and server state without buyer accounts.

---

## 5. Technical Design & Module Boundaries

1. **Database Migration (`supabase/migrations/20261224000001_property_video_url.sql`)**
   - `ALTER TABLE public.properties ADD COLUMN IF NOT EXISTS video_url TEXT;`
   - No RLS policy changes needed (`properties` already exposes published non-demo columns via explicit projection in `PUBLIC_PROPERTY_COLUMNS`; `site_visits` already permits `can_manage_leads()` to update rows).

2. **Pure Libraries (`src/lib/`)**
   - `src/lib/calculators.ts`: `calculateMonthlyEmi(...)`, `calculateMaharashtraLandedCost(...)` with editable stamp duty rate (defaults: Male `6%`, Female `5%`, Joint `5.5%`), registration fee (`1%` capped at `₹30,000`), optional under-construction GST (`5%` default, editable), and edge-case clamping.
   - `src/lib/compare.ts`: `ShortlistItem` interface, `addToShortlist`, `removeFromShortlist`, `toggleShortlist`, `computeCarpetPricePerSqft`, `buildShortlistWhatsAppMessage`, safe `localStorage` read/write wrappers.
   - `src/lib/video.ts`: `parseSafeVideoEmbed(url)` returning `{ provider, embedUrl, originalUrl } | null` for allowlisted HTTPS video hosts only.
   - `src/lib/validation/schemas.ts`: Add `video_url` validation (empty or valid `parseSafeVideoEmbed`), `siteVisitUpdateSchema`, and reuse `propertyUpsertSchema` / `blogUpsertSchema`.

3. **Public Components & Pages**
   - `src/components/calculators/CalculatorWidget.astro` + `src/pages/calculators/index.astro`
   - `src/components/property/CompareBar.astro` + `src/pages/compare/index.astro`
   - Updates to `PropertyCard.astro`, `property/[slug]/index.astro` (Compare button, Video Tour embed, Calculator widget, 1-click Share/Copy button), `new-projects/index.astro` (published `builder_projects` grid + new launch listings), `Header.astro`, `Footer.astro`, `sitemap.xml.ts` (include `/calculators/`, `/compare/`, and starter guides fallback + paginated properties up to 500).
   - `LeadForm.astro`: Load Turnstile `api.js` once when `turnstileSiteKey` is set; copy `cf-turnstile-response` into `turnstile_token` before `fetch`.

4. **Admin APIs & UI (`src/pages/api/admin/` & `src/pages/admin/`)**
   - **RBAC Alignment (matching `docs/ADMIN_GUIDE.md` & `20261223000002_rls_and_storage.sql`)**:
     - Deleting (`DELETE` endpoints including storage image deletion and project/blog/property deletions) and mutating `public.builders` remain restricted to `['super_admin', 'admin']`.
     - `content_editor` retains create/edit access (`POST`/`PATCH` on properties, setting featured property image, uploading images, editing existing-builder projects via `builder_id` selection, editing localities, editing/archiving blog drafts via `PATCH`), while Delete/Archive buttons and new-builder creation are hidden from `content_editor` in the Admin UI.
   - `GET /api/admin/properties/[id].ts`: Return property, amenities, images, and (for `super_admin`/`admin`) private details so `/admin/properties/` can populate an Edit mode (`PATCH`). Preserve existing `published_at` when updating an already-published listing.
   - `PATCH` (`['super_admin', 'admin', 'content_editor']`) & `DELETE` (`['super_admin', 'admin']`) `/api/admin/properties/images/[id].ts`: Set featured image (clearing sibling `is_featured` flags) or delete image record + storage file.
   - `PATCH /api/admin/site-visits/[id].ts`: Update `visit_status` and `notes` (`super_admin`, `admin`, `sales`) and append an entry to `activity_logs` without mutating `leads.lead_status`.
   - `PATCH` (`can_manage_content`) & `DELETE` (`super_admin`, `admin`) `/api/admin/projects/[id].ts`: Update builder project (using existing `builder_id`, or allowing `builder_name` upsert only for `super_admin`/`admin`) or archive/delete builder project.
   - `PATCH` (`can_manage_content`) & `DELETE` (`super_admin`, `admin`) `/api/admin/blog/[id].ts`: Update or archive/delete blog post.
   - Admin UI upgrades in `/admin/properties/` (Edit mode + image delete/set-featured + video URL + missing spec fields like bathrooms/balconies/built-up area/floor/parking/address/availability), `/admin/site-visits/`, `/admin/leads/` (internal notes, `assigned_to` for `super_admin`/`admin` only, recent `activity_logs`), `/admin/projects/`, and `/admin/blog/`.
   - `/new-projects/`: Query and render published `builder_projects` cards (linking to `official_website_url` when set or `/contact/?project=...`) alongside `ListingView` covering `new_launch` and `builder_project` properties.

---

## 6. Verification Plan

- **Unit Tests (`tests/`)**:
  - `tests/calculators.test.ts`: EMI math (normal, zero interest, invalid inputs), Maharashtra landed cost (male/female/joint, ₹30k registration cap, GST toggle, overrides).
  - `tests/compare.test.ts`: Max-4 shortlist cap, toggle/dedup, carpet-area price/sq ft calculation, WhatsApp shortlist message encoding.
  - `tests/video.test.ts`: YouTube watch/shorts/youtu.be/nocookie conversion, Vimeo conversion, Cloudflare Stream, rejection of `javascript:`, `http:`, and untrusted domains.
  - `tests/validation.test.ts`: `video_url` schema validation, `siteVisitUpdateSchema`, `propertyUpsertSchema`.
- **Static & Build Checks**:
  - `npm run test`
  - `npm run typecheck` (`astro check && tsc --noEmit`)
  - `npm run lint`
  - `npm run validate:seo`
  - `npm run build`
