-- ==============================================================================
-- MahaRERA project QR code (2026-12-26)
-- A builder project may only be published with its MahaRERA registration number,
-- the verified flag and the official MahaRERA QR code (MahaRERA agent condition 2(i)).
-- NOT VALID: existing rows are not re-checked, but every insert/update must comply.
-- Unpublish older projects that lack these details (see query at the bottom).
-- ==============================================================================

ALTER TABLE public.builder_projects
  ADD COLUMN IF NOT EXISTS qr_code_url TEXT;

ALTER TABLE public.builder_projects
  DROP CONSTRAINT IF EXISTS builder_projects_publish_requires_maharera;

ALTER TABLE public.builder_projects
  ADD CONSTRAINT builder_projects_publish_requires_maharera
  CHECK (
    publication_status <> 'published'
    OR (
      rera_number IS NOT NULL AND char_length(trim(rera_number)) > 0
      AND rera_verified = true
      AND qr_code_url IS NOT NULL AND char_length(trim(qr_code_url)) > 0
    )
  ) NOT VALID;

-- Review after running: published projects that would fail the new rule.
-- SELECT id, project_name, rera_number, rera_verified, qr_code_url
-- FROM public.builder_projects
-- WHERE publication_status = 'published'
--   AND (rera_number IS NULL OR rera_verified = false OR qr_code_url IS NULL);
