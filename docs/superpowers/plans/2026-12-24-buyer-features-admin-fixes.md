# Buyer Features, Video Tour, Turnstile & Admin CRUD Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add interactive buyer tools (EMI + Maharashtra landed cost calculator, `localStorage` property shortlist/compare, allowlisted property video tours) and complete Turnstile + full Admin CRUD controls across properties, images, site visits, leads, builder projects, and blog posts.

**Architecture:** Pure domain helpers in `src/lib/` (`calculators.ts`, `compare.ts`, `video.ts`) drive Astro SSR pages/islands and are unit-tested independently. Admin mutations enforce existing Supabase RLS boundaries (`super_admin`/`admin` own `DELETE` and `builders` writes; `content_editor` owns `POST`/`PATCH` content edits; `sales` owns leads/site-visits without `assigned_to` reassignment).

**Tech Stack:** Astro 7 (`@astrojs/cloudflare` v15), TypeScript (`strictest`, `noUncheckedIndexedAccess`), Tailwind CSS v4, Zod v4, Supabase SSR + PostgreSQL, Vitest, ESLint.

**Spec:** [2026-12-24-buyer-features-admin-fixes-design.md](file:///storage/emulated/0/MT2/estate-home-realtor/docs/superpowers/specs/2026-12-24-buyer-features-admin-fixes-design.md)

## Global Constraints

- Preserve Tailwind v4 theme palette (`--color-navy-950`, `--color-navy-900`, `--color-gold-500`, `--color-cream`) and WCAG 2.1 AA contrast + `min-height: 48px` touch targets.
- Keep zero fabricated rates/data: all calculator rates (`stampDutyRatePct`, `interestRatePct`, `gstRatePct`) must remain user-editable with explicit legal/CA verification disclaimers.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` or `property_private_details` to browser code or `content_editor`.
- Keep all `DELETE` endpoints (including storage image deletion) and `public.builders` writes restricted to `['super_admin', 'admin']` matching `20261223000002_rls_and_storage.sql`.
- Termux `/storage/emulated/0/` note: `tsc`, `astro-check`, `eslint`, and `validate:seo` run directly via `node node_modules/...`; native Rolldown (`vitest` / `astro build`) requires Linux/CI or `/data/` linker path execution.

## Review Focus

- **Calculator boundary & zero-rate math**: `annualRatePct = 0`, negative/NaN numbers, and properties below ₹30 Lakh vs ₹1 Cr+ hitting the `₹30,000` Maharashtra registration cap must never produce `NaN`, `Infinity`, or negative totals.
- **Shortlist resilience & accessible card markup**: Corrupted `localStorage` JSON, duplicate IDs, and adding a 5th item beyond max `4` must degrade safely; Save/Compare button on `PropertyCard.astro` must not nest inside `<a href>`.
- **Video URL XSS & host spoofing**: `javascript:`, `data:`, `http://`, and lookalike hosts (`https://youtube.com.evil.com/watch?v=123`) must be rejected by both `parseSafeVideoEmbed` and `propertyUpsertSchema`.
- **Property edit data integrity & RBAC enforcement**: `PATCH /api/admin/properties/[id].ts` must preserve `published_at` on already-published listings and never allow `content_editor` to mutate `property_private_details` or `DELETE` records/images.
- **Turnstile multi-form & mobile overlay layout**: Multiple `<LeadForm />` widgets on one page must load `api.js` once and map `cf-turnstile-response` into `turnstile_token`; floating `CompareBar` must clear `MobileCtaBar.astro` on mobile viewports.

---

### Task 1: EMI & Maharashtra Landed Cost Calculator Engine

**Files:**
- Create: `src/lib/calculators.ts`
- Test: `tests/calculators.test.ts`

**Interfaces:**
- Consumes: none
- Produces:
  - `export type BuyerCategory = 'male' | 'female' | 'joint';`
  - `export interface EmiInput { principalInr: number; annualRatePct: number; tenureYears: number; }`
  - `export interface EmiResult { principalInr: number; monthlyEmi: number; totalInterest: number; totalPayment: number; }`
  - `export interface LandedCostInput { propertyPriceInr: number; buyerCategory: BuyerCategory; isUnderConstruction: boolean; stampDutyRatePct?: number; gstRatePct?: number; otherChargesInr?: number; }`
  - `export interface LandedCostResult { propertyPriceInr: number; stampDutyRatePct: number; stampDutyInr: number; registrationFeeInr: number; gstRatePct: number; gstInr: number; otherChargesInr: number; totalEstimatedCostInr: number; }`
  - `export function getDefaultStampDutyPct(buyerCategory: BuyerCategory): number`
  - `export function calculateMonthlyEmi(input: EmiInput): EmiResult`
  - `export function calculateMaharashtraLandedCost(input: LandedCostInput): LandedCostResult`

- [ ] **Step 1: Write the failing unit tests**

Write `tests/calculators.test.ts` covering:
1. `calculateMonthlyEmi({ principalInr: 16000000, annualRatePct: 8.5, tenureYears: 20 })` produces standard amortized `monthlyEmi` (`138852` within ±5 INR), `totalPayment > principalInr`, and `totalInterest = totalPayment - principalInr`.
2. `annualRatePct: 0` returns exact `Math.round(principalInr / (tenureYears * 12))` and `totalInterest === 0`.
3. Negative / `NaN` / `0` principal or tenure returns zeroes cleanly (`Number.isFinite`).
4. `calculateMaharashtraLandedCost` applies defaults (`male: 6%`, `female: 5%`, `joint: 5.5%`), caps `registrationFeeInr` at `30000` for ₹2 Cr (`1%` otherwise when below ₹30 Lakh), adds `5%` GST only when `isUnderConstruction: true`, and honors explicit `stampDutyRatePct` / `gstRatePct` overrides.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/calculators.test.ts`
Expected: FAIL because `@/lib/calculators` does not exist.

- [ ] **Step 3: Implement `src/lib/calculators.ts`**

Implement `getDefaultStampDutyPct`, `calculateMonthlyEmi`, and `calculateMaharashtraLandedCost` with finite-number clamping (`Math.max(0, ...)`), `₹30,000` registration cap (`Math.min(Math.round(price * 0.01), 30000)`), and zero-interest division guard.

- [ ] **Step 4: Run tests and typecheck**

Run: `npx vitest run tests/calculators.test.ts && node node_modules/typescript/bin/tsc --noEmit`
Expected: PASS and exit 0.

- [ ] **Step 5: Commit**

```bash
git add src/lib/calculators.ts tests/calculators.test.ts
git commit -m "feat: add EMI and Maharashtra landed cost calculator helpers"
```

---

### Task 2: Calculator UI Widget & `/calculators/` Route

**Files:**
- Create: `src/components/calculators/CalculatorWidget.astro`
- Create: `src/pages/calculators/index.astro`
- Modify: `src/components/common/Footer.astro`

**Interfaces:**
- Consumes: `calculateMonthlyEmi`, `calculateMaharashtraLandedCost`, `getDefaultStampDutyPct` from `@/lib/calculators`; `formatInrPrice` from `@/lib/format`
- Produces: `<CalculatorWidget initialPrice={number} initialUnderConstruction={boolean} propertyTitle?={string} />` and `/calculators/` page

- [ ] **Step 1: Create `src/components/calculators/CalculatorWidget.astro`**

Build an accessible two-panel interactive Astro component using `data-calculator-widget` (supporting multiple instances if needed):
- Inputs (all `min-height: 48px`, `inputmode="numeric"` / range + numeric sync): Property Price (default `initialPrice || 20000000`), Down Payment `%` (default `20`), Interest Rate `% p.a.` (default `8.6`), Tenure Years (default `20`), Buyer Category (`male` / `female` / `joint`), Editable Stamp Duty `%` (updates on Buyer Category change unless overridden, editable freely), Under-Construction toggle (default `initialUnderConstruction`), Editable GST `%` (default `5`), Other Charges (`0`).
- Outputs (`tabular-nums`, `aria-live="polite"`): Loan Amount, Monthly EMI, Total Interest, Estimated Stamp Duty, Registration (`₹30,000` cap note), Estimated GST, Total Estimated Landed Cost, plus CTA link to `/property-requirement/` ("Share Requirement in This Budget").
- Prominent disclaimer noting indicative estimates only; verify exact duty/concessions/GST with a qualified advocate or CA.

- [ ] **Step 2: Create `src/pages/calculators/index.astro` and link in `src/components/common/Footer.astro`**

Create `/calculators/` using `PublicLayout`, `Breadcrumbs`, single `<h1>`, `<CalculatorWidget />`, and FAQ/guidance notes explaining Maharashtra stamp duty, registration cap, and carpet-area budgeting. Add `Calculators` link in `Footer.astro` under the `Agency` column (`<li><a href="/calculators/">EMI & Cost Calculator</a></li>`).

- [ ] **Step 3: Run typecheck, astro-check, lint, and SEO audit**

Run: `node node_modules/typescript/bin/tsc --noEmit && node node_modules/@astrojs/check/bin/astro-check.js && node node_modules/eslint/bin/eslint.js "src/**/*.{ts,tsx,js,mjs}" && node scripts/seo/validate-seo.mjs`
Expected: 0 errors across all checks.

- [ ] **Step 4: Commit**

```bash
git add src/components/calculators/CalculatorWidget.astro src/pages/calculators/index.astro src/components/common/Footer.astro
git commit -m "feat: add EMI and Maharashtra landed cost calculator page and widget"
```

---

### Task 3: Shortlist & Compare Library

**Files:**
- Create: `src/lib/compare.ts`
- Test: `tests/compare.test.ts`

**Interfaces:**
- Consumes: `formatInrPrice`, `formatArea`, `formatBhk` from `@/lib/format`
- Produces:
  - `export const SHORTLIST_STORAGE_KEY = 'cm_shortlist_v1';`
  - `export const MAX_SHORTLIST_ITEMS = 4;`
  - `export interface ShortlistItem { id: string; slug: string; referenceCode: string; title: string; locality: string; listingTypeLabel: string; price: number | null; priceVisibility: PriceVisibility; carpetArea: number | null; bedrooms: number | null; propertyCategory: PropertyCategory; possessionLabel: string; furnishingLabel: string; parking: string | null; reraVerified: boolean; reraNumber: string | null; imageUrl: string | null; url: string; }`
  - `export function parseShortlistJson(raw: string | null | undefined): ShortlistItem[]`
  - `export function addToShortlist(items: ShortlistItem[], candidate: ShortlistItem): { items: ShortlistItem[]; status: 'added' | 'exists' | 'limit_reached' }`
  - `export function removeFromShortlist(items: ShortlistItem[], id: string): ShortlistItem[]`
  - `export function toggleShortlist(items: ShortlistItem[], candidate: ShortlistItem): { items: ShortlistItem[]; active: boolean; limitReached: boolean }`
  - `export function computeCarpetPricePerSqft(price: number | null, visibility: PriceVisibility, carpetArea: number | null): number | null`
  - `export function buildShortlistWhatsAppMessage(items: ShortlistItem[]): string`

- [ ] **Step 1: Write the failing unit tests**

Write `tests/compare.test.ts` covering:
1. `parseShortlistJson` handles `null`, invalid JSON (`"{bad"`), non-array JSON, malformed items, and slices to max `4`.
2. `toggleShortlist` adds unique items up to `4`, refuses a 5th item with `{ active: false, limitReached: true }`, and removes an already-saved item cleanly.
3. `computeCarpetPricePerSqft` returns `Math.round(price / carpetArea)` for `exact` / `starting_from`, and returns `null` when `visibility === 'contact_for_price'`, `price === null`, or `carpetArea <= 0`.
4. `buildShortlistWhatsAppMessage` includes each item's `referenceCode`, `title`, and `locality`, never hardcoding any phone number.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/compare.test.ts`
Expected: FAIL because `@/lib/compare` does not exist.

- [ ] **Step 3: Implement `src/lib/compare.ts`**

Implement pure shortlist state functions plus safe `readShortlistStorage()` / `writeShortlistStorage()` (`try/catch` guarded around `window.localStorage` and dispatching `new window.CustomEvent('cm:shortlist-changed')` via `window.` so ESLint `no-undef` stays green).

- [ ] **Step 4: Run tests and typecheck**

Run: `npx vitest run tests/compare.test.ts && node node_modules/typescript/bin/tsc --noEmit`
Expected: PASS and exit 0.

- [ ] **Step 5: Commit**

```bash
git add src/lib/compare.ts tests/compare.test.ts
git commit -m "feat: add shortlist and comparison state helpers"
```

---

### Task 4: Shortlist & Compare UI (`PropertyCard`, `CompareBar`, `/compare/`)

**Files:**
- Create: `src/components/property/CompareBar.astro`
- Create: `src/pages/compare/index.astro`
- Modify: `src/components/property/PropertyCard.astro`
- Modify: `src/layouts/PublicLayout.astro`
- Modify: `src/components/common/Footer.astro`

**Interfaces:**
- Consumes: `@/lib/compare`, `buildWhatsAppUrl` from `@/lib/integrations/whatsapp`, `formatInrPrice`/`formatArea`/`formatBhk` from `@/lib/format`
- Produces: Save/Compare button on `PropertyCard.astro`, global `CompareBar.astro` floating pill, and `/compare/` page

- [ ] **Step 1: Add Save/Compare toggle to `src/components/property/PropertyCard.astro`**

Render a sibling `<button type="button" data-compare-toggle data-compare-item={JSON.stringify(shortlistItem)} aria-pressed="false">` inside the card footer row alongside `View property details →` (NOT nested inside `<a href>`). Expose only public non-sensitive fields in `shortlistItem`.

- [ ] **Step 2: Create `src/components/property/CompareBar.astro` and mount in `src/layouts/PublicLayout.astro`**

- Position fixed at `bottom-[76px] right-4 z-35 md:bottom-5 md:right-6` so it never overlaps `MobileCtaBar.astro` (`bottom-0 md:hidden`).
- Hydrate all `[data-compare-toggle]` buttons on load and on `cm:shortlist-changed`; show inline feedback toast (`"Maximum 4 properties can be compared at once."`) if user clicks a 5th item.
- Hide bar when shortlisted count is `0`; show `"Compare (N/4)"`, `"Compare Now"` link to `/compare/`, and `"Clear"` button when `N >= 1`.

- [ ] **Step 3: Create `src/pages/compare/index.astro` and add footer link**

Render `/compare/` (`robotsIndex: false, robotsFollow: true` since state is user-local, or indexable landing — use `robotsIndex: false` so empty compare URL isn't thin content, OR keep out of thin SEO trap; wait: spec Section 5.3 explicitly says include `/compare/` in `sitemap.xml.ts`, so keep `robotsIndex: true` and include clear explanatory intro + empty-state CTA to `/buy/` so the page has genuine utility!). Client script reads `readShortlistStorage()`, renders comparison table (`data-table` CSS class for responsive mobile cards) comparing Price, Carpet-Area Rate (`₹/sq ft`), Carpet Area, BHK, Possession, Furnishing, Parking, MahaRERA Status, and Reference Code, plus `"Remove"` per column and `"Send Shortlist on WhatsApp"` button using `config.whatsappNumber`. Add `/compare/` link in `Footer.astro`.

- [ ] **Step 4: Run typecheck, astro-check, lint, and SEO audit**

Run: `node node_modules/typescript/bin/tsc --noEmit && node node_modules/@astrojs/check/bin/astro-check.js && node node_modules/eslint/bin/eslint.js "src/**/*.{ts,tsx,js,mjs}" && node scripts/seo/validate-seo.mjs`
Expected: 0 errors.

- [ ] **Step 5: Commit**

```bash
git add src/components/property/PropertyCard.astro src/components/property/CompareBar.astro src/pages/compare/index.astro src/layouts/PublicLayout.astro src/components/common/Footer.astro
git commit -m "feat: add property shortlist drawer and side-by-side compare page"
```

---

### Task 5: Property Video Tour & Property Detail Enhancements

**Files:**
- Create: `src/lib/video.ts`
- Create: `supabase/migrations/20261224000001_property_video_url.sql`
- Create: `tests/video.test.ts`
- Modify: `src/types/database.ts`
- Modify: `src/lib/validation/schemas.ts`
- Modify: `src/lib/supabase/queries.ts`
- Modify: `src/pages/property/[slug]/index.astro`
- Modify: `tests/validation.test.ts`

**Interfaces:**
- Consumes: `CalculatorWidget.astro`, `@/lib/compare`
- Produces: `parseSafeVideoEmbed(rawUrl: string | null | undefined): { provider: 'youtube' | 'vimeo' | 'cloudflare_stream'; embedUrl: string; originalUrl: string } | null`, `Property.video_url`

- [ ] **Step 1: Write failing tests in `tests/video.test.ts` and `tests/validation.test.ts`**

Test:
1. `parseSafeVideoEmbed('https://www.youtube.com/watch?v=dQw4w9WgXcQ')` -> `{ provider: 'youtube', embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0', ... }`.
2. Handles `https://youtu.be/dQw4w9WgXcQ`, `https://youtube.com/shorts/dQw4w9WgXcQ`, `https://vimeo.com/123456789`, and `https://customer-abc123.cloudflarestream.com/xyz/iframe`.
3. Returns `null` for `javascript:alert(1)`, `http://youtube.com/watch?v=123`, `https://youtube.com.evil.com/watch?v=123`, `https://example.com/video.mp4`, and empty/null strings.
4. `propertyUpsertSchema` accepts empty `video_url` (normalizes to `undefined`) and valid YouTube URL, and rejects non-allowlisted `https://evil.com/embed`.

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run tests/video.test.ts tests/validation.test.ts`
Expected: FAIL because `@/lib/video` and `video_url` schema field do not exist.

- [ ] **Step 3: Implement `src/lib/video.ts`, migration, types, schema, and `queries.ts`**

- Create `supabase/migrations/20261224000001_property_video_url.sql` adding `video_url TEXT` to `public.properties`.
- Implement `parseSafeVideoEmbed` in `src/lib/video.ts` checking `parsed.protocol === 'https:'` and exact/suffix-safe hostname matching.
- Add `video_url: string | null;` to `Property` in `src/types/database.ts`, add `video_url` to `PUBLIC_PROPERTY_COLUMNS` in `src/lib/supabase/queries.ts`, and add `video_url` validation to `propertyUpsertSchema` in `src/lib/validation/schemas.ts`.

- [ ] **Step 4: Enhance `src/pages/property/[slug]/index.astro`**

Add:
- **Save / Compare** toggle button and **Share / Copy Link** button (`navigator.share` fallback to `navigator.clipboard.writeText` with accessible status confirmation).
- **Floor Plan** link/notice when `property.floor_plan_path` is set (linking safely via `getPublicStorageUrl` if `https://` or public storage, or "Request Floor Plan on WhatsApp" CTA).
- **Video Tour** responsive 16:9 `<iframe>` section (using `parseSafeVideoEmbed(property.video_url)`, `loading="lazy"`, `referrerpolicy="strict-origin-when-cross-origin"`, `allowfullscreen`).
- Embedded **`<CalculatorWidget />`** pre-filled with `property.price` (when numeric & visible, else `20000000`) and `isUnderConstruction`.

- [ ] **Step 5: Run tests, typecheck, astro-check, and lint**

Run: `npx vitest run tests/video.test.ts tests/validation.test.ts && node node_modules/typescript/bin/tsc --noEmit && node node_modules/@astrojs/check/bin/astro-check.js && node node_modules/eslint/bin/eslint.js "src/**/*.{ts,tsx,js,mjs}"`
Expected: PASS and 0 errors.

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/20261224000001_property_video_url.sql src/lib/video.ts src/types/database.ts src/lib/validation/schemas.ts src/lib/supabase/queries.ts src/pages/property/[slug]/index.astro tests/video.test.ts tests/validation.test.ts
git commit -m "feat: add safe property video tour embeds and property detail buyer tools"
```

---

### Task 6: Turnstile Client Fix, `/new-projects/` Builder Showcase & Sitemap Coverage

**Files:**
- Modify: `src/components/forms/LeadForm.astro`
- Modify: `src/pages/new-projects/index.astro`
- Modify: `src/lib/supabase/queries.ts`
- Modify: `src/pages/sitemap.xml.ts`
- Modify: `tests/security-seo.test.ts`

**Interfaces:**
- Consumes: `fetchPublishedBuilderProjects` from `@/lib/supabase/queries`; `STARTER_GUIDES` from `@/config/guides`
- Produces: Turnstile-ready `LeadForm.astro`, `/new-projects/` displaying `builder_projects` + `new_launch`/`builder_project` listings, complete `sitemap.xml`

- [ ] **Step 1: Write failing test in `tests/security-seo.test.ts`**

Add unit assertions verifying `sitemap.xml.ts` includes `/calculators/` and `/compare/` in its `STATIC_PUBLIC_PATHS` / output helper (`buildSitemapUrls` extracted cleanly or tested via exported helper `buildStaticAndFallbackPaths()`).

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run tests/security-seo.test.ts`
Expected: FAIL on missing exported helper / new paths.

- [ ] **Step 3: Fix Turnstile in `src/components/forms/LeadForm.astro`**

When `turnstileSiteKey` is non-null:
- Load `https://challenges.cloudflare.com/turnstile/v0/api.js` once per document (guarded by `document.querySelector('script[data-cf-turnstile-script]')`).
- On form submit, read `const cfToken = String(formData.get('cf-turnstile-response') ?? '').trim();` and if present set `formData.set('turnstile_token', cfToken);`.
- After submission completes, call `window.turnstile?.reset()` inside `try/catch` so repeat submissions regenerate a fresh token.

- [ ] **Step 4: Upgrade `src/pages/new-projects/index.astro` and `src/pages/sitemap.xml.ts`**

- In `src/lib/supabase/queries.ts` / `PropertySearchFilters`, support optional `listing_types?: ListingType[]` (`if (filters.listing_type)` filter `.eq('listing_type', filters.listing_type)`, else if `filters.listing_types?.length` filter `.in('listing_type', filters.listing_types)`) so `/new-projects/` matches both `'new_launch'` and `'builder_project'` properties when user hasn't picked a single type.
- In `src/pages/new-projects/index.astro`, render published `builder_projects` cards (`fetchPublishedBuilderProjects(24)`) above the searchable property results grid, linking each card's CTA either to `official_website_url` (safe external link) or `/contact/?project=${encodeURIComponent(proj.project_name)}`.
- In `src/pages/sitemap.xml.ts`, add `/calculators/` and `/compare/` to `STATIC_PUBLIC_PATHS`, paginate `searchPublishedProperties` up to 500 items, and include `STARTER_GUIDES` URLs when `posts.length === 0`.

- [ ] **Step 5: Run tests, typecheck, astro-check, lint, and SEO audit**

Run: `npx vitest run && node node_modules/typescript/bin/tsc --noEmit && node node_modules/@astrojs/check/bin/astro-check.js && node node_modules/eslint/bin/eslint.js "src/**/*.{ts,tsx,js,mjs}" && node scripts/seo/validate-seo.mjs`
Expected: PASS and 0 errors.

- [ ] **Step 6: Commit**

```bash
git add src/components/forms/LeadForm.astro src/pages/new-projects/index.astro src/lib/supabase/queries.ts src/pages/sitemap.xml.ts tests/security-seo.test.ts
git commit -m "fix: wire Turnstile client token, surface builder projects, and complete sitemap"
```

---

### Task 7: Admin Property Edit Mode, Video URL Persistence & Image Management

**Files:**
- Create: `src/pages/api/admin/properties/images/[id].ts`
- Modify: `src/pages/api/admin/properties/index.ts`
- Modify: `src/pages/api/admin/properties/[id].ts`
- Modify: `src/pages/admin/properties/index.astro`
- Modify: `tests/validation.test.ts`

**Interfaces:**
- Consumes: `propertyUpsertSchema` from `@/lib/validation/schemas`; `getAuthenticatedStaff` from `@/lib/supabase/client`
- Produces: `GET /api/admin/properties/[id]/`, `PATCH` & `DELETE /api/admin/properties/images/[id]/`, Edit mode & photo manager in `/admin/properties/`

- [ ] **Step 1: Add schema & validation checks in `tests/validation.test.ts`**

Add test confirming `propertyUpsertSchema` accepts full edit payload (`availability_status: 'under_offer'`, `address_public: true`, `bathrooms`, `balconies`, `built_up_area`, `floor_number`, `total_floors`, `parking`, `video_url`) and rejects invalid `floor_number` / `built_up_area` bounds.

- [ ] **Step 2: Run test to verify pass/fail baseline**

Run: `npx vitest run tests/validation.test.ts`

- [ ] **Step 3: Implement image endpoint + upgrade property APIs**

- Create `src/pages/api/admin/properties/images/[id].ts`:
  - `PATCH` (`['super_admin', 'admin', 'content_editor']`): marks `is_featured = true` on image `:id` and sets `is_featured = false` on sibling images for the same `property_id`.
  - `DELETE` (`['super_admin', 'admin']` ONLY — matching `storage.objects` RLS): fetches `storage_path`, deletes object from `'property-images'` bucket, and deletes row from `property_images`.
- Update `src/pages/api/admin/properties/index.ts` (`POST`) & `[id].ts` (`GET` + `PATCH`):
  - Add `GET` handler on `[id].ts` (`['super_admin', 'admin', 'content_editor']`): fetches property, `property_images`, `property_amenities`, and (ONLY if `['super_admin', 'admin'].includes(session.profile.role)`) `property_private_details`.
  - Persist `video_url: d.video_url ?? null` in `POST` and `PATCH`.
  - In `PATCH`, fetch existing `publication_status, published_at` first so already-published edits keep their original `published_at`.

- [ ] **Step 4: Upgrade `src/pages/admin/properties/index.astro`**

- Add missing form fields (`availability_status`, `address`, `address_public`, `bathrooms`, `balconies`, `built_up_area`, `floor_number`, `total_floors`, `parking`, `video_url`), hidden `editing_property_id` input, and `"Cancel Edit"` button.
- Add **"Edit"** button on each table row that calls `GET /api/admin/properties/${id}/`, populates the form (switching submit to `PATCH /api/admin/properties/${id}/`), and renders the property's uploaded images list with **Set Featured** (`PATCH`) and **Delete** (`DELETE`, rendered ONLY when `isAdmin`) buttons.
- Hide table **"Archive"** (`DELETE`) button when `session.profile.role === 'content_editor'`.

- [ ] **Step 5: Run tests, typecheck, astro-check, and lint**

Run: `npx vitest run && node node_modules/typescript/bin/tsc --noEmit && node node_modules/@astrojs/check/bin/astro-check.js && node node_modules/eslint/bin/eslint.js "src/**/*.{ts,tsx,js,mjs}"`
Expected: PASS and 0 errors.

- [ ] **Step 6: Commit**

```bash
git add src/pages/api/admin/properties/images/[id].ts src/pages/api/admin/properties/index.ts src/pages/api/admin/properties/[id].ts src/pages/admin/properties/index.astro tests/validation.test.ts
git commit -m "feat: add property edit mode, video_url persistence, and image management"
```

---

### Task 8: Admin Site Visits, Leads Notes/Assignment, Projects & Blog Edit/Archive

**Files:**
- Create: `src/pages/api/admin/site-visits/[id].ts`
- Create: `src/pages/api/admin/projects/[id].ts`
- Create: `src/pages/api/admin/blog/[id].ts`
- Modify: `src/lib/validation/schemas.ts`
- Modify: `src/pages/api/admin/projects/index.ts`
- Modify: `src/pages/api/admin/leads/[id].ts`
- Modify: `src/pages/admin/site-visits/index.astro`
- Modify: `src/pages/admin/leads/index.astro`
- Modify: `src/pages/admin/projects/index.astro`
- Modify: `src/pages/admin/blog/index.astro`
- Modify: `tests/validation.test.ts`

**Interfaces:**
- Consumes: `getAuthenticatedStaff` from `@/lib/supabase/client`; `slugify` from `@/lib/format`
- Produces: `siteVisitUpdateSchema`, `projectUpsertSchema`, `PATCH /api/admin/site-visits/[id]/`, `PATCH`/`DELETE` on `/api/admin/projects/[id]/` and `/api/admin/blog/[id]/`, upgraded Admin UIs

- [ ] **Step 1: Write failing validation tests in `tests/validation.test.ts`**

Add tests for `siteVisitUpdateSchema` (accepts valid `visit_status` enum + `notes`; rejects invalid status) and `projectUpsertSchema` (requires either `builder_id` UUID or `builder_name`, validates `locality_id` UUID).

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run tests/validation.test.ts`
Expected: FAIL because `siteVisitUpdateSchema` and `projectUpsertSchema` are not yet exported.

- [ ] **Step 3: Implement schemas & Admin API endpoints**

- In `src/lib/validation/schemas.ts`: export `siteVisitUpdateSchema` (`visit_status`, `notes`) and `projectUpsertSchema`.
- Create `src/pages/api/admin/site-visits/[id].ts` (`PATCH` for `['super_admin', 'admin', 'sales']`): updates `visit_status` and `notes` on `site_visits`, and inserts an `activity_logs` entry linked to the visit's `lead_id` without altering `leads.lead_status`.
- Update `src/pages/api/admin/leads/[id].ts`: reject/ignore `assigned_to` changes unless `['super_admin', 'admin'].includes(session.profile.role)`.
- Update `src/pages/api/admin/projects/index.ts` and create `src/pages/api/admin/projects/[id].ts`:
  - `POST` & `PATCH` (`can_manage_content`): accept `builder_id`; if `builder_name` is supplied to create/resolve a builder, enforce `['super_admin', 'admin']` (matching `builders` RLS) and return clear `403` for `content_editor` if trying to create a new builder.
  - `DELETE` (`['super_admin', 'admin']`): archives (`publication_status = 'archived'`) or hard-deletes when `?hard=true`.
- Create `src/pages/api/admin/blog/[id].ts`:
  - `GET` & `PATCH` (`['super_admin', 'admin', 'content_editor']`): read/update article by `:id`.
  - `DELETE` (`['super_admin', 'admin']`): archives (`publication_status = 'archived'`) or hard-deletes when `?hard=true`.

- [ ] **Step 4: Upgrade Admin UI pages**

- `src/pages/admin/site-visits/index.astro`: status `<select>`, notes input, and `"Save"` button calling `PATCH /api/admin/site-visits/${id}/`.
- `src/pages/admin/leads/index.astro`: show `internal_notes` textarea/input, `assigned_to` `<select>` (populated from `profiles` ONLY when `isAdmin`), and recent `activity_logs` expandable summary per lead.
- `src/pages/admin/projects/index.astro`: existing `builders` `<select>` (with optional new builder input shown to admins only), Edit button populating the form for `PATCH`, and Archive button for admins only.
- `src/pages/admin/blog/index.astro`: Edit button populating existing post (`GET` / inline row data -> `PATCH /api/admin/blog/${id}/`), Cancel Edit button, and Archive button for admins only.

- [ ] **Step 5: Run all verification checks**

Run: `npx vitest run && node node_modules/typescript/bin/tsc --noEmit && node node_modules/@astrojs/check/bin/astro-check.js && node node_modules/eslint/bin/eslint.js "src/**/*.{ts,tsx,js,mjs}" "scripts/**/*.{ts,mjs}" "tests/**/*.{ts,mjs}" && node scripts/seo/validate-seo.mjs`
Expected: PASS and 0 errors.

- [ ] **Step 6: Commit**

```bash
git add src/lib/validation/schemas.ts src/pages/api/admin/site-visits/[id].ts src/pages/api/admin/projects/[id].ts src/pages/api/admin/projects/index.ts src/pages/api/admin/blog/[id].ts src/pages/api/admin/leads/[id].ts src/pages/admin/site-visits/index.astro src/pages/admin/leads/index.astro src/pages/admin/projects/index.astro src/pages/admin/blog/index.astro tests/validation.test.ts
git commit -m "feat: complete admin CRUD for site visits, leads, builder projects, and blog"
```

---

### Final Verification Checklist

After all 8 tasks complete, run:
```bash
node node_modules/typescript/bin/tsc --noEmit
node node_modules/@astrojs/check/bin/astro-check.js
node node_modules/eslint/bin/eslint.js "src/**/*.{ts,tsx,js,mjs}" "scripts/**/*.{ts,mjs}" "tests/**/*.{ts,mjs}"
node scripts/seo/validate-seo.mjs
```
And run `npm test && npm run build` in a Linux/CI environment (or Termux `$HOME` directory) where Android's `/storage/emulated/0/` native `.node` linker restriction does not apply.
