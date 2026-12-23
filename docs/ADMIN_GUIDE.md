# Admin Console Guide

Access: `/admin/` (protected; unauthenticated requests redirect to `/admin/login/`).

## Role Permissions
- `super_admin`: Full access including profile/role management.
- `admin`: Properties, private seller details, builder projects, localities, blog, leads, site visits, settings, and archiving/deleting.
- `sales`: Dashboard, leads management, CSV export, site visits, and reading private seller details.
- `content_editor`: Properties, image uploads, builder projects, locality CMS, and blog CMS (no access to leads or private seller details).

## Daily Workflow for a 2–3 Person Team
1. **Settings (`/admin/settings/`)**: Enter real agency name, phone, WhatsApp, email, verified address, and MahaRERA agent ID.
2. **Properties (`/admin/properties/`)**: Add verified listings as `draft`, upload genuine photos (JPEG/PNG/WebP/AVIF, max 5 MB) with descriptive alt text, then switch to `published`.
3. **Leads (`/admin/leads/`)**: Filter new enquiries by type/status/locality, set follow-up dates, update status, and export CSV (formula-injection protected).
4. **Localities (`/admin/localities/`)**: Add verified landmarks, connectivity notes, and SEO overrides as field data is confirmed.
