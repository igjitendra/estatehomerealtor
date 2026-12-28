import { describe, expect, it } from 'vitest';
import { formatFullOfficeAddress, getBusinessConfig, getPhoneNumbers } from '@/config/site';
import { buildItemListJsonLd, buildOrganizationJsonLd } from '@/lib/seo/metadata';

describe('RealEstateAgent JSON-LD', () => {
  const cfg = getBusinessConfig({ business_name: 'Real Test Desk' });
  const node = buildOrganizationJsonLd(cfg)!;

  it('lists Mumbai, Thane, plus every core locality as areaServed with locality page URLs', () => {
    const areas = node.areaServed as Array<{ name: string; url?: string }>;
    expect(areas[0]).toMatchObject({ '@type': 'City', name: 'Mumbai' });
    expect(areas[1]).toMatchObject({ '@type': 'City', name: 'Thane' });
    expect(areas).toHaveLength(10);
    expect(areas.map((a) => a.name)).toContain('New Thane, Maharashtra');
    expect(areas.map((a) => a.name)).not.toContain('New Thane, Mumbai');
    expect(areas[2]!.url).toMatch(/\/properties-in-[a-z-]+\/$/);
  });

  it('includes both confirmed phone numbers and verified Jogeshwari West office address', () => {
    expect(getPhoneNumbers(cfg)).toEqual(['+91 83819 57745', '+91 99209 41293']);
    expect(formatFullOfficeAddress(cfg)).toBe(
      'P10, Ajit Glass Garden Rd, Amrut Nagar, Jogeshwari West, Mumbai, Maharashtra 400102',
    );
    expect(node.telephone).toEqual(['+91 83819 57745', '+91 99209 41293']);
    expect(node.contactPoint).toEqual([
      { '@type': 'ContactPoint', telephone: '+91 83819 57745', contactType: 'sales', areaServed: 'IN' },
      { '@type': 'ContactPoint', telephone: '+91 99209 41293', contactType: 'sales', areaServed: 'IN' },
    ]);
    expect(node.address).toEqual({
      '@type': 'PostalAddress',
      streetAddress: 'P10, Ajit Glass Garden Rd, Amrut Nagar, Jogeshwari West',
      addressLocality: 'Mumbai',
      addressRegion: 'Maharashtra',
      postalCode: '400102',
      addressCountry: 'IN',
    });
  });

  it('deduplicates identical phones and omits address when officeAddress is null', () => {
    expect(getPhoneNumbers({ phone: '+91 83819 57745', secondaryPhone: '+91 83819 57745' })).toEqual([
      '+91 83819 57745',
    ]);
    expect(
      getPhoneNumbers({ phone: '+91 83819 57745', secondaryPhone: '+918381957745' }),
    ).toEqual(['+91 83819 57745']);
    const withoutAddr = buildOrganizationJsonLd({ ...cfg, officeAddress: null })!;
    expect(withoutAddr.address).toBeUndefined();
    if (!cfg.mahareraAgentId) expect(node.identifier).toBeUndefined();
    expect(JSON.stringify(node)).not.toContain('availableLanguage');
  });
});

describe('ItemList JSON-LD', () => {
  it('returns null for empty results and absolute URLs otherwise', () => {
    expect(buildItemListJsonLd('https://example.com', 'Resale', [])).toBeNull();
    const list = buildItemListJsonLd('https://example.com', 'Resale', [
      { slug: 'a-2bhk-thane', title: '2 BHK Thane' },
      { slug: 'b-3bhk-chembur', title: '3 BHK Chembur' },
    ])!;
    expect(list.numberOfItems).toBe(2);
    expect(list.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, url: 'https://example.com/property/a-2bhk-thane/', name: '2 BHK Thane' },
      { '@type': 'ListItem', position: 2, url: 'https://example.com/property/b-3bhk-chembur/', name: '3 BHK Chembur' },
    ]);
  });
});
