-- ==============================================================================
-- Central Mumbai Real Estate Platform — Row Level Security & Storage Policies
-- Migration: 20261223000002_rls_and_storage.sql
-- Security model: Default-deny. Strict RBAC via public.profiles.role.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- Helper functions for RBAC checks (SECURITY DEFINER to avoid recursive RLS)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() IN ('super_admin', 'admin', 'sales', 'content_editor'), false)
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() IN ('super_admin', 'admin'), false)
$$;

CREATE OR REPLACE FUNCTION public.can_manage_leads()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() IN ('super_admin', 'admin', 'sales'), false)
$$;

CREATE OR REPLACE FUNCTION public.can_manage_content()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() IN ('super_admin', 'admin', 'content_editor'), false)
$$;

-- ------------------------------------------------------------------------------
-- Enable RLS on ALL tables
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.localities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.builders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.builder_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_private_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_amenities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- profiles
-- ------------------------------------------------------------------------------
CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Super admins manage profiles"
  ON public.profiles FOR ALL
  USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

-- ------------------------------------------------------------------------------
-- site_settings (public read, admin write)
-- ------------------------------------------------------------------------------
CREATE POLICY "Public can read site settings"
  ON public.site_settings FOR SELECT
  USING (true);

CREATE POLICY "Admins update site settings"
  ON public.site_settings FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ------------------------------------------------------------------------------
-- localities (published public read, content editors & admins write)
-- ------------------------------------------------------------------------------
CREATE POLICY "Public reads published localities"
  ON public.localities FOR SELECT
  USING (publication_status = 'published' OR public.is_staff());

CREATE POLICY "Content managers insert localities"
  ON public.localities FOR INSERT
  WITH CHECK (public.can_manage_content());

CREATE POLICY "Content managers update localities"
  ON public.localities FOR UPDATE
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

CREATE POLICY "Admins delete localities"
  ON public.localities FOR DELETE
  USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- builders (public read verified/active, admins manage)
-- ------------------------------------------------------------------------------
CREATE POLICY "Public reads builders"
  ON public.builders FOR SELECT
  USING (true);

CREATE POLICY "Admins manage builders"
  ON public.builders FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ------------------------------------------------------------------------------
-- builder_projects (published non-demo public read, admins/content manage)
-- ------------------------------------------------------------------------------
CREATE POLICY "Public reads published builder projects"
  ON public.builder_projects FOR SELECT
  USING ((publication_status = 'published' AND is_demo = false) OR public.is_staff());

CREATE POLICY "Content managers insert builder projects"
  ON public.builder_projects FOR INSERT
  WITH CHECK (public.can_manage_content());

CREATE POLICY "Content managers update builder projects"
  ON public.builder_projects FOR UPDATE
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

CREATE POLICY "Admins delete builder projects"
  ON public.builder_projects FOR DELETE
  USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- properties (published non-demo public read, admins/content manage)
-- ------------------------------------------------------------------------------
CREATE POLICY "Public reads published properties"
  ON public.properties FOR SELECT
  USING ((publication_status = 'published' AND is_demo = false) OR public.is_staff());

CREATE POLICY "Content managers insert properties"
  ON public.properties FOR INSERT
  WITH CHECK (public.can_manage_content());

CREATE POLICY "Content managers update properties"
  ON public.properties FOR UPDATE
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

CREATE POLICY "Admins delete properties"
  ON public.properties FOR DELETE
  USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- property_private_details (STRICTLY admin & sales only — NEVER public)
-- ------------------------------------------------------------------------------
CREATE POLICY "Only admin and sales read private property details"
  ON public.property_private_details FOR SELECT
  USING (public.can_manage_leads());

CREATE POLICY "Only admins write private property details"
  ON public.property_private_details FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ------------------------------------------------------------------------------
-- property_images (visible if parent property is visible)
-- ------------------------------------------------------------------------------
CREATE POLICY "Public reads images of published properties"
  ON public.property_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = property_id
        AND ((p.publication_status = 'published' AND p.is_demo = false) OR public.is_staff())
    )
  );

CREATE POLICY "Content managers manage property images"
  ON public.property_images FOR ALL
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

