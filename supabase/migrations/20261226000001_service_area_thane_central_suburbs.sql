-- ==============================================================================
-- Service area change (2026-12-26): Central Mumbai -> Mumbai's Central Suburbs & Thane
--
-- 1. Stops if any PUBLISHED property or builder project still points at one of the
--    8 retired Central Mumbai localities, so nothing live is orphaned silently.
--    Move or unpublish those records in /admin first, then re-run.
-- 2. Upserts the 8 new localities as published.
-- 3. Archives (does NOT delete) the 8 old localities; linked drafts stay intact.
-- ==============================================================================

DO $$
DECLARE
  live_properties INT;
  live_projects INT;
BEGIN
  SELECT count(*) INTO live_properties
  FROM public.properties p
  JOIN public.localities l ON l.id = p.locality_id
  WHERE l.slug IN ('parel', 'lower-parel', 'wadala', 'sewri', 'byculla', 'matunga', 'dadar', 'sion')
    AND p.publication_status = 'published'
    AND p.is_demo = false;

  SELECT count(*) INTO live_projects
  FROM public.builder_projects b
  JOIN public.localities l ON l.id = b.locality_id
  WHERE l.slug IN ('parel', 'lower-parel', 'wadala', 'sewri', 'byculla', 'matunga', 'dadar', 'sion')
    AND b.publication_status = 'published'
    AND b.is_demo = false;

  IF live_properties > 0 OR live_projects > 0 THEN
    RAISE EXCEPTION
      'Service-area migration stopped: % published properties and % published projects are linked to retired Central Mumbai localities. Reassign or unpublish them in /admin, then run this migration again.',
      live_properties, live_projects;
  END IF;
END $$;

