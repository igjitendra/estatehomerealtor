-- ==============================================================================
-- Central Mumbai Real Estate Platform — Initial PostgreSQL Schema
-- Migration: 20261223000001_initial_schema.sql
-- Designed for Supabase PostgreSQL with strict constraints, FKs, and indexes.
-- ==============================================================================

-- Enable pgcrypto for gen_random_uuid() if not already enabled
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ------------------------------------------------------------------------------
-- Reusable updated_at trigger function
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ------------------------------------------------------------------------------
-- Enum-like check constraints (easier to evolve than Postgres ENUM types)
-- ------------------------------------------------------------------------------

-- 1. profiles (linked 1:1 to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 1),
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'sales'
    CHECK (role IN ('super_admin', 'admin', 'sales', 'content_editor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. site_settings (single-row admin-editable business configuration)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  business_name TEXT,
  tagline TEXT,
  phone TEXT,
  whatsapp_number TEXT,
  email TEXT,
  office_address TEXT,
  city TEXT NOT NULL DEFAULT 'Mumbai',
  state TEXT NOT NULL DEFAULT 'Maharashtra',
  pincode TEXT,
  google_maps_embed_url TEXT,
  maharera_agent_id TEXT,
  business_hours TEXT,
  brokerage_disclosure TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.site_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 3. localities (Central Mumbai micro-market landing pages)
CREATE TABLE IF NOT EXISTS public.localities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE CHECK (char_length(trim(name)) >= 2),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description TEXT NOT NULL DEFAULT '',
  overview TEXT NOT NULL DEFAULT '',
  connectivity_content TEXT NOT NULL DEFAULT '',
  lifestyle_content TEXT NOT NULL DEFAULT '',
  buyer_considerations TEXT NOT NULL DEFAULT '',
  verified_landmarks JSONB NOT NULL DEFAULT '[]'::jsonb,
  faqs JSONB NOT NULL DEFAULT '[]'::jsonb,
  related_locality_slugs TEXT[] NOT NULL DEFAULT '{}'::text[],
  price_band_note TEXT,
  seo_title TEXT,
  seo_description TEXT,
  publication_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'published', 'archived')),
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_localities_status_slug
  ON public.localities (publication_status, slug);

CREATE TRIGGER trg_localities_updated_at
  BEFORE UPDATE ON public.localities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. builders
CREATE TABLE IF NOT EXISTS public.builders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE CHECK (char_length(trim(name)) >= 2),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description TEXT NOT NULL DEFAULT '',
  website TEXT,
  contact_information TEXT,
  verification_status TEXT NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('unverified', 'pending', 'verified')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_builders_updated_at
  BEFORE UPDATE ON public.builders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. builder_projects
CREATE TABLE IF NOT EXISTS public.builder_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  builder_id UUID NOT NULL REFERENCES public.builders(id) ON DELETE RESTRICT,
  locality_id UUID NOT NULL REFERENCES public.localities(id) ON DELETE RESTRICT,
  project_name TEXT NOT NULL CHECK (char_length(trim(project_name)) >= 2),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description TEXT NOT NULL DEFAULT '',
  project_type TEXT NOT NULL DEFAULT 'residential'
    CHECK (project_type IN ('residential', 'commercial', 'mixed_use')),
  project_status TEXT NOT NULL DEFAULT 'new_launch'
    CHECK (project_status IN ('new_launch', 'under_construction', 'ready_to_move', 'completed')),
  rera_number TEXT,
  rera_verified BOOLEAN NOT NULL DEFAULT false,
  configurations TEXT,
  starting_price NUMERIC(14, 2) CHECK (starting_price IS NULL OR starting_price > 0),
  possession_date DATE,
  amenities JSONB NOT NULL DEFAULT '[]'::jsonb,
  approved_images JSONB NOT NULL DEFAULT '[]'::jsonb,
  official_website_url TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT false,
  seo_title TEXT,
  seo_description TEXT,
  publication_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'published', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_builder_projects_locality_status
  ON public.builder_projects (locality_id, publication_status, project_status);
CREATE INDEX IF NOT EXISTS idx_builder_projects_builder
  ON public.builder_projects (builder_id);

CREATE TRIGGER trg_builder_projects_updated_at
  BEFORE UPDATE ON public.builder_projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. properties