-- ------------------------------------------------------------------------------
-- property_amenities (visible if parent property is visible)
-- ------------------------------------------------------------------------------
CREATE POLICY "Public reads amenities of published properties"
  ON public.property_amenities FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = property_id
        AND ((p.publication_status = 'published' AND p.is_demo = false) OR public.is_staff())
    )
  );

CREATE POLICY "Content managers manage property amenities"
  ON public.property_amenities FOR ALL
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

-- ------------------------------------------------------------------------------
-- leads (NO direct public SELECT/UPDATE/DELETE; inserts go through server API)
-- Even anon INSERT is blocked directly so rate limiting, validation, and
-- honeypot checks on the server endpoint cannot be bypassed.
-- ------------------------------------------------------------------------------
CREATE POLICY "Admin and sales read leads"
  ON public.leads FOR SELECT
  USING (public.can_manage_leads());

CREATE POLICY "Admin and sales insert leads"
  ON public.leads FOR INSERT
  WITH CHECK (public.can_manage_leads());

CREATE POLICY "Admin and sales update leads"
  ON public.leads FOR UPDATE
  USING (public.can_manage_leads())
  WITH CHECK (public.can_manage_leads());

CREATE POLICY "Only admins delete leads"
  ON public.leads FOR DELETE
  USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- site_visits (NO public access; server API inserts via service role)
-- ------------------------------------------------------------------------------
CREATE POLICY "Admin and sales read site visits"
  ON public.site_visits FOR SELECT
  USING (public.can_manage_leads());

CREATE POLICY "Admin and sales manage site visits"
  ON public.site_visits FOR ALL
  USING (public.can_manage_leads())
  WITH CHECK (public.can_manage_leads());

-- ------------------------------------------------------------------------------
-- blog_posts (published and due public read; content managers manage)
-- ------------------------------------------------------------------------------
CREATE POLICY "Public reads published blog posts"
  ON public.blog_posts FOR SELECT
  USING (
    (publication_status = 'published' AND (published_at IS NULL OR published_at <= NOW()))
    OR public.is_staff()
  );

CREATE POLICY "Content managers insert blog posts"
  ON public.blog_posts FOR INSERT
  WITH CHECK (public.can_manage_content());

CREATE POLICY "Content managers update blog posts"
  ON public.blog_posts FOR UPDATE
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

CREATE POLICY "Admins delete blog posts"
  ON public.blog_posts FOR DELETE
  USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- activity_logs (admin & sales read, staff insert own entries, no delete)
-- ------------------------------------------------------------------------------
CREATE POLICY "Admin and sales read activity logs"
  ON public.activity_logs FOR SELECT
  USING (public.can_manage_leads());

CREATE POLICY "Staff insert activity logs"
  ON public.activity_logs FOR INSERT
  WITH CHECK (public.is_staff() AND (user_id IS NULL OR user_id = auth.uid()));

-- ------------------------------------------------------------------------------
-- Storage buckets & policies
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'property-images',
    'property-images',
    true,
    5242880, -- 5 MB max per image
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'blog-images',
    'blog-images',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'private-documents',
    'private-documents',
    false, -- STRICTLY private (floor plans awaiting approval, seller docs, agreements)
    10485760, -- 10 MB max
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  )
ON CONFLICT (id) DO NOTHING;

-- Public read only on approved public buckets
CREATE POLICY "Public read property images"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('property-images', 'blog-images'));

CREATE POLICY "Content managers upload public images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('property-images', 'blog-images')
    AND public.can_manage_content()
  );

CREATE POLICY "Content managers update public images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id IN ('property-images', 'blog-images')
    AND public.can_manage_content()
  );

CREATE POLICY "Admins delete public images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('property-images', 'blog-images')
    AND public.is_admin()
  );

-- Private documents bucket: strictly admin & sales only
CREATE POLICY "Admin and sales read private documents"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'private-documents' AND public.can_manage_leads());

CREATE POLICY "Admins manage private documents"
  ON storage.objects FOR ALL
  USING (bucket_id = 'private-documents' AND public.is_admin())
  WITH CHECK (bucket_id = 'private-documents' AND public.is_admin());
