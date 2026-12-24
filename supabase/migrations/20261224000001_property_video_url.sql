-- Add optional allowlisted property video tour URL column.
ALTER TABLE public.properties
  ADD COLUMN IF NOT EXISTS video_url TEXT;

COMMENT ON COLUMN public.properties.video_url IS
  'Optional HTTPS YouTube, Vimeo, or Cloudflare Stream URL validated by application allowlist before embedding.';
