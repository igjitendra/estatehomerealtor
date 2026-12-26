import { CORE_LOCALITIES } from '@/config/localities';
import { OWNER_PORTRAIT_URL, type BusinessConfig } from '@/config/site';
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
      'Real estate advisory for buying, selling and renting residential and commercial property in Central Mumbai.',
    image: buildCanonicalUrl(config.siteUrl, '/images/hero-central-mumbai.webp'),
    logo: buildCanonicalUrl(config.siteUrl, '/images/logo-ehr.png'),
    areaServed: [
      { '@type': 'City', name: 'Mumbai' },
      ...CORE_LOCALITIES.map((loc) => ({
        '@type': 'Place',
        name: `${loc.name}, Mumbai`,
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
    };
  }
  if (config.businessHours) node.openingHours = config.businessHours;
  if (config.phone) {
    node.contactPoint = {
      '@type': 'ContactPoint',
      telephone: config.phone,
      contactType: 'sales',
      areaServed: 'IN',
    };
  }
  if (config.phone) node.telephone = config.phone;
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
  if (config.mahareraAgentId) {
    node.identifier = {
      '@type': 'PropertyValue',
      name: 'MahaRERA Agent Registration',
      value: config.mahareraAgentId,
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