INSERT INTO public.localities (
  name, slug, description, overview, connectivity_content, lifestyle_content,
  buyer_considerations, verified_landmarks, faqs, related_locality_slugs,
  price_band_note, publication_status, display_order, seo_title, seo_description
)
VALUES
(
  'Thane',
  'thane',
  'A large, established city on Mumbai''s northern edge with gated towers, older societies and steady new-launch supply.',
  'Thane is a separate city in Thane district that borders Mumbai''s eastern suburbs. Its housing ranges from long-standing cooperative societies near the station to large gated towers with clubhouse amenities further out. Buyers often compare a mature, walkable neighbourhood with a newer project that offers more amenities but a longer daily commute.',
  'Thane is served by Thane station on the Central Railway and by the Eastern Express Highway towards Mumbai. Travel times differ widely by pocket and time of day, so we check your actual daily route during shortlisting instead of quoting averages.',
  'The city has its own schools, hospitals, malls and lakes, so many families can manage daily life without travelling into Mumbai. Buyers usually look closely at the approach road, water supply and how far the project is from the station.',
  'Compare RERA carpet area, not super built-up area. For under-construction projects, check the MahaRERA registration, the promised possession date and the developer''s past delivery record. For older buildings, check the Occupation Certificate and the society''s redevelopment plans.',
  '[]'::jsonb,
  '[{"question": "What kind of homes are available in Thane?", "answer": "Thane has new-launch and under-construction gated towers as well as ready homes in established societies, mostly in 1, 2 and 3 BHK configurations."}, {"question": "What should I check before buying in Thane?", "answer": "Check the project''s MahaRERA registration and quarterly updates, the RERA carpet area, the approved plan, parking allotment and the exact distance from the station or highway you will use every day."}, {"question": "How do I book a site visit in Thane?", "answer": "Share your budget and preferred pocket using the requirement form or WhatsApp. We shortlist suitable projects and fix a visit time with you; NRI buyers can ask for a video-call presentation instead."}]'::jsonb,
  ARRAY['new-thane', 'mulund', 'bhandup', 'vikhroli'],
  'Verified current asking prices are shared per active listing or on enquiry.',
  'published',
  1,
  'Properties in Thane | New Launch & Under-Construction Homes',
  'Explore new-launch, under-construction and ready homes in Thane. Compare carpet area, MahaRERA status and possession timelines, and book a site visit.'
),
(
  'New Thane',
  'new-thane',
  'Thane''s newer growth pockets, where large gated projects and townships are being planned and built.',
  'New Thane is the name commonly used for Thane''s newer residential growth areas, where much of the city''s fresh project supply is concentrated. Projects here tend to be larger gated developments with more open space and amenities. Because the term is used loosely, we always confirm the exact village or road a project is on before you decide.',
  'Access depends heavily on the specific pocket, and several road and transit projects in the wider region are still in progress. We only share connectivity that is in place today and check your daily route during shortlisting.',
  'These areas suit buyers who want newer construction, larger layouts and township amenities. Social infrastructure such as schools, hospitals and markets is still developing in some pockets, so it is worth visiting at different times of day.',
  'Confirm the project''s MahaRERA registration, land title and approved layout, and read the possession timeline carefully. Do not rely on future infrastructure promises when deciding; judge the location as it is today.',
  '[]'::jsonb,
  '[{"question": "What kind of homes are available in New Thane?", "answer": "Mostly new-launch and under-construction apartments in large gated projects and townships, typically 1, 2 and 3 BHK."}, {"question": "What should I check before buying in New Thane?", "answer": "Confirm the exact location and approach road, the MahaRERA registration and possession date, the approved layout and the developer''s delivery record. Base your decision on infrastructure that exists today."}, {"question": "How do I book a site visit in New Thane?", "answer": "Send us your budget and configuration on WhatsApp or through the requirement form. We will shortlist projects and arrange a visit, or a virtual presentation if you are abroad."}]'::jsonb,
  ARRAY['thane', 'mulund', 'bhandup', 'powai'],
  'Verified current asking prices are shared per active listing or on enquiry.',
  'published',
  2,
  'Properties in New Thane | New Launch & Township Projects',
  'New-launch and township projects in New Thane. Check MahaRERA registration, carpet area and possession timelines, then book a site visit or virtual tour.'
),
(
  'Mulund',
  'mulund',
  'A well-settled eastern suburb at Mumbai''s border with Thane, popular with families for its everyday convenience.',
  'Mulund is the last suburb of Mumbai on the Central line before Thane and is split into Mulund East and Mulund West. It is known as a settled family neighbourhood with a mix of older societies, redevelopment projects and newer towers. Many buyers choose Mulund for a Mumbai address with easy access to Thane.',
  'Mulund station is on the Central Railway. Mulund West runs along LBS Marg, and Mulund East is close to the Eastern Express Highway. We check your actual daily route as part of shortlisting.',
  'Mulund has established schools, hospitals, markets and green spaces close to residential areas. Buyers usually compare the quieter inner lanes with projects on the main roads, and look at parking and redevelopment status.',
  'Many Mulund buildings are being redeveloped, so check the redevelopment agreement, the developer''s track record and the MahaRERA registration of the new building. For resale homes, check the Occupation Certificate and society dues.',
  '[]'::jsonb,
  '[{"question": "What kind of homes are available in Mulund?", "answer": "Mulund offers redevelopment and new projects in Mulund East and West, along with ready homes in established societies, mostly 1, 2 and 3 BHK."}, {"question": "What should I check before buying in Mulund?", "answer": "For new and redevelopment projects, check the MahaRERA registration, carpet area and possession date. For ready homes, check the Occupation Certificate, title papers, society dues and parking allotment."}, {"question": "How do I book a site visit in Mulund?", "answer": "Our office is in Mulund East. Send us your requirement on WhatsApp or through the form and we will arrange visits at a time that suits you."}]'::jsonb,
  ARRAY['thane', 'bhandup', 'new-thane', 'kanjurmarg'],
  'Verified current asking prices are shared per active listing or on enquiry.',
  'published',
  3,
  'Properties in Mulund East & West | New Projects & Flats',
  'New-launch, redevelopment and ready flats in Mulund East and Mulund West. Compare carpet area and MahaRERA status, and book a site visit with our Mulund team.'
),
(
  'Bhandup',
  'bhandup',
  'An eastern suburb between Mulund and Kanjurmarg where former industrial land is turning into new residential projects.',
  'Bhandup lies on the Central line between Mulund and Kanjurmarg and is divided into Bhandup East and West. Parts of the area that were once industrial are being redeveloped into gated residential projects, alongside older housing. It often attracts buyers looking for newer construction within Mumbai''s eastern suburbs.',
  'Bhandup station is on the Central Railway, with LBS Marg on the west side and the Eastern Express Highway on the east. Travel times vary by pocket, so we check your route during shortlisting.',
  'Daily needs such as markets, schools and hospitals are available, and newer projects add amenities inside the complex. Buyers should look at the immediate surroundings, since some pockets are still changing from industrial to residential use.',
  'Check the project''s MahaRERA registration, land title and approved plans, and look at what is being built around the site. Compare RERA carpet area and the payment schedule across projects.',
  '[]'::jsonb,
  '[{"question": "What kind of homes are available in Bhandup?", "answer": "Mainly new-launch and under-construction gated projects, along with some ready homes in older buildings, mostly 1, 2 and 3 BHK."}, {"question": "What should I check before buying in Bhandup?", "answer": "Check the MahaRERA registration, land title and approvals, the surrounding land use and the RERA carpet area, and compare payment plans."}, {"question": "How do I book a site visit in Bhandup?", "answer": "Share your budget and configuration on WhatsApp or via the requirement form, and we will shortlist projects and schedule visits with you."}]'::jsonb,
  ARRAY['mulund', 'kanjurmarg', 'vikhroli', 'powai'],
  'Verified current asking prices are shared per active listing or on enquiry.',
  'published',
  4,
  'Properties in Bhandup East & West | New Launch Projects',
  'New-launch and under-construction homes in Bhandup East and West. Compare MahaRERA status, carpet area and payment plans, and book a site visit.'
),
(
  'Kanjurmarg',
  'kanjurmarg',
  'A compact eastern suburb between Bhandup and Vikhroli, close to Powai, with a growing number of new projects.',
  'Kanjurmarg sits on the Central line between Bhandup and Vikhroli, with Kanjurmarg East and West on either side of the tracks. Its location near Powai makes it a common choice for buyers who work in that area but want a different budget. New residential projects sit alongside older buildings and commercial spaces.',
  'Kanjurmarg station is on the Central Railway, and the area has road access towards Powai and the Eastern Express Highway. We check actual daily travel for your workplace during shortlisting.',
  'Residents use nearby Powai and Vikhroli for shopping and leisure, while daily needs are available locally. Buyers usually compare projects on the main roads with quieter inner pockets.',
  'Check the MahaRERA registration, approved plans and possession timeline, and compare RERA carpet area between projects. Visit the site at peak hours to understand traffic on the approach road.',
  '[]'::jsonb,
  '[{"question": "What kind of homes are available in Kanjurmarg?", "answer": "Mostly new-launch and under-construction apartments in Kanjurmarg East and West, with some ready homes in older buildings."}, {"question": "What should I check before buying in Kanjurmarg?", "answer": "Check the MahaRERA registration, approvals, possession date and RERA carpet area, and visit at peak hours to see how busy the approach road gets."}, {"question": "How do I book a site visit in Kanjurmarg?", "answer": "Tell us your budget and preferred configuration on WhatsApp or through the form. We will shortlist options and fix a visit time."}]'::jsonb,
  ARRAY['bhandup', 'vikhroli', 'powai', 'mulund'],
  'Verified current asking prices are shared per active listing or on enquiry.',
  'published',
  5,
  'Properties in Kanjurmarg East & West | New Projects',
  'New-launch and under-construction flats in Kanjurmarg near Powai. Compare MahaRERA status and carpet area, and book a site visit or virtual tour.'
),
(
  'Vikhroli',
  'vikhroli',
  'An eastern suburb with large planned developments, business parks and residential projects on both sides of the railway.',
  'Vikhroli lies on the Central line between Kanjurmarg and Ghatkopar, with Vikhroli East and West. Large parts of the area have been developed in a planned way, and it includes business parks, older residential colonies and newer gated projects. Its central position in the eastern suburbs appeals to buyers who travel to different parts of the city.',
  'Vikhroli station is on the Central Railway, the Eastern Express Highway passes on the east side, and the area connects towards Powai and the western suburbs by road. We check your real route during shortlisting.',
  'There are schools, hospitals and offices within the area, and newer projects offer in-house amenities. Buyers often compare the planned, greener pockets with busier main-road locations.',
  'Check the MahaRERA registration, land title, approvals and the developer''s delivery record. Compare RERA carpet area and confirm which side of the railway the project is on, as this affects daily travel.',
  '[]'::jsonb,
  '[{"question": "What kind of homes are available in Vikhroli?", "answer": "Vikhroli has new-launch and under-construction gated projects as well as ready homes in established colonies, mostly 1, 2 and 3 BHK."}, {"question": "What should I check before buying in Vikhroli?", "answer": "Check the MahaRERA registration, land title, approvals and possession date, compare RERA carpet area, and confirm whether East or West suits your daily travel."}, {"question": "How do I book a site visit in Vikhroli?", "answer": "Share your requirement on WhatsApp or through the requirement form and we will arrange a visit, or a video-call presentation for NRI buyers."}]'::jsonb,
  ARRAY['kanjurmarg', 'powai', 'chembur', 'bhandup'],
  'Verified current asking prices are shared per active listing or on enquiry.',
  'published',
  6,
  'Properties in Vikhroli East & West | New Launch Homes',
  'New-launch and under-construction homes in Vikhroli. Compare MahaRERA status, carpet area and possession timelines, and book a site visit.'
),
(
  'Powai',
  'powai',
  'A lakeside neighbourhood known for planned high-rise living, business parks and IIT Bombay.',
  'Powai is built around Powai Lake and is home to IIT Bombay, several business parks and large planned residential areas. It is popular with working professionals and families who want high-rise living with nearby offices, schools and restaurants. Homes range from established towers to new launches nearby.',
  'Powai connects by road to both the eastern and western suburbs, and the nearest suburban railway stations are on the Central line. Peak-hour traffic varies a lot, so we check your actual daily route during shortlisting.',
  'Powai offers schools, hospitals, malls, restaurants and lakeside walks within a short distance. Buyers usually compare the established planned areas with newer projects on the edges of Powai.',
  'Compare RERA carpet area and maintenance charges, which can be higher in amenity-rich complexes. For new projects, check the MahaRERA registration and possession date; for resale homes, check the Occupation Certificate and society dues.',
  '[]'::jsonb,
  '[{"question": "What kind of homes are available in Powai?", "answer": "Powai has high-rise apartments in established complexes and new-launch projects nearby, mostly 2 and 3 BHK, with some larger homes."}, {"question": "What should I check before buying in Powai?", "answer": "Check RERA carpet area, monthly maintenance, the MahaRERA registration and possession date for new projects, and the Occupation Certificate and society dues for ready homes."}, {"question": "How do I book a site visit in Powai?", "answer": "Send us your budget and configuration on WhatsApp or through the form. We will shortlist options and schedule visits, or a virtual presentation if you are overseas."}]'::jsonb,
  ARRAY['kanjurmarg', 'vikhroli', 'chembur', 'bhandup'],
  'Verified current asking prices are shared per active listing or on enquiry.',
  'published',
  7,
  'Properties in Powai | Lakeside Apartments & New Projects',
  'Apartments and new-launch projects in Powai. Compare carpet area, maintenance and MahaRERA status, and book a site visit or virtual tour.'
),
(
  'Chembur',
  'chembur',
  'A well-established eastern suburb with leafy residential lanes, good schools and steady redevelopment.',
  'Chembur is one of the older, well-established suburbs in eastern Mumbai, with a mix of bungalow-era lanes, cooperative societies and newer towers. Redevelopment has brought many new projects to the area. It suits buyers who want an established neighbourhood with good access to the island city.',
  'Chembur station is on the Harbour line, and the area has road access via the Eastern Express Highway and the Eastern Freeway. We check your actual daily route during shortlisting rather than quoting averages.',
  'Chembur has well-known schools, hospitals, markets and restaurants, and many residential lanes are tree-lined. Buyers usually look at parking, the condition of the approach road and the status of nearby redevelopment.',
  'Many projects in Chembur are redevelopments, so check the redevelopment agreement, the MahaRERA registration of the new building and the developer''s track record. For ready homes, check the Occupation Certificate, title papers and society dues.',
  '[]'::jsonb,
  '[{"question": "What kind of homes are available in Chembur?", "answer": "Chembur offers redevelopment and new projects alongside ready homes in established societies, mostly 1, 2 and 3 BHK."}, {"question": "What should I check before buying in Chembur?", "answer": "For redevelopment projects, check the agreement, MahaRERA registration and possession date. For ready homes, check the Occupation Certificate, title papers, society dues and parking."}, {"question": "How do I book a site visit in Chembur?", "answer": "Share your budget and configuration on WhatsApp or via the requirement form, and we will shortlist projects and arrange visits."}]'::jsonb,
  ARRAY['vikhroli', 'powai', 'kanjurmarg', 'mulund'],
  'Verified current asking prices are shared per active listing or on enquiry.',
  'published',
  8,
  'Properties in Chembur | New Projects & Redevelopment Homes',
  'New-launch and redevelopment homes in Chembur. Compare carpet area and MahaRERA status, and book a site visit or virtual presentation.'
)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  overview = EXCLUDED.overview,
  connectivity_content = EXCLUDED.connectivity_content,
  lifestyle_content = EXCLUDED.lifestyle_content,
  buyer_considerations = EXCLUDED.buyer_considerations,
  verified_landmarks = EXCLUDED.verified_landmarks,
  faqs = EXCLUDED.faqs,
  related_locality_slugs = EXCLUDED.related_locality_slugs,
  price_band_note = EXCLUDED.price_band_note,
  publication_status = EXCLUDED.publication_status,
  display_order = EXCLUDED.display_order,
  seo_title = EXCLUDED.seo_title,
  seo_description = EXCLUDED.seo_description;

UPDATE public.localities
SET publication_status = 'archived',
    display_order = display_order + 100
WHERE slug IN ('parel', 'lower-parel', 'wadala', 'sewri', 'byculla', 'matunga', 'dadar', 'sion')
  AND publication_status <> 'archived';

-- Blog category label follows the new service area (label only; post content is untouched).
ALTER TABLE public.blog_posts
  ALTER COLUMN category SET DEFAULT 'Mumbai & Thane Property Guides';

UPDATE public.blog_posts
SET category = 'Mumbai & Thane Property Guides'
WHERE category = 'Central Mumbai Property Guides';
