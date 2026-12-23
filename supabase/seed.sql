-- ==============================================================================
-- Central Mumbai Real Estate Platform — Seed Data
-- Includes the 8 target Central Mumbai localities (ready for editorial review)
-- plus clearly labeled DEMO records kept as `is_demo = true` and `draft` so
-- they NEVER appear publicly in production.
-- ==============================================================================

-- 8 Primary Central Mumbai Localities
INSERT INTO public.localities (
  name, slug, description, overview, connectivity_content, lifestyle_content,
  buyer_considerations, verified_landmarks, faqs, related_locality_slugs,
  publication_status, display_order, seo_title, seo_description
)
VALUES
(
  'Parel',
  'parel',
  'Central Mumbai residential and healthcare hub blending redeveloped towers with established neighbourhoods.',
  'Parel sits at the heart of Central Mumbai and has transformed from a historic mill district into a high-density residential and institutional corridor. Buyers consider Parel for gated residential towers alongside established cooperative housing societies.',
  'Connectivity notes to be verified before publication: evaluate proximity to Central and Harbour suburban railway stations, the Eastern Express Highway, Monorail corridor, and arterial roads serving Lower Parel and South Mumbai.',
  'Daily convenience revolves around major tertiary healthcare institutions, schools, local markets, and neighbourhood retail. Verify exact school admissions, parking norms, and peak-hour traffic conditions during site visits.',
  'Compare carpet area efficiency, society maintenance charges, redevelopment history, MahaRERA registration (where applicable), and water/parking allocations before shortlisting.',
  '[]'::jsonb,
  '[]'::jsonb,
  ARRAY['lower-parel', 'wadala', 'sewri', 'byculla'],
  'published',
  1,
  'Properties in Parel, Central Mumbai | Flats & New Projects',
  'Explore verified residential and resale property options in Parel, Central Mumbai. Request project details, floor plans, and site visits.'
),
(
  'Lower Parel',
  'lower-parel',
  'Prime Central Mumbai business and residential district with high-rise developments and commercial spaces.',
  'Lower Parel bridges South Mumbai and Central Mumbai, combining commercial office hubs with premium residential towers and selective resale inventory.',
  'Connectivity notes to be verified before publication: assess commute times to Western and Central rail corridors, Senapati Bapat Marg, and upcoming metro interchanges.',
  'Known for office campuses, dining, and retail malls. Buyers should evaluate road noise, tower egress times during office rush hours, and visitor parking availability.',
  'In Lower Parel, budgets frequently span above the ₹1 Cr–₹3 Cr range for larger configurations. Review total cost of ownership including stamp duty, registration, floor-rise charges, and club/maintenance fees.',
  '[]'::jsonb,
  '[]'::jsonb,
  ARRAY['parel', 'byculla', 'dadar', 'sewri'],
  'published',
  2,
  'Properties in Lower Parel, Central Mumbai | Residential & Commercial',
  'Browse verified residential and commercial property listings in Lower Parel, Central Mumbai. Enquire for pricing, availability, and site visits.'
),
(
  'Wadala',
  'wadala',
  'Planned residential pocket in Central Mumbai with gated townships and Eastern Freeway access.',
  'Wadala draws both end-users and long-term homebuyers seeking modern township layouts and comparatively wider internal roads within Central Mumbai.',
  'Connectivity notes to be verified before publication: check distance to Wadala Road Harbour Line station, the Monorail network, Eastern Freeway, and key east-west connectors.',
  'Homebuyers often review campus amenities, green pockets, nearby educational institutions, and proximity to Matunga and Sion social infrastructure.',
  'Distinguish between Wadala East and Wadala West micro-markets, confirm exact carpet area vs built-up area, and verify tower completion timelines and OC status for ready homes.',
  '[]'::jsonb,
  '[]'::jsonb,
  ARRAY['sion', 'matunga', 'sewri', 'parel'],
  'published',
  3,
  'Properties in Wadala, Central Mumbai | Flats & Builder Projects',
  'Explore residential apartments, resale flats, and new launch projects in Wadala, Central Mumbai. Request verified details and book a site visit.'
),
(
  'Sewri',
  'sewri',
  'Emerging eastern waterfront corridor in Central Mumbai attracting renewed residential interest.',
  'Sewri sits along Mumbai''s eastern harbour edge, historically industrial and increasingly evaluated by homebuyers tracking eastern corridor infrastructure and new residential supply.',
  'Connectivity notes to be verified before publication: verify access to Sewri Harbour Line station, Eastern Express Highway, and the Mumbai Trans Harbour Link (Atal Setu) interchange where relevant.',
  'Buyers should physically inspect immediate street conditions, surrounding land use, ongoing infrastructure works, and essential retail access before committing.',
  'Check zoning, industrial buffer surroundings, MahaRERA project filings, and realistic possession timelines on under-construction options.',
  '[]'::jsonb,
  '[]'::jsonb,
  ARRAY['parel', 'wadala', 'byculla', 'matunga'],
  'published',
  4,
  'Properties in Sewri, Central Mumbai | Flats & New Launches',
  'Discover residential properties and buyer guidance for Sewri, Central Mumbai. Verify project status, connectivity, and pricing with our team.'
),
(
  'Byculla',
  'byculla',
  'Heritage Central Mumbai neighbourhood combining old-world charm with modern high-rise redevelopment.',
  'Byculla offers a distinctive Central Mumbai location connecting South Mumbai with Parel and Dadar, with a mix of established residential pockets and newer gated towers.',
  'Connectivity notes to be verified before publication: confirm walking distance to Byculla Central Line station, arterial roads, and South Mumbai commute routes.',
  'Known for long-standing markets, heritage precincts, and community institutions. Visit at different times of day to assess street width and traffic flow.',
  'For resale flats, review building age, structural audit history, society NOC procedures, and share certificate chain of title through an independent lawyer.',
  '[]'::jsonb,
  '[]'::jsonb,
  ARRAY['parel', 'lower-parel', 'sewri', 'dadar'],
  'published',
  5,
  'Properties in Byculla, Central Mumbai | Flats & Resale Homes',
  'Search verified flats, resale apartments, and new residential projects in Byculla, Central Mumbai. Enquire for carpet areas and site visits.'
),
(
  'Matunga',
  'matunga',
  'Well-established residential and educational neighbourhood valued by families in Central Mumbai.',
  'Matunga is recognized across Mumbai for its leafy lanes, educational institutions, cultural heritage, and strong end-user demand in both Matunga East and Matunga West.',
  'Connectivity notes to be verified before publication: evaluate access to Central and Western rail stations, Eastern Express Highway, and bus/cab availability.',
  'Popular with families prioritizing schools, colleges, parks, temples, and traditional neighbourhood markets over high-density commercial districts.',
  'Compare East vs West micro-market pricing, redevelopment stage of cooperative housing societies, and actual parking availability for compact boutique buildings.',
  '[]'::jsonb,
  '[]'::jsonb,
  ARRAY['dadar', 'sion', 'wadala', 'parel'],
  'published',
  6,
  'Properties in Matunga, Central Mumbai | Family Homes & Resale',
  'Find residential flats and redevelopment opportunities in Matunga, Central Mumbai. Request verified property details and site visits.'
),
(
  'Dadar',
  'dadar',
  'Central Mumbai transit and cultural landmark with strong residential and commercial demand.',
  'Dadar sits at the geographic midpoint of Mumbai, connecting Central and Western rail networks with established residential neighbourhoods and high-street retail.',
  'Connectivity notes to be verified before publication: verify proximity to Dadar rail junction, major road flyovers, and key north-south travel corridors.',
  'High walkability, iconic retail markets, schools, and dining make Dadar a consistent preference for multi-generational families and business owners.',
  'Evaluate street congestion, noise insulation, building age for resale properties, and society redevelopment clauses before making an offer.',
  '[]'::jsonb,
  '[]'::jsonb,
  ARRAY['matunga', 'parel', 'lower-parel', 'sion'],
  'published',
  7,
  'Properties in Dadar, Central Mumbai | Flats & Commercial Spaces',
  'Explore residential and commercial properties in Dadar, Central Mumbai. Get transparent details, locality insights, and site visit support.'
),
(
  'Sion',
  'sion',
  'Strategic northern gateway to Central Mumbai offering value-conscious residential options.',
  'Sion connects Central Mumbai with the eastern suburbs and BKC corridor, attracting buyers seeking accessible ₹1 Cr–₹3 Cr budgets alongside established housing societies.',
  'Connectivity notes to be verified before publication: check distance to Sion Central Line station, Eastern Express Highway, and Bandra-Kurla Complex road approaches.',
  'Offers established hospitals, colleges, parks, and everyday markets. Buyers should assess low-lying pockets and monsoon drainage history for specific streets.',
  'Compare redevelopment projects vs ready resale apartments, review OC/CC documentation, and inspect natural ventilation and surrounding plot development.',
  '[]'::jsonb,
  '[]'::jsonb,
  ARRAY['wadala', 'matunga', 'dadar', 'parel'],
  'published',
  8,
  'Properties in Sion, Central Mumbai | Flats & Resale Options',
  'View residential flats, resale homes, and new projects in Sion, Central Mumbai. Request verified availability and arrange a consultation.'
)
ON CONFLICT (slug) DO NOTHING;

