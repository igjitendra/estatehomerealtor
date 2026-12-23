# Database Schema & Supabase Setup

Migrations live in `supabase/migrations/`:
1. `20261223000001_initial_schema.sql` — Tables, FKs, CHECK constraints, indexes, `updated_at` triggers, and `handle_new_user()` profile trigger.
2. `20261223000002_rls_and_storage.sql` — Default-deny RLS policies, RBAC helper functions (`is_staff()`, `is_admin()`, `can_manage_leads()`, `can_manage_content()`), and storage buckets (`property-images`, `blog-images`, `private-documents`).

## Tables
- `profiles` (roles: `super_admin`, `admin`, `sales`, `content_editor`)
- `site_settings` (single-row configurable agency identity & MahaRERA ID)
- `localities`
- `builders`
- `builder_projects`
- `properties`
- `property_private_details` (isolated confidential owner contact & internal notes)
- `property_images`
- `property_amenities`
- `leads`
- `site_visits`
- `blog_posts`
- `activity_logs`

## Promoting Your First Super Admin
1. Create a user in **Supabase Auth → Users**.
2. Run in the SQL editor:
```sql
UPDATE public.profiles
SET role = 'super_admin'
WHERE email = 'your-real-admin-email@yourdomain.com';
```

## Demo Data Policy
`supabase/seed.sql` inserts the 8 published locality guides plus two clearly marked `DEMO` properties kept as `is_demo = true` and `publication_status = 'draft'`. RLS and application queries ensure DEMO rows never render publicly in production.
