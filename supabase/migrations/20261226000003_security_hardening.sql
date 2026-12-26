-- ==============================================================================
-- Security hardening (audit, 26 Dec 2026)
--
-- 1. New sign-ups no longer get staff access.
--    Before: every new auth user got role 'sales', which can read leads, site
--    visits, private seller details and private documents. Because public
--    email sign-up is enabled on the project, any stranger could create an
--    account with the public anon key and read that data.
--    After: new users get role 'pending', which no RLS helper treats as staff.
--    An admin promotes real staff with:
--      UPDATE public.profiles SET role = 'sales' WHERE email = 'person@example.com';
--
-- 2. Trigger function handle_new_user() is no longer callable through the API.
-- 3. set_updated_at() gets a fixed search_path (Supabase advisor 0011).
-- 4. Two RLS policies call auth.uid() once per query instead of once per row.
-- 5. Covering indexes for foreign keys flagged by the performance advisor.
--
-- Safe to re-run. Existing profiles (including the current super_admin) are
-- not changed.
-- ==============================================================================

-- 1. 'pending' role with no access, used as the default for new sign-ups ------
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('super_admin', 'admin', 'sales', 'content_editor', 'pending'));
ALTER TABLE public.profiles ALTER COLUMN role SET DEFAULT 'pending';

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    'pending'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- 2. Trigger-only function: not callable via /rest/v1/rpc ----------------------
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- 3. Fixed search_path ------------------------------------------------------------
ALTER FUNCTION public.set_updated_at() SET search_path = public;

-- 4. auth.uid() evaluated once per statement -------------------------------------
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  USING ((SELECT auth.uid()) = id OR public.is_admin());

DROP POLICY IF EXISTS "Staff insert activity logs" ON public.activity_logs;
CREATE POLICY "Staff insert activity logs"
  ON public.activity_logs FOR INSERT
  WITH CHECK (public.is_staff() AND (user_id IS NULL OR user_id = (SELECT auth.uid())));

-- 5. Foreign-key indexes ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_leads_property_id ON public.leads (property_id);
CREATE INDEX IF NOT EXISTS idx_site_visits_lead_id ON public.site_visits (lead_id);
CREATE INDEX IF NOT EXISTS idx_properties_builder_id ON public.properties (builder_id);
CREATE INDEX IF NOT EXISTS idx_properties_project_id ON public.properties (project_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON public.activity_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_blog_posts_author_id ON public.blog_posts (author_id);