-- ------------------------------------------------------------------------------
-- Clearly Labeled DEMO Builder & Properties (is_demo = true, publication_status = 'draft')
-- These will NEVER appear publicly in production due to RLS & app filters.
-- ------------------------------------------------------------------------------
INSERT INTO public.builders (name, slug, description, verification_status)
VALUES (
  'DEMO Developer (Replace in Admin)',
  'demo-developer',
  'DEMO placeholder record for local testing only. Do not publish in production.',
  'unverified'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.properties (
  title, slug, description, property_category, listing_type, locality_id,
  price, price_visibility, bedrooms, bathrooms, balconies, carpet_area,
  floor_number, total_floors, parking, furnishing_status, possession_status,
  featured, is_demo, publication_status, seo_title, seo_description
)
SELECT
  'DEMO — 2 BHK Residential Apartment in Wadala',
  'demo-2-bhk-apartment-in-wadala',
  'DEMO LISTING FOR LOCAL DEVELOPMENT ONLY. Replace with genuine verified inventory uploaded through the Admin Dashboard before production launch.',
  'residential',
  'resale',
  l.id,
  21500000,
  'exact',
  2, 2, 1, 680,
  12, 28, '1 Covered', 'semi_furnished', 'ready_to_move',
  true, true, 'draft',
  'DEMO 2 BHK Apartment in Wadala (Not for Production)',
  'DEMO record for local UI and search testing only.'
FROM public.localities l WHERE l.slug = 'wadala'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.properties (
  title, slug, description, property_category, listing_type, locality_id,
  price, price_visibility, bedrooms, bathrooms, carpet_area,
  furnishing_status, possession_status, featured, is_demo, publication_status
)
SELECT
  'DEMO — 3 BHK Builder Project Unit in Parel',
  'demo-3-bhk-builder-project-parel',
  'DEMO LISTING FOR LOCAL DEVELOPMENT ONLY. Verify MahaRERA registration, pricing, and builder authorization before entering real projects.',
  'residential',
  'new_launch',
  l.id,
  NULL,
  'contact_for_price',
  3, 3, 1020,
  'unfurnished', 'under_construction',
  true, true, 'draft'
FROM public.localities l WHERE l.slug = 'parel'
ON CONFLICT (slug) DO NOTHING;
