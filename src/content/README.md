# Evergreen content (no database)

Files here are bundled into the site at build time and are the single source of
truth for guides and area pages. These pages keep working (HTTP 200) even if
Supabase is paused or down.

## Add a new guide → `src/content/blog/<slug>.md`

```markdown
---
title: Stamp Duty and Registration Charges in Thane Explained
slug: stamp-duty-registration-thane        # lowercase-with-hyphens, = file name
excerpt: One or two sentences shown on the blog list and in Google.
category: Home Buying Guides               # see BLOG_CATEGORIES in src/config/site.ts
tags: [stamp duty, Thane]
author_name: Editorial Desk
published_at: 2027-01-05                   # future date = hidden until then
updated_at: 2027-01-05                     # optional; used as "Last updated" + sitemap lastmod
seo_title: Stamp Duty in Thane | Buyer Guide
seo_description: Under 160 characters for Google.
robots_index: true
publication_status: published              # or draft
faqs:
  - question: A common buyer question?
    answer: A short, factual answer.
---

## First heading

Article body in Markdown.
```

Rules: no invented prices, rates, travel times, distances or statistics. Every
number must come from an official source and be checked before publishing.

## Area pages → `src/content/localities/<slug>.md`

Frontmatter holds the name, short description, FAQs, related areas, SEO fields,
unique `display_order`, and `updated_at` (change it whenever you edit the text;
it feeds the sitemap). `slug` must match the `<slug>.md` filename. If adding
`verified_landmarks`, each entry must be an object with `name`, `category`, and
optional `distance_note`.
The body must have exactly these four sections:
`## Overview`, `## Connectivity`, `## Lifestyle`, `## Buyer considerations`.

When adding a **new** locality file, also add its qualitative highlight entry to
`LOCALITY_HIGHLIGHTS` in `src/config/localities.ts` and update `scripts/seo/validate-seo.mjs`.

These files are the only source for /blog/ and the /properties-in-…/ pages.
The admin panel shows them read-only; the database is not used for this content.
(`POST`/`PATCH`/`DELETE` write endpoints for blogs and localities return HTTP `410 Gone`.)

Run `npm test` after editing: a broken file fails the build with its file name.