CREATE TABLE IF NOT EXISTS public.properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE DEFAULT ('CM-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 5),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description TEXT NOT NULL DEFAULT '',
  property_category TEXT NOT NULL
    CHECK (property_category IN ('residential', 'commercial')),
  listing_type TEXT NOT NULL
    CHECK (listing_type IN ('builder_project', 'new_launch', 'resale', 'under_construction', 'ready_to_move')),
  locality_id UUID NOT NULL REFERENCES public.localities(id) ON DELETE RESTRICT,
  address TEXT,
  address_public BOOLEAN NOT NULL DEFAULT false,
  price NUMERIC(14, 2) CHECK (price IS NULL OR price > 0),
  price_visibility TEXT NOT NULL DEFAULT 'contact_for_price'
    CHECK (price_visibility IN ('exact', 'starting_from', 'contact_for_price')),
  bedrooms NUMERIC(3, 1) CHECK (bedrooms IS NULL OR (bedrooms >= 0 AND bedrooms <= 20)),
  bathrooms INT CHECK (bathrooms IS NULL OR (bathrooms >= 0 AND bathrooms <= 20)),
  balconies INT CHECK (balconies IS NULL OR (balconies >= 0 AND balconies <= 10)),
  carpet_area NUMERIC(10, 2) CHECK (carpet_area IS NULL OR carpet_area > 0),
  built_up_area NUMERIC(10, 2) CHECK (built_up_area IS NULL OR built_up_area > 0),
  floor_number INT CHECK (floor_number IS NULL OR floor_number >= -3),
  total_floors INT CHECK (total_floors IS NULL OR total_floors >= 1),
  parking TEXT,
  furnishing_status TEXT
    CHECK (furnishing_status IS NULL OR furnishing_status IN ('unfurnished', 'semi_furnished', 'fully_furnished')),
  possession_status TEXT
    CHECK (possession_status IS NULL OR possession_status IN ('ready_to_move', 'under_construction', 'new_launch')),
  construction_status TEXT,
  possession_date DATE,
  builder_id UUID REFERENCES public.builders(id) ON DELETE SET NULL,
  project_id UUID REFERENCES public.builder_projects(id) ON DELETE SET NULL,
  rera_number TEXT,
  rera_verified BOOLEAN NOT NULL DEFAULT false,
  connectivity_details TEXT,
  floor_plan_path TEXT,
  featured BOOLEAN NOT NULL DEFAULT false,
  is_demo BOOLEAN NOT NULL DEFAULT false,
  availability_status TEXT NOT NULL DEFAULT 'available'
    CHECK (availability_status IN ('available', 'under_offer', 'sold', 'unavailable')),
  publication_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'published', 'archived')),
  seo_title TEXT,
  seo_description TEXT,
  canonical_url TEXT,
  robots_index BOOLEAN NOT NULL DEFAULT true,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_price_when_visible
    CHECK (price_visibility = 'contact_for_price' OR price IS NOT NULL),
  CONSTRAINT chk_floor_bounds
    CHECK (floor_number IS NULL OR total_floors IS NULL OR floor_number <= total_floors),
  CONSTRAINT chk_area_bounds
    CHECK (built_up_area IS NULL OR carpet_area IS NULL OR built_up_area >= carpet_area)
);

