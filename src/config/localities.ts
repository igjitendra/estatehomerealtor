import type { Locality } from '@/types/database';

/**
 * Baseline editorial content for the 8 areas we serve in Mumbai’s Central Suburbs & Thane.
 * Used as fallback when Supabase is not yet connected OR merged with DB edits.
 * Facts requiring field verification (exact distances, travel times, price trends,
 * landmarks, future infrastructure dates) are intentionally NOT included.
 */
export const CORE_LOCALITIES: Omit<Locality, 'id' | 'created_at' | 'updated_at'>[] = [
  {
    name: 'Thane',
    slug: 'thane',
    description:
      'A large, established city on Mumbai’s northern edge with gated towers, older societies and steady new-launch supply.',
    overview:
      'Thane is a separate city in Thane district that borders Mumbai’s eastern suburbs. Its housing ranges from long-standing cooperative societies near the station to large gated towers with clubhouse amenities further out. Buyers often compare a mature, walkable neighbourhood with a newer project that offers more amenities but a longer daily commute.',
    connectivity_content:
      'Thane is served by Thane station on the Central Railway and by the Eastern Express Highway towards Mumbai. Travel times differ widely by pocket and time of day, so we check your actual daily route during shortlisting instead of quoting averages.',
    lifestyle_content:
      'The city has its own schools, hospitals, malls and lakes, so many families can manage daily life without travelling into Mumbai. Buyers usually look closely at the approach road, water supply and how far the project is from the station.',
    buyer_considerations:
      'Compare RERA carpet area, not super built-up area. For under-construction projects, check the MahaRERA registration, the promised possession date and the developer’s past delivery record. For older buildings, check the Occupation Certificate and the society’s redevelopment plans.',
    verified_landmarks: [],
    faqs: [
      {
        question: 'What kind of homes are available in Thane?',
        answer:
          'Thane has new-launch and under-construction gated towers as well as ready homes in established societies, mostly in 1, 2 and 3 BHK configurations.',
      },
      {
        question: 'What should I check before buying in Thane?',
        answer:
          'Check the project’s MahaRERA registration and quarterly updates, the RERA carpet area, the approved plan, parking allotment and the exact distance from the station or highway you will use every day.',
      },
      {
        question: 'How do I book a site visit in Thane?',
        answer:
          'Share your budget and preferred pocket using the requirement form or WhatsApp. We shortlist suitable projects and fix a visit time with you; NRI buyers can ask for a video-call presentation instead.',
      },
    ],
    related_locality_slugs: ['new-thane', 'mulund', 'bhandup', 'vikhroli'],
    price_band_note: 'Verified current asking prices are shared per active listing or on enquiry.',
    seo_title: 'Properties in Thane | New Launch & Under-Construction Homes',
    seo_description:
      'Explore new-launch, under-construction and ready homes in Thane. Compare carpet area, MahaRERA status and possession timelines, and book a site visit.',
    publication_status: 'published',
    display_order: 1,
  },
  {
    name: 'New Thane',
    slug: 'new-thane',
    description:
      'Thane’s newer growth pockets, where large gated projects and townships are being planned and built.',
    overview:
      'New Thane is the name commonly used for Thane’s newer residential growth areas, where much of the city’s fresh project supply is concentrated. Projects here tend to be larger gated developments with more open space and amenities. Because the term is used loosely, we always confirm the exact village or road a project is on before you decide.',
    connectivity_content:
      'Access depends heavily on the specific pocket, and several road and transit projects in the wider region are still in progress. We only share connectivity that is in place today and check your daily route during shortlisting.',
    lifestyle_content:
      'These areas suit buyers who want newer construction, larger layouts and township amenities. Social infrastructure such as schools, hospitals and markets is still developing in some pockets, so it is worth visiting at different times of day.',
    buyer_considerations:
      'Confirm the project’s MahaRERA registration, land title and approved layout, and read the possession timeline carefully. Do not rely on future infrastructure promises when deciding; judge the location as it is today.',
    verified_landmarks: [],
    faqs: [
      {
        question: 'What kind of homes are available in New Thane?',
        answer:
          'Mostly new-launch and under-construction apartments in large gated projects and townships, typically 1, 2 and 3 BHK.',
      },
      {
        question: 'What should I check before buying in New Thane?',
        answer:
          'Confirm the exact location and approach road, the MahaRERA registration and possession date, the approved layout and the developer’s delivery record. Base your decision on infrastructure that exists today.',
      },
      {
        question: 'How do I book a site visit in New Thane?',
        answer:
          'Send us your budget and configuration on WhatsApp or through the requirement form. We will shortlist projects and arrange a visit, or a virtual presentation if you are abroad.',
      },
    ],
    related_locality_slugs: ['thane', 'mulund', 'bhandup', 'powai'],
    price_band_note: 'Verified current asking prices are shared per active listing or on enquiry.',
    seo_title: 'Properties in New Thane | New Launch & Township Projects',
    seo_description:
      'New-launch and township projects in New Thane. Check MahaRERA registration, carpet area and possession timelines, then book a site visit or virtual tour.',
    publication_status: 'published',
    display_order: 2,
  },
  {
    name: 'Mulund',
    slug: 'mulund',
    description:
      'A well-settled eastern suburb at Mumbai’s border with Thane, popular with families for its everyday convenience.',
    overview:
      'Mulund is the last suburb of Mumbai on the Central line before Thane and is split into Mulund East and Mulund West. It is known as a settled family neighbourhood with a mix of older societies, redevelopment projects and newer towers. Many buyers choose Mulund for a Mumbai address with easy access to Thane.',
    connectivity_content:
      'Mulund station is on the Central Railway. Mulund West runs along LBS Marg, and Mulund East is close to the Eastern Express Highway. We check your actual daily route as part of shortlisting.',
    lifestyle_content:
      'Mulund has established schools, hospitals, markets and green spaces close to residential areas. Buyers usually compare the quieter inner lanes with projects on the main roads, and look at parking and redevelopment status.',
    buyer_considerations:
      'Many Mulund buildings are being redeveloped, so check the redevelopment agreement, the developer’s track record and the MahaRERA registration of the new building. For resale homes, check the Occupation Certificate and society dues.',
    verified_landmarks: [],
    faqs: [
      {
        question: 'What kind of homes are available in Mulund?',
        answer:
          'Mulund offers redevelopment and new projects in Mulund East and West, along with ready homes in established societies, mostly 1, 2 and 3 BHK.',
      },
      {
        question: 'What should I check before buying in Mulund?',
        answer:
          'For new and redevelopment projects, check the MahaRERA registration, carpet area and possession date. For ready homes, check the Occupation Certificate, title papers, society dues and parking allotment.',
      },
      {
        question: 'How do I book a site visit in Mulund?',
        answer:
          'Send us your requirement on WhatsApp, call our desk, or fill out the form and we will arrange site visits in Mulund at a time that suits you.',
      },
    ],
    related_locality_slugs: ['thane', 'bhandup', 'new-thane', 'kanjurmarg'],
    price_band_note: 'Verified current asking prices are shared per active listing or on enquiry.',
    seo_title: 'Properties in Mulund East & West | New Projects & Flats',
    seo_description:
      'New-launch, redevelopment and ready flats in Mulund East and Mulund West. Compare carpet area and MahaRERA status, and book a site visit with our Mulund team.',
    publication_status: 'published',
    display_order: 3,
  },
  {
    name: 'Bhandup',
    slug: 'bhandup',
    description:
      'An eastern suburb between Mulund and Kanjurmarg where former industrial land is turning into new residential projects.',
    overview:
      'Bhandup lies on the Central line between Mulund and Kanjurmarg and is divided into Bhandup East and West. Parts of the area that were once industrial are being redeveloped into gated residential projects, alongside older housing. It often attracts buyers looking for newer construction within Mumbai’s eastern suburbs.',
    connectivity_content:
      'Bhandup station is on the Central Railway, with LBS Marg on the west side and the Eastern Express Highway on the east. Travel times vary by pocket, so we check your route during shortlisting.',
    lifestyle_content:
      'Daily needs such as markets, schools and hospitals are available, and newer projects add amenities inside the complex. Buyers should look at the immediate surroundings, since some pockets are still changing from industrial to residential use.',
    buyer_considerations:
      'Check the project’s MahaRERA registration, land title and approved plans, and look at what is being built around the site. Compare RERA carpet area and the payment schedule across projects.',
    verified_landmarks: [],
    faqs: [
      {
        question: 'What kind of homes are available in Bhandup?',
        answer:
          'Mainly new-launch and under-construction gated projects, along with some ready homes in older buildings, mostly 1, 2 and 3 BHK.',
      },
      {
        question: 'What should I check before buying in Bhandup?',
        answer:
          'Check the MahaRERA registration, land title and approvals, the surrounding land use and the RERA carpet area, and compare payment plans.',
      },
      {
        question: 'How do I book a site visit in Bhandup?',
        answer:
          'Share your budget and configuration on WhatsApp or via the requirement form, and we will shortlist projects and schedule visits with you.',
      },
    ],
    related_locality_slugs: ['mulund', 'kanjurmarg', 'vikhroli', 'powai'],
    price_band_note: 'Verified current asking prices are shared per active listing or on enquiry.',
    seo_title: 'Properties in Bhandup East & West | New Launch Projects',
    seo_description:
      'New-launch and under-construction homes in Bhandup East and West. Compare MahaRERA status, carpet area and payment plans, and book a site visit.',
    publication_status: 'published',
    display_order: 4,
  },
  {
    name: 'Kanjurmarg',
    slug: 'kanjurmarg',
    description:
      'A compact eastern suburb between Bhandup and Vikhroli, close to Powai, with a growing number of new projects.',
    overview:
      'Kanjurmarg sits on the Central line between Bhandup and Vikhroli, with Kanjurmarg East and West on either side of the tracks. Its location near Powai makes it a common choice for buyers who work in that area but want a different budget. New residential projects sit alongside older buildings and commercial spaces.',
    connectivity_content:
      'Kanjurmarg station is on the Central Railway, and the area has road access towards Powai and the Eastern Express Highway. We check actual daily travel for your workplace during shortlisting.',
    lifestyle_content:
      'Residents use nearby Powai and Vikhroli for shopping and leisure, while daily needs are available locally. Buyers usually compare projects on the main roads with quieter inner pockets.',
    buyer_considerations:
      'Check the MahaRERA registration, approved plans and possession timeline, and compare RERA carpet area between projects. Visit the site at peak hours to understand traffic on the approach road.',
    verified_landmarks: [],
    faqs: [
      {
        question: 'What kind of homes are available in Kanjurmarg?',
        answer:
          'Mostly new-launch and under-construction apartments in Kanjurmarg East and West, with some ready homes in older buildings.',
      },
      {
        question: 'What should I check before buying in Kanjurmarg?',
        answer:
          'Check the MahaRERA registration, approvals, possession date and RERA carpet area, and visit at peak hours to see how busy the approach road gets.',
      },
      {
        question: 'How do I book a site visit in Kanjurmarg?',
        answer:
          'Tell us your budget and preferred configuration on WhatsApp or through the form. We will shortlist options and fix a visit time.',
      },
    ],
    related_locality_slugs: ['bhandup', 'vikhroli', 'powai', 'mulund'],
    price_band_note: 'Verified current asking prices are shared per active listing or on enquiry.',
    seo_title: 'Properties in Kanjurmarg East & West | New Projects',
    seo_description:
      'New-launch and under-construction flats in Kanjurmarg near Powai. Compare MahaRERA status and carpet area, and book a site visit or virtual tour.',
    publication_status: 'published',
    display_order: 5,
  },
  {
    name: 'Vikhroli',
    slug: 'vikhroli',
    description:
      'An eastern suburb with large planned developments, business parks and residential projects on both sides of the railway.',
    overview:
      'Vikhroli lies on the Central line between Kanjurmarg and Ghatkopar, with Vikhroli East and West. Large parts of the area have been developed in a planned way, and it includes business parks, older residential colonies and newer gated projects. Its central position in the eastern suburbs appeals to buyers who travel to different parts of the city.',
    connectivity_content:
      'Vikhroli station is on the Central Railway, the Eastern Express Highway passes on the east side, and the area connects towards Powai and the western suburbs by road. We check your real route during shortlisting.',
    lifestyle_content:
      'There are schools, hospitals and offices within the area, and newer projects offer in-house amenities. Buyers often compare the planned, greener pockets with busier main-road locations.',
    buyer_considerations:
      'Check the MahaRERA registration, land title, approvals and the developer’s delivery record. Compare RERA carpet area and confirm which side of the railway the project is on, as this affects daily travel.',
    verified_landmarks: [],
    faqs: [
      {
        question: 'What kind of homes are available in Vikhroli?',
        answer:
          'Vikhroli has new-launch and under-construction gated projects as well as ready homes in established colonies, mostly 1, 2 and 3 BHK.',
      },
      {
        question: 'What should I check before buying in Vikhroli?',
        answer:
          'Check the MahaRERA registration, land title, approvals and possession date, compare RERA carpet area, and confirm whether East or West suits your daily travel.',
      },
      {
        question: 'How do I book a site visit in Vikhroli?',
        answer:
          'Share your requirement on WhatsApp or through the requirement form and we will arrange a visit, or a video-call presentation for NRI buyers.',
      },
    ],
    related_locality_slugs: ['kanjurmarg', 'powai', 'chembur', 'bhandup'],
    price_band_note: 'Verified current asking prices are shared per active listing or on enquiry.',
    seo_title: 'Properties in Vikhroli East & West | New Launch Homes',
    seo_description:
      'New-launch and under-construction homes in Vikhroli. Compare MahaRERA status, carpet area and possession timelines, and book a site visit.',
    publication_status: 'published',
    display_order: 6,
  },
  {
    name: 'Powai',
    slug: 'powai',
    description:
      'A lakeside neighbourhood known for planned high-rise living, business parks and IIT Bombay.',
    overview:
      'Powai is built around Powai Lake and is home to IIT Bombay, several business parks and large planned residential areas. It is popular with working professionals and families who want high-rise living with nearby offices, schools and restaurants. Homes range from established towers to new launches nearby.',
    connectivity_content:
      'Powai connects by road to both the eastern and western suburbs, and the nearest suburban railway stations are on the Central line. Peak-hour traffic varies a lot, so we check your actual daily route during shortlisting.',
    lifestyle_content:
      'Powai offers schools, hospitals, malls, restaurants and lakeside walks within a short distance. Buyers usually compare the established planned areas with newer projects on the edges of Powai.',
    buyer_considerations:
      'Compare RERA carpet area and maintenance charges, which can be higher in amenity-rich complexes. For new projects, check the MahaRERA registration and possession date; for resale homes, check the Occupation Certificate and society dues.',
    verified_landmarks: [],
    faqs: [
      {
        question: 'What kind of homes are available in Powai?',
        answer:
          'Powai has high-rise apartments in established complexes and new-launch projects nearby, mostly 2 and 3 BHK, with some larger homes.',
      },
      {
        question: 'What should I check before buying in Powai?',
        answer:
          'Check RERA carpet area, monthly maintenance, the MahaRERA registration and possession date for new projects, and the Occupation Certificate and society dues for ready homes.',
      },
      {
        question: 'How do I book a site visit in Powai?',
        answer:
          'Send us your budget and configuration on WhatsApp or through the form. We will shortlist options and schedule visits, or a virtual presentation if you are overseas.',
      },
    ],
    related_locality_slugs: ['kanjurmarg', 'vikhroli', 'chembur', 'bhandup'],
    price_band_note: 'Verified current asking prices are shared per active listing or on enquiry.',
    seo_title: 'Properties in Powai | Lakeside Apartments & New Projects',
    seo_description:
      'Apartments and new-launch projects in Powai. Compare carpet area, maintenance and MahaRERA status, and book a site visit or virtual tour.',
    publication_status: 'published',
    display_order: 7,
  },
  {
    name: 'Chembur',
    slug: 'chembur',
    description:
      'A well-established eastern suburb with leafy residential lanes, good schools and steady redevelopment.',
    overview:
      'Chembur is one of the older, well-established suburbs in eastern Mumbai, with a mix of bungalow-era lanes, cooperative societies and newer towers. Redevelopment has brought many new projects to the area. It suits buyers who want an established neighbourhood with good access to the island city.',
    connectivity_content:
      'Chembur station is on the Harbour line, and the area has road access via the Eastern Express Highway and the Eastern Freeway. We check your actual daily route during shortlisting rather than quoting averages.',
    lifestyle_content:
      'Chembur has well-known schools, hospitals, markets and restaurants, and many residential lanes are tree-lined. Buyers usually look at parking, the condition of the approach road and the status of nearby redevelopment.',
    buyer_considerations:
      'Many projects in Chembur are redevelopments, so check the redevelopment agreement, the MahaRERA registration of the new building and the developer’s track record. For ready homes, check the Occupation Certificate, title papers and society dues.',
    verified_landmarks: [],
    faqs: [
      {
        question: 'What kind of homes are available in Chembur?',
        answer:
          'Chembur offers redevelopment and new projects alongside ready homes in established societies, mostly 1, 2 and 3 BHK.',
      },
      {
        question: 'What should I check before buying in Chembur?',
        answer:
          'For redevelopment projects, check the agreement, MahaRERA registration and possession date. For ready homes, check the Occupation Certificate, title papers, society dues and parking.',
      },
      {
        question: 'How do I book a site visit in Chembur?',
        answer:
          'Share your budget and configuration on WhatsApp or via the requirement form, and we will shortlist projects and arrange visits.',
      },
    ],
    related_locality_slugs: ['vikhroli', 'powai', 'kanjurmarg', 'mulund'],
    price_band_note: 'Verified current asking prices are shared per active listing or on enquiry.',
    seo_title: 'Properties in Chembur | New Projects & Redevelopment Homes',
    seo_description:
      'New-launch and redevelopment homes in Chembur. Compare carpet area and MahaRERA status, and book a site visit or virtual presentation.',
    publication_status: 'published',
    display_order: 8,
  },
];

