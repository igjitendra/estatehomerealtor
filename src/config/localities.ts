import { CONTENT_LOCALITIES } from '@/lib/content/markdown';
import type { Locality } from '@/types/database';

/**
 * Editorial content for the 8 areas we serve lives as Markdown in
 * src/content/localities/*.md (bundled at build time, no database needed).
 * This is the only source for area pages; the database `localities` table is only
 * used to link property listings to an area.
 * Facts requiring field verification (exact distances, travel times, price trends,
 * landmarks, future infrastructure dates) are intentionally NOT included.
 */
export const CORE_LOCALITIES: Array<Omit<Locality, 'id' | 'created_at' | 'updated_at'> & { updated_at: string }> =
  CONTENT_LOCALITIES;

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
