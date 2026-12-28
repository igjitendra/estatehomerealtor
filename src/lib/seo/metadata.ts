import { CORE_LOCALITIES } from '@/config/localities';
import { CONFIRMED_MAHARERA_AGENT_NAME, getPhoneNumbers, OWNER_PORTRAIT_URL, type BusinessConfig } from '@/config/site';
import { GOOGLE_BUSINESS_PROFILE_URL } from '@/config/testimonials';
import type { BlogPost, FaqItem, Property } from '@/types/database';

export interface SeoMetaInput {
  title: string;
  description: string;
  canonicalPath?: string;
  canonicalUrl?: string | null;
  robotsIndex?: boolean;
  robotsFollow?: boolean;
  ogType?: 'website' | 'article';
  ogImage?: string | null;
  publishedTime?: string | null;
  modifiedTime?: string | null;
}

export function buildCanonicalUrl(siteUrl: string, pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const normalizedBase = siteUrl.replace(/\/+$/, '');
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${normalizedBase}${normalizedPath}`;
}

export function buildRobotsContent(index = true, follow = true): string {
  return `${index ? 'index' : 'noindex'}, ${follow ? 'follow' : 'nofollow'}`;
}

export function buildOrganizationJsonLd(config: BusinessConfig): Record<string, unknown> | null {
  // Never emit fabricated Organization / RealEstateAgent credentials
  if (!config.hasConfiguredName) return null;

  const hasAddress = Boolean(config.officeAddress);
  const node: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name: config.siteName,
    url: config.siteUrl,
    description:
      'Real estate advisory and channel partner for buying homes in Mumbai’s Central Suburbs & Thane.',
    image: buildCanonicalUrl(config.siteUrl, '/images/hero-central-mumbai.webp'),
    logo: buildCanonicalUrl(config.siteUrl, '/images/logo-ehr.png'),
    ...(GOOGLE_BUSINESS_PROFILE_URL ? { sameAs: [GOOGLE_BUSINESS_PROFILE_URL] } : {}),
    areaServed: [
      { '@type': 'City', name: 'Mumbai' },
      { '@type': 'City', name: 'Thane' },
      ...CORE_LOCALITIES.map((loc) => ({
        '@type': 'Place',
        name:
          loc.slug === 'thane' || loc.slug === 'new-thane'
            ? `${loc.name}, Maharashtra`
            : `${loc.name}, Mumbai`,
        url: buildCanonicalUrl(config.siteUrl, `/properties-in-${loc.slug}/`),
      })),
    ],
    knowsAbout: [
      'Resale flats',
      'New builder projects',
      'Ready-to-move apartments',
      'Commercial property',
      'NRI property services',
      'MahaRERA due diligence',
    ],
  };

  if (config.ownerName) {
    node.founder = {
      '@type': 'Person',
      name: config.ownerName,
      ...(OWNER_PORTRAIT_URL ? { image: buildCanonicalUrl(config.siteUrl, OWNER_PORTRAIT_URL) } : {}),
      // The MahaRERA registration belongs to the individual agent, not the agency.
      ...(config.mahareraAgentId
        ? {
            identifier: {
              '@type': 'PropertyValue',
              name: `MahaRERA Agent Registration (${CONFIRMED_MAHARERA_AGENT_NAME})`,
              value: config.mahareraAgentId,
            },
          }
        : {}),
    };
  }
  const openingHours = toSchemaOpeningHours(config.businessHours);
  if (openingHours) node.openingHours = openingHours;
  const phones = getPhoneNumbers(config);
  if (phones.length === 1) {
    node.contactPoint = {
      '@type': 'ContactPoint',
      telephone: phones[0],
      contactType: 'sales',
      areaServed: 'IN',
    };
    node.telephone = phones[0];
  } else if (phones.length > 1) {
    node.contactPoint = phones.map((telephone) => ({
      '@type': 'ContactPoint',
      telephone,
      contactType: 'sales',
      areaServed: 'IN',
    }));
    node.telephone = phones;
  }
  if (config.email) node.email = config.email;
  if (hasAddress) {
    node.address = {
      '@type': 'PostalAddress',
      streetAddress: config.officeAddress,
      addressLocality: config.officeCity,
      addressRegion: config.officeState,
      ...(config.officePincode ? { postalCode: config.officePincode } : {}),
      addressCountry: 'IN',
    };
  }
  return node;
}

export function buildWebSiteJsonLd(config: BusinessConfig): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: config.siteName,
    url: config.siteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${config.siteUrl}/buy/?locality={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildBreadcrumbJsonLd(
  siteUrl: string,
  items: Array<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: buildCanonicalUrl(siteUrl, item.path),
    })),
  };
}

export function buildFaqJsonLd(faqs: FaqItem[]): Record<string, unknown> | null {
  const valid = faqs.filter((f) => f.question.trim() && f.answer.trim());
  if (valid.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: valid.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer,
      },
    })),
  };
}

export function buildArticleJsonLd(
  config: BusinessConfig,
  post: BlogPost,
): Record<string, unknown> {
  const url = buildCanonicalUrl(config.siteUrl, `/blog/${post.slug}/`);
  const node: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.seo_description ?? post.excerpt,
    mainEntityOfPage: url,
    url,
    datePublished: post.published_at ?? post.created_at,
    dateModified: post.updated_at,
  };
  if (post.author_name) {
    node.author = {
      '@type': 'Person',
      name: post.author_name,
    };
  } else if (config.hasConfiguredName) {
    node.author = {
      '@type': 'Organization',
      name: config.siteName,
    };
  }
  if (config.hasConfiguredName) {
    node.publisher = {
      '@type': 'Organization',
      name: config.siteName,
      url: config.siteUrl,
      logo: {
        '@type': 'ImageObject',
        url: buildCanonicalUrl(config.siteUrl, '/images/logo-ehr.png'),
      },
    };
  }
  if (post.featured_image) {
    node.image = buildCanonicalUrl(config.siteUrl, post.featured_image);
  }
  return node;
}

export function buildPropertyListingJsonLd(
  config: BusinessConfig,
  property: Property,
): Record<string, unknown> | null {
  // Never emit demo/draft or fabricated pricing data in structured data
  if (property.is_demo || property.publication_status !== 'published') return null;

  const url = buildCanonicalUrl(config.siteUrl, `/property/${property.slug}/`);
  const node: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: property.title,
    description: property.seo_description ?? property.description.slice(0, 200),
    url,
    datePosted: property.published_at ?? property.created_at,
  };

  if (property.price_visibility !== 'contact_for_price' && property.price) {
    node.offers = {
      '@type': 'Offer',
      price: property.price,
      priceCurrency: 'INR',
      availability:
        property.availability_status === 'available'
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      url,
    };
  }

  return node;
}

/**
 * Safe JSON-LD serialization preventing `</script>` breakout.
 */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/**
 * ItemList for a listing/search results page so search engines understand the collection.
 * Only public, published listings are passed in by callers.
 */
export function buildItemListJsonLd(
  siteUrl: string,
  name: string,
  items: Array<Pick<Property, 'slug' | 'title'>>,
): Record<string, unknown> | null {
  if (items.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: buildCanonicalUrl(siteUrl, `/property/${item.slug}/`),
      name: item.title,
    })),
  };
}

const DAY_CODES: Record<string, string> = {
  mon: 'Mo', monday: 'Mo', tue: 'Tu', tues: 'Tu', tuesday: 'Tu', wed: 'We', wednesday: 'We',
  thu: 'Th', thur: 'Th', thurs: 'Th', thursday: 'Th', fri: 'Fr', friday: 'Fr',
  sat: 'Sa', saturday: 'Sa', sun: 'Su', sunday: 'Su',
};

function to24h(hour: number, minute: number, meridiem?: string): string | null {
  let h = hour;
  const m = meridiem?.toLowerCase();
  if (m === 'pm' && h < 12) h += 12;
  if (m === 'am' && h === 12) h = 0;
  if (h > 23 || minute > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/**
 * Convert admin text such as "9 AM – 5 PM, Mon–Sun" or "Mon-Sat 10:00-19:00" into the
 * schema.org form "Mo-Su 09:00-17:00". Returns null when the text cannot be parsed safely.
 */
export function toSchemaOpeningHours(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const text = raw.trim();
  if (/^(Mo|Tu|We|Th|Fr|Sa|Su)(-(Mo|Tu|We|Th|Fr|Sa|Su))? \d{2}:\d{2}-\d{2}:\d{2}$/.test(text)) return text;

  const time = text.match(
    /(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\s*(?:-|–|—|to)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/i,
  );
  if (!time) return null;
  const endMer = time[6];
  const startMer = time[3] ?? (endMer && Number(time[1]) <= Number(time[4]) ? endMer : undefined);
  const open = to24h(Number(time[1]), Number(time[2] ?? 0), startMer);
  const close = to24h(Number(time[4]), Number(time[5] ?? 0), endMer);
  if (!open || !close) return null;

  const days = text
    .replace(time[0], ' ')
    .match(/\b(mon(?:day)?|tues?(?:day)?|wed(?:nesday)?|thu(?:rs?)?(?:day)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b/gi);
  let dayPart = 'Mo-Su';
  if (days && days.length >= 2) {
    const first = DAY_CODES[days[0]!.toLowerCase()];
    const last = DAY_CODES[days[days.length - 1]!.toLowerCase()];
    if (!first || !last) return null;
    dayPart = first === last ? first : `${first}-${last}`;
  } else if (days && days.length === 1) {
    const only = DAY_CODES[days[0]!.toLowerCase()];
    if (!only) return null;
    dayPart = only;
  } else if (!/daily|all days|every day|7 days/i.test(text)) {
    return null;
  }
  return `${dayPart} ${open}-${close}`;
}