export function getCoreLocalityBySlug(slug: string) {
  return CORE_LOCALITIES.find((loc) => loc.slug === slug) ?? null;
}

export const CORE_LOCALITY_SLUGS = CORE_LOCALITIES.map((loc) => loc.slug);

export interface LocalityHighlight {
  corridor: string;
  stock: string;
  diligenceFocus: string;
}

/**
 * Concise qualitative micro-market attributes derived from CORE_LOCALITIES copy.
 * Strictly avoids fabricated price-per-sqft averages or travel-time minutes.
 */
export const LOCALITY_HIGHLIGHTS: Record<string, LocalityHighlight> = {
  thane: {
    corridor: 'Central Railway & Eastern Express Highway',
    stock: 'Gated towers & established societies',
    diligenceFocus: 'MahaRERA status & daily commute route',
  },
  'new-thane': {
    corridor: 'Thane’s newer residential pockets',
    stock: 'Large gated projects & townships',
    diligenceFocus: 'Exact location & possession timeline',
  },
  mulund: {
    corridor: 'Central Railway, LBS Marg & Eastern Express Highway',
    stock: 'Redevelopment projects & settled societies',
    diligenceFocus: 'Redevelopment papers & MahaRERA',
  },
  bhandup: {
    corridor: 'Central Railway & LBS Marg',
    stock: 'New gated projects on redeveloped land',
    diligenceFocus: 'Land title & surrounding land use',
  },
  kanjurmarg: {
    corridor: 'Central Railway, close to Powai',
    stock: 'New projects & older buildings',
    diligenceFocus: 'Approach road & possession timeline',
  },
  vikhroli: {
    corridor: 'Central Railway & Eastern Express Highway',
    stock: 'Planned developments & business parks',
    diligenceFocus: 'East/West fit & developer record',
  },
  powai: {
    corridor: 'Road links to eastern & western suburbs',
    stock: 'High-rise complexes & new launches',
    diligenceFocus: 'Carpet area & maintenance costs',
  },
  chembur: {
    corridor: 'Harbour Line & Eastern Freeway',
    stock: 'Redevelopment projects & leafy societies',
    diligenceFocus: 'Redevelopment agreement & MahaRERA',
  },
};

export function getLocalityHighlight(slug: string): LocalityHighlight | null {
  return LOCALITY_HIGHLIGHTS[slug] ?? null;
}
