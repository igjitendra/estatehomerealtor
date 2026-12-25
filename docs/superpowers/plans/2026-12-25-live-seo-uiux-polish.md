# Live SEO Resilience, Cloudflare Config Sync & UI/UX Polish Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate `localhost:4321` canonical/sitemap leaks on `https://estatehomerealtor.com/`, sync Cloudflare config with the deployed project, and elevate buyer UI/UX navigation, locality scannability, empty-inventory guidance, and mobile floating bar ergonomics.

**Architecture:** Introduce a pure `resolveSiteUrl(configuredUrl, requestUrl, isProd)` helper in `src/config/site.ts` threaded through `fetchSiteConfig(requestUrl)` and Astro SSR requests so live pages, JSON-LD, and `sitemap.xml` always emit the live production domain even when runtime `PUBLIC_SITE_URL` isn't configured in Cloudflare Workers. Pair this with focused Astro/Tailwind component refinements using static qualitative presets (`HERO_QUICK_FILTERS`, `LOCALITY_HIGHLIGHTS`) without introducing invented metrics or client frameworks.

**Tech Stack:** Astro 7, TypeScript (strict), Tailwind CSS v4, `@astrojs/cloudflare` v15, Node `node:test` / Vitest, ESLint, `astro-check`.

**Spec:** `docs/superpowers/specs/2026-12-25-live-seo-uiux-polish-design.md`

## Global Constraints

- Zero fabrication: do not invent listings, prices, commute times, testimonials, office addresses, or MahaRERA IDs.
- Keep `npm` (`package-lock.json` present); do not install new packages on Termux.
- Preserve all `data-compare-*` attributes (`PropertyCard.astro` / `CompareBar.astro`), form submission schemas, and `validate-seo.mjs` rules (`public/robots.txt` includes `Disallow: /admin/` and `Sitemap:`; public pages keep `<h1>`; no phone number leaks outside `site.ts` / `index.astro` / `contact`).
- Every UI change must stay keyboard-accessible, >= 44–48px touch targets on interactive controls, and mobile-clean down to 360px viewport width.

## Review Focus

- `PUBLIC_SITE_URL` explicitly set in env (custom staging domain or `https://estatehomerealtor.com/`) overrides incoming `request.url` unless `PUBLIC_SITE_URL` is a placeholder (`http://localhost:4321`, `http://127.0.0.1:4321`, `https://example.com`, `http://example.com`).
- Requests arriving on `http://estatehomerealtor.com`, `https://www.estatehomerealtor.com`, or `https://estatehomerealtor.com` normalize canonical host to `https://estatehomerealtor.com` cleanly without throwing on malformed URLs.
- Header `.header-inner` navigation layout fit check (`syncLayout`) continues to render horizontally on wide viewports and switch cleanly to the popover menu when constrained, with `Calculators` and `Compare` accessible in both modes.
- Mobile floating `CompareBar` (`bottom-[76px]`), `MobileCtaBar` (`bottom-0`), and `ConsentBanner` never overlap or clip off-screen on 360px width when GA4/GTM is active and 1–4 items are shortlisted.
- Existing 74 unit tests + new site-config/locality tests pass with zero skips, zero `tsc` errors, zero `astro-check` errors, and zero ESLint errors.

---

### Task 1: Live Production Origin Resolution, Sitemap/Robots & Cloudflare Config Sync

**Files:**
- Modify: `src/config/site.ts`
- Modify: `src/lib/supabase/queries.ts`
- Modify: `src/layouts/PublicLayout.astro`
- Modify: `src/layouts/AdminLayout.astro`
- Modify: `src/pages/sitemap.xml.ts`
- Modify: `src/pages/index.astro`, `src/pages/property/[slug]/index.astro`, `src/pages/blog/[slug]/index.astro`, `src/pages/properties-in-[locality]/index.astro`, `src/pages/about/index.astro`, `src/pages/contact/index.astro`, `src/pages/calculators/index.astro`, `src/pages/compare/index.astro`, `src/pages/sell/index.astro`, `src/pages/nri-property-services/index.astro`, `src/pages/property-requirement/index.astro`, `src/pages/privacy-policy/index.astro`, `src/pages/terms-and-conditions/index.astro`, `src/pages/disclaimer/index.astro`, `src/pages/admin/login.astro`
- Modify: `public/robots.txt`, `astro.config.mjs`, `cloudflare.config.ts`
- Modify: `tests/security-seo.test.ts`

**Interfaces:**
- Produces in `src/config/site.ts`: `export const DEFAULT_PRODUCTION_SITE_URL = 'https://estatehomerealtor.com'` and `export function resolveSiteUrl(configuredUrl: string | undefined | null, requestUrl?: string | URL | null, isProd?: boolean): string`.
- Updates in `src/config/site.ts`: `getBusinessConfig(overrides?, requestUrl?: string | URL | null)`.
- Updates in `src/lib/supabase/queries.ts`: `fetchSiteConfig(requestUrl?: string | URL | null)`.

