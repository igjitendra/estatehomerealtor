import type { Locality } from '@/types/database';

/**
 * Baseline editorial content for the 8 core Central Mumbai localities.
 * Used as fallback when Supabase is not yet connected OR merged with DB edits.
 * Facts requiring field verification (exact distances, price trends, landmarks)
 * are intentionally NOT invented.
 */
export const CORE_LOCALITIES: Omit<Locality, 'id' | 'created_at' | 'updated_at'>[] = [
  {
    name: 'Parel',
    slug: 'parel',
    description:
      'A central residential and healthcare hub blending redeveloped towers with established housing societies.',
    overview:
      'Parel sits at the geographic heart of Central Mumbai and has evolved from a historic textile-mill belt into a prominent residential and institutional neighbourhood. Homebuyers exploring Parel typically weigh high-rise gated complexes with amenities against established cooperative housing societies with larger legacy floor plates.',
    connectivity_content:
      'Parel lies along the Central Railway spine with access to both eastern and western arterial corridors. Because actual door-to-door travel times vary sharply by lane and peak hour, our advisors share verified station, Eastern Express Highway, and workplace commute checks during property shortlisting rather than quoting generic averages.',
    lifestyle_content:
      'The neighbourhood is anchored by major hospitals, established schools, everyday grocery markets, and proximity to Lower Parel offices. Families generally inspect immediate approach roads, podium noise levels, parking ratios, and society rules before finalizing a shortlist.',
    buyer_considerations:
      'Focus on RERA carpet area efficiency (not super built-up claims), society maintenance schedules, redevelopment status, parking allocation (covered vs stack), and water-supply reliability. For under-construction towers, confirm the verified MahaRERA registration number and quarterly filing history.',
    verified_landmarks: [],
    faqs: [
      {
        question: 'What property types are commonly available in Parel?',
        answer:
          'Parel offers a mix of ready-to-move resale apartments in cooperative societies, under-construction residential towers, and selective commercial units along main corridors.',
      },
      {
        question: 'Does Parel fit the ₹1 Cr to ₹3 Cr buyer budget?',
        answer:
          'Availability within ₹1 Cr to ₹3 Cr depends on building age, carpet area, floor level, and configuration. Request current verified listings to see what matches your exact requirement.',
      },
      {
        question: 'What should I verify before buying a resale flat in Parel?',
        answer:
          'Verify the Occupation Certificate (OC), chain of title agreements, society share certificate, pending maintenance dues, parking allotment letter, and any ongoing structural repair or redevelopment notices with a qualified property lawyer.',
      },
    ],
    related_locality_slugs: ['lower-parel', 'wadala', 'sewri', 'byculla'],
    price_band_note: 'Verified current asking prices are shared per active listing or on enquiry.',
    seo_title: 'Properties in Parel, Central Mumbai | Flats, Resale & New Projects',
    seo_description:
      'Explore verified residential apartments, resale flats, and builder projects in Parel, Central Mumbai. Compare buyer considerations and request site visits.',
    publication_status: 'published',
    display_order: 1,
  },
  {
    name: 'Lower Parel',
    slug: 'lower-parel',
    description:
      'Prime business and residential district bridging Central Mumbai with South Mumbai.',
    overview:
      'Lower Parel is one of Central Mumbai’s most active commercial-residential corridors, combining corporate office parks with high-rise residential towers and selective resale homes. Buyers often shortlist Lower Parel to minimize daily commutes to central business districts while remaining well connected to South Mumbai.',
    connectivity_content:
      'Positioned between Western and Central suburban corridors and traversed by Senapati Bapat Marg, Lower Parel offers strong regional access. Travel times fluctuate significantly during weekday office peaks, so inspect exit routes and nearby junction congestion during your visit.',
    lifestyle_content:
      'Lower Parel features office campuses, retail malls, dining spaces, and fitness infrastructure. Residential buyers should distinguish between busy commercial-adjacent towers and quieter internal residential pockets.',
    buyer_considerations:
      'Total acquisition cost matters carefully in Lower Parel: factor in stamp duty, registration, floor-rise charges, GST (on applicable under-construction units), parking fees, and long-term society maintenance. Higher-budget properties above ₹3 Cr are also common for larger 2 BHK and 3 BHK layouts.',
    verified_landmarks: [],
    faqs: [
      {
        question: 'Is Lower Parel suitable for both residential and commercial buyers?',
        answer:
          'Yes. Lower Parel has established commercial office inventory alongside residential towers and resale apartments catering to end-users and long-term buyers.',
      },
      {
        question: 'How do I check if a project in Lower Parel is MahaRERA registered?',
        answer:
          'Eligible new and under-construction projects must display a MahaRERA registration number. Always cross-verify project filings, completion dates, and approved plans directly on the official MahaRERA portal.',
      },
      {
        question: 'Are visitor parking and peak-hour egress important here?',
        answer:
          'Yes. Because Lower Parel hosts dense office developments, visit your shortlisted lane between 6 pm and 8 pm on a weekday to evaluate real-world traffic and parking logistics.',
      },
    ],
    related_locality_slugs: ['parel', 'byculla', 'dadar', 'sewri'],
    price_band_note: 'Pricing varies widely by tower grade, carpet area, and view; verify per listing.',
    seo_title: 'Properties in Lower Parel, Central Mumbai | Flats & Commercial Spaces',
    seo_description:
      'Discover verified residential flats, resale options, and commercial spaces in Lower Parel, Central Mumbai. Request pricing details and schedule a site visit.',
    publication_status: 'published',
    display_order: 2,
  },
  {
    name: 'Wadala',
    slug: 'wadala',
    description:
      'Modern township-style residential pocket with eastern corridor connectivity.',
    overview:
      'Wadala attracts Central Mumbai buyers who value newer gated communities, podium amenities, and relatively planned internal layouts compared to older high-density pockets. It comprises distinct micro-markets across Wadala East and Wadala West, each with different housing stock and price profiles.',
    connectivity_content:
      'Wadala connects to the Harbour Line suburban network, the Monorail corridor, and major eastern road links. Exact commute durations to South Mumbai, Lower Parel, or BKC should be verified from the specific project gate you are evaluating.',
    lifestyle_content:
      'Larger residential campuses often provide landscaped zones, children’s play areas, and internal security, while nearby Matunga and Sion broaden access to schools, colleges, and everyday shopping.',
    buyer_considerations:
      'Compare Wadala East vs Wadala West carefully, verify exact carpet area and usable balcony space, check whether podium amenities are already operational, and confirm full Occupation Certificate status before paying final consideration for ready-to-move units.',
    verified_landmarks: [],
    faqs: [
      {
        question: 'What is the difference between Wadala East and Wadala West for buyers?',
        answer:
          'Wadala East tends to feature larger modern gated developments and township phases, while Wadala West includes more established cooperative societies and compact residential streets. Inspect both before deciding.',
      },
      {
        question: 'Can NRIs buy residential property in Wadala?',
        answer:
          'Non-Resident Indians generally evaluate residential properties in Wadala with remote consultation and site visit coordination. Legal, tax, FEMA, and repatriation compliance should always be confirmed with a qualified CA and legal advisor.',
      },
      {
        question: 'Should I choose a resale flat or a new builder project in Wadala?',
        answer:
          'Ready resale flats let you inspect the exact unit, natural light, and society functioning immediately, whereas new launches may offer phased payment structures with construction-timeline risk. Compare total landed cost side by side.',
      },
    ],
    related_locality_slugs: ['sion', 'matunga', 'sewri', 'parel'],
    price_band_note: 'Verify current asking rates and floor-rise schedules on active listings.',
    seo_title: 'Properties in Wadala, Central Mumbai | Flats & Builder Projects',
    seo_description:
      'Browse verified apartments, resale homes, and new launch projects in Wadala, Central Mumbai. Compare Wadala East and West buyer considerations.',
    publication_status: 'published',
    display_order: 3,
  },
  {
    name: 'Sewri',
    slug: 'sewri',
    description:
      'Eastern waterfront neighbourhood evolving through residential redevelopment and corridor links.',
    overview:
      'Sewri occupies a strategic stretch along Mumbai’s eastern harbour front between Parel and Wadala. Historically shaped by port and industrial land uses, select pockets now attract residential buyers monitoring eastern infrastructure and redevelopment supply.',
    connectivity_content:
      'Sewri is served by the Harbour Line and offers road links toward the eastern corridor and major harbour crossings. Always confirm exact gate-to-road access and surrounding heavy-vehicle movement at different hours of the day.',
    lifestyle_content:
      'Because the neighbourhood is transitioning unevenly pocket by pocket, buyers should inspect nearby grocery retail, schools, medical facilities, and evening street lighting directly around the building.',
    buyer_considerations:
      'Perform extra diligence on surrounding land-use zoning, future development plans on adjoining plots, coastal/environmental clearances where applicable, MahaRERA filings, and realistic completion schedules. Do not rely on unverified appreciation projections.',
    verified_landmarks: [],
    faqs: [
      {
        question: 'Is Sewri right for end-user families or long-term buyers?',
        answer:
          'Suitability depends heavily on the exact micro-pocket. Established residential lanes offer quieter living today, while transitioning zones require careful inspection of surrounding infrastructure and amenities.',
      },
      {
        question: 'Are appreciation or rental yield returns guaranteed in Sewri?',
        answer:
          'No. Real estate appreciation and rental yields depend on market cycles, supply, interest rates, and local infrastructure delivery. Evaluate every property on current utility and verified fundamentals.',
      },
      {
        question: 'What documents should I review before booking an under-construction unit in Sewri?',
        answer:
          'Review the MahaRERA registration certificate, sanctioned layout plans, Commencement Certificate (CC) status, draft Agreement for Sale, and payment schedule tied to construction milestones.',
      },
    ],
    related_locality_slugs: ['parel', 'wadala', 'byculla', 'matunga'],
    price_band_note: 'Exact project quotes are shared upon verification with the seller or developer.',
    seo_title: 'Properties in Sewri, Central Mumbai | Residential & Resale Guide',
    seo_description:
      'Explore residential property options and buyer checklists for Sewri, Central Mumbai. Request verified project details and arrange a guided site visit.',
    publication_status: 'published',
    display_order: 4,
  },
  {
    name: 'Byculla',
    slug: 'byculla',
    description:
      'Heritage Central Mumbai precinct uniting established neighbourhoods with new high-rise towers.',
    overview:
      'Byculla forms a historic bridge between South Mumbai and Central Mumbai. Its housing market mixes long-established residential enclaves with newer gated high-rise developments, appealing to families who want central positioning and strong cultural roots.',
    connectivity_content:
      'Byculla sits on the Central Railway line with direct north-south road links toward Fort, Parel, and Dadar. Check micro-location access carefully, as certain internal lanes experience higher congestion during market hours.',
    lifestyle_content:
      'Buyers appreciate Byculla’s heritage landmarks, traditional markets, long-standing schools, and proximity to South Mumbai civic institutions. Inspect sunlight, cross-ventilation, and open views on lower vs upper floors.',
    buyer_considerations:
      'For older buildings, confirm structural stability audits, lift upgrades, society corpus fund health, and clear chain of title. For newer towers, verify MahaRERA status, handover timelines, and approved parking ratios.',
    verified_landmarks: [],
    faqs: [
      {
        question: 'Does Byculla offer both heritage resale flats and new high-rises?',
        answer:
          'Yes. Buyers can compare older spacious resale apartments against newer amenitized high-rises, depending on budget, preferred layout, and possession timeline.',
      },
      {
        question: 'What extra checks apply to older resale buildings in Byculla?',
        answer:
          'Ask your lawyer and structural engineer to check the building’s age, Occupation Certificate, society repair history, sinking fund balance, and any pending municipal or redevelopment notices.',
      },
      {
        question: 'Can sellers list their Byculla property through your agency?',
        answer:
          'Yes. Owners can submit property details confidentially via our Sell Property form. Private contact numbers are never published publicly.',
      },
    ],
    related_locality_slugs: ['parel', 'lower-parel', 'sewri', 'dadar'],
    price_band_note: 'Verify current pricing for specific buildings and floor configurations.',
    seo_title: 'Properties in Byculla, Central Mumbai | Flats & Resale Homes',
    seo_description:
      'Find verified flats, resale apartments, and new developments in Byculla, Central Mumbai. Review buyer considerations and enquire for private viewings.',
    publication_status: 'published',
    display_order: 5,
  },
  {
    name: 'Matunga',
    slug: 'matunga',
    description:
      'Tree-lined educational and family neighbourhood with enduring end-user demand.',
    overview:
      'Matunga is widely regarded as one of Central Mumbai’s most cohesive residential neighbourhoods, spanning Matunga East and Matunga West. It is particularly favored by families who value established educational institutions, walkable civic life, and boutique redevelopment buildings.',
    connectivity_content:
      'Matunga provides direct connectivity across Central and Western suburban rail options as well as arterial road corridors. Confirm exact walking routes to your preferred station and school/office stops during a visit.',
    lifestyle_content:
      'Known for calm residential lanes, parks, temples, colleges, and heritage eateries. Supply tends to be tighter than large township belts, with many options coming from cooperative society redevelopments.',
    buyer_considerations:
      'Compare usable carpet area vs older society floor plans, inspect car parking mechanisms (many compact plots use automated/puzzle parking), and confirm redevelopment handover documents and OC status before committing.',
    verified_landmarks: [],
    faqs: [
      {
        question: 'Why do families frequently prioritize Matunga?',
        answer:
          'Families often look at Matunga for its established educational institutions, neighbourhood walkability, parks, and long-term residential community character.',
      },
      {
        question: 'Is inventory mostly resale or new redevelopment in Matunga?',
        answer:
          'Both exist, though large greenfield townships are rare. Much of the newer supply originates from single-plot or society redevelopment buildings.',
      },
      {
        question: 'What parking details should I verify in Matunga redevelopment towers?',
        answer:
          'Confirm whether parking is conventional covered, stilt, stack, or mechanized tower parking, and verify the exact car dimensions permitted in your allotment letter.',
      },
    ],
    related_locality_slugs: ['dadar', 'sion', 'wadala', 'parel'],
    price_band_note: 'Micro-pocket premiums vary sharply; confirm exact asking price per listing.',
    seo_title: 'Properties in Matunga, Central Mumbai | Family Flats & Resale',
    seo_description:
      'Explore residential apartments and redevelopment flats in Matunga East & West, Central Mumbai. Request verified details and guided visits.',
    publication_status: 'published',
    display_order: 6,
  },
  {
    name: 'Dadar',
    slug: 'dadar',
    description:
      'Central Mumbai’s historic transit and cultural junction for homes and commercial spaces.',
    overview:
      'Dadar sits at the crossroads of Central and South Mumbai, anchored by major suburban rail connectivity, bustling retail streets, and deeply rooted residential neighbourhoods. Demand spans family residences, compact resale flats, and commercial premises.',
    connectivity_content:
      'With major rail interchange access across Central and Western lines plus arterial north-south road corridors, Dadar offers some of the broadest public transit reach in Mumbai. Expect lively pedestrian and market traffic near station approaches.',
    lifestyle_content:
      'High street walkability, iconic markets, cultural venues, schools, and dining give Dadar strong daily convenience. Buyers seeking quieter interiors typically prioritize higher floors or internal residential lanes.',
    buyer_considerations:
      'Assess street noise and acoustic glazing, building maintenance history for older societies, redevelopment eligibility, and verified commercial zoning when evaluating office or retail premises.',
    verified_landmarks: [],
    faqs: [
      {
        question: 'Are commercial properties also available in Dadar?',
        answer:
          'Yes, selective retail and office spaces become available in Dadar. Always verify permissible commercial use, society NOCs, and fire-safety compliance before purchase.',
      },
      {
        question: 'How does Dadar East compare to Dadar West?',
        answer:
          'Both sides offer established residential and retail corridors with distinct street layouts, heritage character, and inventory profiles. Shortlist specific lanes based on commute and noise preference.',
      },
      {
        question: 'Can I request a tailored property search in Dadar?',
        answer:
          'Yes. Share your budget, configuration, and timeline through our Property Requirement form so our team can contact you with matching verified options.',
      },
    ],
    related_locality_slugs: ['matunga', 'parel', 'lower-parel', 'sion'],
    price_band_note: 'Dadar pricing depends on East/West lane, floor height, view, and building age.',
    seo_title: 'Properties in Dadar, Central Mumbai | Residential & Commercial',
    seo_description:
      'Browse verified flats, resale apartments, and commercial property options in Dadar, Central Mumbai. Connect with our local consultancy team.',
    publication_status: 'published',
    display_order: 7,
  },
  {
    name: 'Sion',
    slug: 'sion',
    description:
      'Accessible northern gateway to Central Mumbai linking Eastern corridors and BKC approaches.',
    overview:
      'Sion anchors the northern edge of Central Mumbai, offering practical access toward the eastern suburbs, Dadar, Matunga, and BKC-bound road corridors. It appeals strongly to buyers looking in the ₹1 Cr–₹3 Cr range across established societies and redevelopment buildings.',
    connectivity_content:
      'Positioned along the Central Railway corridor and major north-south highway arteries, Sion is frequently evaluated by commuters splitting travel between South Mumbai, Lower Parel, and business districts to the north-east.',
    lifestyle_content:
      'Sion combines longstanding hospitals, colleges, parks, and neighbourhood retail. During property visits, buyers often check street elevation, seasonal drainage history, and immediate building approach width.',
    buyer_considerations:
      'Evaluate redevelopment stage, OC/CC certificates, exact RERA carpet area, natural ventilation, and future construction activity on neighbouring plots. Always complete independent legal due diligence before signing.',
    verified_landmarks: [],
    faqs: [
      {
        question: 'Is Sion a good option for buyers targeting ₹1 Cr to ₹3 Cr?',
        answer:
          'Sion frequently features resale and redevelopment inventory aligned with the ₹1 Cr–₹3 Cr range, depending on configuration, building age, and carpet area.',
      },
      {
        question: 'What should buyers check during monsoon or field visits in Sion?',
        answer:
          'Inspect building compound elevation, basement/stilt drainage provisions, approach road history, and lift/power-backup maintenance records directly with society residents.',
      },
      {
        question: 'Do you assist with site visits for out-of-town or NRI buyers in Sion?',
        answer:
          'Yes. We coordinate scheduled property viewings and remote status updates for out-of-city and NRI buyers, subject to seller/developer access permissions.',
      },
    ],
    related_locality_slugs: ['wadala', 'matunga', 'dadar', 'parel'],
    price_band_note: 'Confirm live asking prices and negotiation scope directly with our team.',
    seo_title: 'Properties in Sion, Central Mumbai | Flats, Resale & New Projects',
    seo_description:
      'Discover residential flats, resale apartments, and redevelopment projects in Sion, Central Mumbai. Request verified listings and site visits.',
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
  parel: {
    corridor: 'Central Railway spine & arterial avenues',
    stock: 'Redeveloped high-rise towers & cooperative societies',
    diligenceFocus: 'RERA carpet efficiency & parking allotment',
  },
  'lower-parel': {
    corridor: 'Senapati Bapat Marg business-residential belt',
    stock: 'Corporate-adjacent towers, resale flats & offices',
    diligenceFocus: 'All-in acquisition cost & weekday egress',
  },
  wadala: {
    corridor: 'Harbour Line, Monorail & eastern corridor links',
    stock: 'Gated township campuses & Wadala East/West homes',
    diligenceFocus: 'Full Occupation Certificate & East/West pocket fit',
  },
  sewri: {
    corridor: 'Eastern Harbour front & coastal corridor access',
    stock: 'Transitioning redevelopment towers & older pockets',
    diligenceFocus: 'Surrounding zoning & MahaRERA milestone progress',
  },
  byculla: {
    corridor: 'Central Line linking South & Central Mumbai',
    stock: 'Heritage residential enclaves & newer high-rises',
    diligenceFocus: 'Structural stability audits & society corpus health',
  },
  matunga: {
    corridor: 'Matunga East & West rail and education enclave',
    stock: 'Walkable co-op societies & boutique redevelopments',
    diligenceFocus: 'Mechanized/covered parking fit & OC handover',
  },
  dadar: {
    corridor: 'Central–Western rail junction & commercial core',
    stock: 'Legacy family apartments, compact flats & retail',
    diligenceFocus: 'Street noise profile, repairs & commercial NOCs',
  },
  sion: {
    corridor: 'Northern Central Line & BKC highway approaches',
    stock: 'Established housing societies & redevelopment units',
    diligenceFocus: 'Compound elevation, drainage & carpet-area checks',
  },
};

export function getLocalityHighlight(slug: string): LocalityHighlight | null {
  return LOCALITY_HIGHLIGHTS[slug] ?? null;
}
