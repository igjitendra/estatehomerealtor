import { describe, expect, it } from 'vitest';
import { getBusinessConfig } from '@/config/site';
import { buildItemListJsonLd, buildOrganizationJsonLd } from '@/lib/seo/metadata';

describe('RealEstateAgent JSON-LD', () => {
  const cfg = getBusinessConfig({ business_name: 'Real Test Desk' });
  const node = buildOrganizationJsonLd(cfg)!;

  it('lists Mumbai plus every core locality as areaServed with locality page URLs', () => {
    const areas = node.areaServed as Array<{ name: string; url?: string }>;
    expect(areas[0]).toMatchObject({ '@type': 'City', name: 'Mumbai' });
    expect(areas).toHaveLength(9);
    expect(areas.map((a) => a.name)).toContain('New Thane, Mumbai');
    expect(areas[1]!.url).toMatch(/\/properties-in-[a-z-]+\/$/);
  });

  it('does not claim unconfirmed credentials or languages', () => {
    if (!cfg.mahareraAgentId) expect(node.identifier).toBeUndefined();
    if (!cfg.officeAddress) expect(node.address).toBeUndefined();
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