-- Indexes for frequently filtered search fields
CREATE INDEX IF NOT EXISTS idx_properties_pub_avail_created
  ON public.properties (publication_status, availability_status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_properties_locality_pub
  ON public.properties (locality_id, publication_status);
CREATE INDEX IF NOT EXISTS idx_properties_category_listing
  ON public.properties (property_category, listing_type, publication_status);
CREATE INDEX IF NOT EXISTS idx_properties_price
  ON public.properties (price) WHERE publication_status = 'published' AND price_visibility <> 'contact_for_price';
CREATE INDEX IF NOT EXISTS idx_properties_bedrooms
  ON public.properties (bedrooms) WHERE publication_status = 'published';
CREATE INDEX IF NOT EXISTS idx_properties_carpet_area
  ON public.properties (carpet_area) WHERE publication_status = 'published';
CREATE INDEX IF NOT EXISTS idx_properties_featured
  ON public.properties (featured, published_at DESC) WHERE publication_status = 'published' AND featured = true;

CREATE TRIGGER trg_properties_updated_at
  BEFORE UPDATE ON public.properties
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. property_private_details (strictly admin/sales only — never exposed publicly)
CREATE TABLE IF NOT EXISTS public.property_private_details (
  property_id UUID PRIMARY KEY REFERENCES public.properties(id) ON DELETE CASCADE,
  seller_name TEXT,
  seller_phone TEXT,
  seller_email TEXT,
  exact_unit_number TEXT,
  brokerage_terms TEXT,
  internal_notes TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_property_private_details_updated_at
  BEFORE UPDATE ON public.property_private_details
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. property_images
CREATE TABLE IF NOT EXISTS public.property_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  alt_text TEXT NOT NULL CHECK (char_length(trim(alt_text)) >= 3),
  display_order INT NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_property_images_property_order
  ON public.property_images (property_id, display_order);

-- 9. property_amenities
CREATE TABLE IF NOT EXISTS public.property_amenities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  amenity_name TEXT NOT NULL CHECK (char_length(trim(amenity_name)) >= 2),
  UNIQUE (property_id, amenity_name)
);

CREATE INDEX IF NOT EXISTS idx_property_amenities_property
  ON public.property_amenities (property_id);

-- 10. leads
CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email TEXT,
  phone TEXT NOT NULL CHECK (char_length(trim(phone)) >= 7),
  whatsapp_number TEXT,
  country_of_residence TEXT,
  lead_type TEXT NOT NULL
    CHECK (lead_type IN ('buyer', 'seller', 'nri', 'site_visit', 'requirement', 'general', 'builder')),
  budget_min NUMERIC(14, 2) CHECK (budget_min IS NULL OR budget_min >= 0),
  budget_max NUMERIC(14, 2) CHECK (budget_max IS NULL OR budget_max >= 0),
  expected_selling_price NUMERIC(14, 2) CHECK (expected_selling_price IS NULL OR expected_selling_price >= 0),
  preferred_locality TEXT,
  property_type TEXT,
  bhk TEXT,
  purchase_purpose TEXT,
  property_id UUID REFERENCES public.properties(id) ON DELETE SET NULL,
  message TEXT,
  source TEXT NOT NULL DEFAULT 'website',
  campaign TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_content TEXT,
  utm_term TEXT,
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  lead_status TEXT NOT NULL DEFAULT 'new'
    CHECK (lead_status IN ('new', 'contacted', 'qualified', 'site_visit_scheduled', 'negotiation', 'closed_won', 'closed_lost', 'spam')),
  consent_status BOOLEAN NOT NULL DEFAULT false CHECK (consent_status = true),
  consent_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  follow_up_date DATE,
  internal_notes TEXT,
  dedup_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leads_status_created
  ON public.leads (lead_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_type_locality
  ON public.leads (lead_type, preferred_locality);
CREATE INDEX IF NOT EXISTS idx_leads_assigned
  ON public.leads (assigned_to) WHERE assigned_to IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_leads_dedup
  ON public.leads (dedup_hash, created_at DESC) WHERE dedup_hash IS NOT NULL;

CREATE TRIGGER trg_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 11. site_visits
CREATE TABLE IF NOT EXISTS public.site_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  requested_date DATE NOT NULL,
  requested_time TEXT NOT NULL,
  visit_status TEXT NOT NULL DEFAULT 'requested'
    CHECK (visit_status IN ('requested', 'confirmed', 'rescheduled', 'completed', 'cancelled', 'no_show')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_site_visits_date_status
  ON public.site_visits (requested_date, visit_status);
CREATE INDEX IF NOT EXISTS idx_site_visits_property
  ON public.site_visits (property_id);

-- 12. blog_posts
CREATE TABLE IF NOT EXISTS public.blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 5),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  excerpt TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  featured_image TEXT,
  featured_image_alt TEXT,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name TEXT,
  category TEXT NOT NULL DEFAULT 'Central Mumbai Property Guides',
  tags TEXT[] NOT NULL DEFAULT '{}'::text[],
  faqs JSONB NOT NULL DEFAULT '[]'::jsonb,
  seo_title TEXT,
  seo_description TEXT,
  canonical_url TEXT,
  robots_index BOOLEAN NOT NULL DEFAULT true,
  publication_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'scheduled', 'published', 'archived')),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_blog_posts_status_pub
  ON public.blog_posts (publication_status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_posts_category
  ON public.blog_posts (category, publication_status);

CREATE TRIGGER trg_blog_posts_updated_at
  BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 13. activity_logs
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  activity_type TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_lead
  ON public.activity_logs (lead_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created
  ON public.activity_logs (created_at DESC);

-- ------------------------------------------------------------------------------
-- Auto-create profile row on Supabase auth signup (lowest-privilege role)
-- Promote to super_admin manually via SQL after verifying owner email.
-- ------------------------------------------------------------------------------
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
    'sales'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