- [ ] **Step 1: Add failing tests for `resolveSiteUrl` and `getBusinessConfig(..., requestUrl)` in `tests/security-seo.test.ts`**
- [ ] **Step 2: Run unit tests to verify the new tests fail because `resolveSiteUrl` does not exist yet**
- [ ] **Step 3: Implement `resolveSiteUrl` in `src/config/site.ts`, thread `requestUrl` in `getBusinessConfig` / `fetchSiteConfig`, update `sitemap.xml.ts`, layouts, pages, `public/robots.txt`, `astro.config.mjs`, and `cloudflare.config.ts`**
- [ ] **Step 4: Run unit tests, `tsc`, and `validate-seo.mjs` to verify all pass**

### Task 2: Top Navigation Tool Discovery & Hero Quick-Filter Pills

**Files:**
- Modify: `src/config/site.ts`
- Modify: `src/components/common/Header.astro`
- Modify: `src/components/property/PropertySearchBar.astro`
- Modify: `tests/security-seo.test.ts`

**Interfaces:**
- Produces in `src/config/site.ts`: `HERO_QUICK_FILTERS: ReadonlyArray<{ label: string; href: string }>` and updated `PRIMARY_NAV_ITEMS` including `{ label: 'Calculators', href: '/calculators/' }`.

- [ ] **Step 1: Add unit test assertions in `tests/security-seo.test.ts` verifying `PRIMARY_NAV_ITEMS` exposes `/calculators/` and `HERO_QUICK_FILTERS` links stay relative valid paths**
- [ ] **Step 2: Run test to verify it fails before implementation**
- [ ] **Step 3: Update `PRIMARY_NAV_ITEMS` & add `HERO_QUICK_FILTERS` in `src/config/site.ts`; refine `Header.astro` (utility bar Calculator/Compare links with `[data-header-compare-count]` badge, crisp mobile popover Compare link, compact nav padding); add 1-tap quick-filter strip to `PropertySearchBar.astro` hero variant**
- [ ] **Step 4: Run unit tests to confirm pass**

### Task 3: Locality Index Cards & Locality Brief Enrichment

**Files:**
- Modify: `src/config/localities.ts`
- Modify: `src/components/locality/LocalityCard.astro`
- Modify: `src/pages/properties-in-[locality]/index.astro`
- Modify: `tests/security-seo.test.ts`

**Interfaces:**
- Produces in `src/config/localities.ts`: `export interface LocalityHighlight { corridor: string; stock: string; diligenceFocus: string }` and `export const LOCALITY_HIGHLIGHTS: Record<string, LocalityHighlight>` covering all 8 slugs in `CORE_LOCALITY_SLUGS`.

- [ ] **Step 1: Add unit test verifying `LOCALITY_HIGHLIGHTS` has non-empty entries for all 8 `CORE_LOCALITY_SLUGS`**
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Populate factual qualitative `LOCALITY_HIGHLIGHTS` in `src/config/localities.ts`; redesign `LocalityCard.astro` (remove artificial `01..08` sequence numbers and `→` arrows, show transit corridor, housing stock, and clean dual links for guide vs filtered search); add Micro-Market Brief snapshot + Calculator/Compare internal links on `src/pages/properties-in-[locality]/index.astro`**
- [ ] **Step 4: Run unit tests to confirm pass**

### Task 4: Homepage Architectural Polish & Buyer-Friendly Empty Inventory States

**Files:**
- Modify: `src/pages/index.astro`
- Modify: `src/components/property/PropertyResultsGrid.astro`

- [ ] **Step 1: Refine `src/pages/index.astro`**:
  - Convert Browse by Category into a clean architectural hairline grid without redundant hover shadows.
  - Upgrade the empty Featured Properties fallback into an interactive **Central Mumbai Pocket Matcher** allowing users to toggle a locality pill and immediately inspect its corridor profile, open `/buy/?locality=...`, open `/properties-in-.../`, or jump to WhatsApp/Calculators — strictly without fake listings or fake pricing.
  - Remove repetitive `→` characters and tighten copy pacing across headings and links.
- [ ] **Step 2: Update `src/components/property/PropertyResultsGrid.astro`** empty state copy so public visitors never see developer database configuration instructions, replacing it with helpful requirement, calculator, and locality guide actions.

### Task 5: Mobile Floating Bar Coordination, Live Header Compare Sync & Full Verification

**Files:**
- Modify: `src/components/property/CompareBar.astro`
- Modify: `src/components/common/ConsentBanner.astro`
- Modify: `src/styles/global.css`

- [ ] **Step 1: Update `ConsentBanner.astro`** to toggle `document.documentElement.dataset.consentOpen` when banner is visible/dismissed and coordinate cleanly above `MobileCtaBar`.
- [ ] **Step 2: Update `CompareBar.astro` & `global.css`** so mobile `CompareBar` fits 360px cleanly without horizontal overflow, shifts above `ConsentBanner` when `data-consent-open="true"`, and updates all `[data-header-compare-count]` / `[data-mobile-compare-count]` indicators whenever the shortlist changes.
- [ ] **Step 3: Run full verification suite on final state:**
  - `node node_modules/typescript/bin/tsc --noEmit`
  - `node node_modules/@astrojs/check/bin/astro-check.js`
  - `node node_modules/eslint/bin/eslint.js "src/**/*.{ts,tsx,js,mjs}" "scripts/**/*.{ts,mjs}" "tests/**/*.{ts,mjs}"`
  - `node scripts/seo/validate-seo.mjs`
  - Unit tests (`tests/*.test.ts` via Node `--test` shim)
- [ ] **Step 4: Commit clean logical commits and `git push origin main`**
