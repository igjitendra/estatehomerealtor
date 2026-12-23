# SEO & Local Search Setup Guide

## Technical SEO Included
- Unique `<title>`, `<meta name="description">`, canonical URL, Open Graph, and Twitter metadata on every route via `SeoHead.astro`.
- Dynamic `/sitemap.xml` serving only published, canonical, indexable URLs (never `/admin/`, `/api/`, drafts, or demo rows).
- `public/robots.txt` pointing to `/sitemap.xml`.
- JSON-LD (`RealEstateAgent` only when real agency name is configured, `WebSite`, `BreadcrumbList`, `FAQPage`, `Article`, and `RealEstateListing` only for published non-demo listings).
- Semantic `<search>`, `<main>`, `<nav>`, `<article>`, single `<h1>` per page, and contextual internal links.

## Post-Launch Verification Checklist
1. Set `PUBLIC_SITE_URL` to your verified production HTTPS domain (e.g., `https://yourdomain.in`).
2. Add `PUBLIC_GOOGLE_SITE_VERIFICATION` and verify ownership in **Google Search Console**.
3. Submit `https://yourdomain.in/sitemap.xml` in Google Search Console and **Bing Webmaster Tools**.
4. Configure `PUBLIC_GA4_ID` (consent-gated via `ConsentBanner.astro`).
5. Validate live pages in Google Rich Results Test and PageSpeed Insights.

## Local SEO & Google Business Profile Checklist
- Register only a **verified physical office address** on Google Business Profile (never a fake address).
- Keep Name, Address, and Phone (NAP) consistent between GBP, footer, `/contact/`, and MahaRERA filings.
- Request genuine reviews from real clients after completed transactions — never buy or invent reviews.
