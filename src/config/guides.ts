import type { BlogPost } from '@/types/database';

/**
 * Curated, evergreen educational guides for Mumbai & Thane buyers and NRIs.
 * Zero invented market statistics, appreciation claims, or fake price trends.
 * Administrators can override or add articles via the Blog CMS in Supabase.
 */
export const STARTER_GUIDES: Omit<BlogPost, 'id' | 'author_id' | 'created_at' | 'updated_at'>[] = [
  {
    title: 'Carpet Area vs Built-up Area Explained for Mumbai Homebuyers',
    slug: 'carpet-area-vs-built-up-area',
    excerpt:
      'Learn how RERA carpet area differs from built-up and super built-up figures so you can compare Mumbai & Thane apartments accurately.',
    category: 'Home Buying Guides',
    tags: ['carpet area', 'RERA', 'buying guide', 'Mumbai & Thane'],
    author_name: 'Editorial Desk',
    featured_image: null,
    featured_image_alt: null,
    canonical_url: null,
    robots_index: true,
    publication_status: 'published',
    published_at: '2026-12-01T09:00:00Z',
    seo_title: 'Carpet Area vs Built-up Area Explained | Mumbai Buyer Guide',
    seo_description:
      'Understand RERA carpet area, built-up area, and super built-up area before comparing flat prices in Mumbai’s Central Suburbs & Thane.',
    faqs: [
      {
        question: 'Which area figure should I use when comparing two flats?',
        answer:
          'Compare the net usable RERA carpet area (and verify exclusive balcony/deck area separately), rather than relying on loading-adjusted super built-up numbers.',
      },
    ],
    content: `## Why Area Definitions Matter in Mumbai’s Central Suburbs & Thane

When comparing two apartments in Thane, Mulund, Powai, or Chembur, headline prices alone can mislead you. A flat quoting a lower per-square-foot rate on **super built-up area** can actually cost more per usable square foot than another quoted strictly on **RERA carpet area**.

## The Three Common Terms

### 1. RERA Carpet Area
Under the Real Estate (Regulation and Development) Act (RERA), **carpet area** is the net usable floor area of an apartment, excluding the area covered by external walls, service shafts, exclusive balcony/verandah areas, and open terrace areas, while including internal partition walls.

### 2. Built-up Area
Built-up area generally equals carpet area plus external wall thicknesses and exclusive balconies or dry decks (where applicable). Always ask for the breakup rather than assuming a fixed percentage.

### 3. Super Built-up Area (Legacy Term)
Used more often in older brochures and non-RERA resale conversations, super built-up area adds a proportionate share of common areas such as lobbies, staircases, lift shafts, and amenities.

## Practical Comparison Checklist
1. Ask for the sanctioned floor plan showing the **exact RERA carpet area** in square feet or square metres (1 sq m ≈ 10.764 sq ft).
2. Measure usable room dimensions during physical site visits — especially in ready resale apartments.
3. Calculate effective cost using total all-inclusive price divided by net usable carpet area.
4. Confirm parking type (covered, stilt, stack, or mechanized) separately.

*Note: Verify all official area figures in the registered Agreement for Sale and sanctioned municipal plans with a qualified lawyer before signing.*`,
  },
  {
    title: 'Things to Verify Before Buying a Resale Flat in Mumbai & Thane',
    slug: 'resale-flat-verification-checklist',
    excerpt:
      'A practical due-diligence checklist covering Occupation Certificate, chain of title, society dues, structural audits, and parking letters.',
    category: 'Resale Property Guides',
    tags: ['resale', 'checklist', 'documentation', 'Mumbai'],
    author_name: 'Editorial Desk',
    featured_image: null,
    featured_image_alt: null,
    canonical_url: null,
    robots_index: true,
    publication_status: 'published',
    published_at: '2026-12-05T09:00:00Z',
    seo_title: 'Resale Flat Verification Checklist in Mumbai’s Central Suburbs & Thane',
    seo_description:
      'Check Occupation Certificate, title chain, society NOC, repair notices, and parking allotments before buying a resale apartment in Mumbai.',
    faqs: [
      {
        question: 'Does a real estate agent replace a property lawyer for title verification?',
        answer:
          'No. Always engage an independent qualified property lawyer to examine the chain of title, encumbrances, and society records before paying significant earnest money.',
      },
    ],
    content: `## Why Resale Verification Deserves Extra Care

Resale apartments across Thane, Mulund, Chembur and Powai let you inspect the exact finished space, natural light, and society community before buying. However, older buildings carry documentation histories that deserve systematic verification.

## Core Document Checklist
- **Chain of Title:** Review all previous registered sale agreements linking the original allotment to the current seller.
- **Occupation Certificate (OC):** Confirm whether the building holds a full OC or only a part OC, and verify how this affects financing and municipal charges.
- **Original Share Certificate:** Confirm the seller's name matches the cooperative housing society's share certificate (back and front endorsements).
- **Society No-Objection & Dues:** Request confirmation of zero pending maintenance, sinking fund, or major-repair arrears.
- **Parking Allotment Letter:** Clarify whether parking is genuinely allotted by the society and whether it transfers on resale.
- **Redevelopment / Structural Audit Notices:** Ask the society committee about any pending structural audits, BMC notices, or redevelopment resolutions.

## During Your Physical Visit
Visit once during a weekday morning or evening rush and check water pressure, lift upkeep, lobby ventilation, street noise, and surrounding plot development plans.

*Disclaimer: This checklist is educational only and does not constitute legal advice. Always engage a qualified advocate for formal due diligence.*`,
  },
  {
    title: 'How NRIs Can Approach Property Buying in Mumbai',
    slug: 'nri-property-buying-guide-mumbai',
    excerpt:
      'An overview of shortlisting, remote inspections, coordination timelines, and when to engage qualified FEMA, tax, and legal professionals.',
    category: 'NRI Property Guides',
    tags: ['NRI', 'Mumbai', 'remote buying', 'documentation'],
    author_name: 'Editorial Desk',
    featured_image: null,
    featured_image_alt: null,
    canonical_url: null,
    robots_index: true,
    publication_status: 'published',
    published_at: '2026-12-08T09:00:00Z',
    seo_title: 'NRI Property Buying Guide for Mumbai’s Central Suburbs & Thane',
    seo_description:
      'Practical steps for Non-Resident Indians evaluating Mumbai & Thane property remotely, including legal, tax, and FEMA advisory boundaries.',
    faqs: [
      {
        question: 'Can NRIs authorize a family member to attend site visits?',
        answer:
          'Yes. Most NRI buyers coordinate initial shortlists remotely and have a trusted family representative inspect the shortlisted units physically before making final decisions.',
      },
    ],
    content: `## Planning a Mumbai or Thane Purchase from Abroad

Buying property remotely requires disciplined coordination rather than rushed trips. Defining your locality shortlist, carpet-area requirement, and total budget before booking flights saves significant time.

## Recommended Step-by-Step Approach
1. **Clarify Purpose & Budget:** Decide whether the unit is for family self-use, future relocation, or long-term ownership, and factor in stamp duty, registration, and maintenance reserves.
2. **Focus on 2–3 Micro-Markets:** Shortlist specific Mumbai & Thane pockets (for example, Thane, Mulund, Powai, or Chembur) instead of evaluating all of Mumbai at once.
3. **Verify Primary vs Resale Readiness:** Ready units allow physical verification of finished conditions; under-construction units require careful checks of MahaRERA filings and construction progress.
4. **Coordinate Inspections:** Combine live video walkthrough briefings with physical visits by trusted family members or representatives.
5. **Engage Regulated Professionals Early:** Consult a qualified Indian Chartered Accountant and property lawyer regarding NRE/NRO banking rules, FEMA compliance, TDS obligations, Power of Attorney formatting, and future repatriation norms.

*Important: Real estate consultants do not provide regulated tax, FEMA, or legal opinions. Confirm all regulatory requirements with qualified professionals prior to transferring funds.*`,
  },
  {
    title: 'Resale Flat vs New Builder Project in Mumbai & Thane',
    slug: 'resale-vs-new-builder-project-mumbai-thane',
    excerpt:
      'Compare timeline certainty, landed cost components, carpet-area transparency, and amenity tradeoffs between resale and primary launches.',
    category: 'Mumbai & Thane Property Guides',
    tags: ['resale', 'new launch', 'comparison', 'Mumbai & Thane'],
    author_name: 'Editorial Desk',
    featured_image: null,
    featured_image_alt: null,
    canonical_url: null,
    robots_index: true,
    publication_status: 'published',
    published_at: '2026-12-10T09:00:00Z',
    seo_title: 'Resale Flat vs New Builder Project in Mumbai’s Central Suburbs & Thane',
    seo_description:
      'An objective comparison of ready resale apartments and new builder projects across Mumbai & Thane micro-markets.',
    faqs: [],
    content: `## Comparing Both Paths Objectively

Neither resale nor new builder projects are universally superior. The right option depends on your possession urgency, risk tolerance, financing structure, and total all-in cost.

## Where Ready Resale Homes Often Suit Buyers
- You can physically inspect sunlight, views, noise, water supply, and society maintenance before committing.
- Immediate possession removes ongoing rent-plus-EMI overlap.
- Applicable GST rules differ from under-construction primary sales (verify current tax applicability with a CA).

## Where New Builder Projects Often Suit Buyers
- Milestone-linked payment schedules spread cash outflows across the construction timeline.
- Newer towers generally incorporate updated fire-safety, podium, and amenity layouts.
- Primary bookings in eligible projects are governed by MahaRERA disclosure rules and registered agreements.

## Key Reminder
Always compare **total landed cost** (base value + stamp duty + registration + applicable GST + parking + floor-rise + society deposits) across both options, and verify every promise in writing rather than relying on verbal assurances.`,
  },
];

export function getStarterGuideBySlug(slug: string) {
  return STARTER_GUIDES.find((g) => g.slug === slug) ?? null;
}
