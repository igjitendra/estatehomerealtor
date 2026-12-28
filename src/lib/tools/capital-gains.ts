/**
 * Capital gains on selling a flat / land in India (Income-tax Act, 2025 rules,
 * carried over from Finance (No. 2) Act, 2024).
 * - Held more than 24 months → long-term.
 * - Long-term: 12.5% without indexation. Resident individuals / HUFs who acquired the
 *   property before 23 July 2024 may instead pay 20% with indexation, whichever is lower.
 * - Short-term gains are added to income and taxed at the seller's slab rate.
 * Surcharge is not included (it depends on total income); 4% cess is shown.
 */

/** Cost Inflation Index, base year 2001-02 = 100 (CBDT; 2026-27 per Notification 85/2026). */
export const COST_INFLATION_INDEX: Record<string, number> = {
  '2001-02': 100, '2002-03': 105, '2003-04': 109, '2004-05': 113, '2005-06': 117,
  '2006-07': 122, '2007-08': 129, '2008-09': 137, '2009-10': 148, '2010-11': 167,
  '2011-12': 184, '2012-13': 200, '2013-14': 220, '2014-15': 240, '2015-16': 254,
  '2016-17': 264, '2017-18': 272, '2018-19': 280, '2019-20': 289, '2020-21': 301,
  '2021-22': 317, '2022-23': 331, '2023-24': 348, '2024-25': 363, '2025-26': 376,
  '2026-27': 384,
};
const CII_YEARS = Object.keys(COST_INFLATION_INDEX);
export const LATEST_CII_YEAR = CII_YEARS[CII_YEARS.length - 1]!;

export const GRANDFATHER_CUTOFF = '2024-07-23';
export const LTCG_RATE_PCT = 12.5;
export const LTCG_INDEXED_RATE_PCT = 20;
export const CESS_PCT = 4;

/** Indian financial year label (April–March) for an ISO date. */
export function financialYear(isoDate: string): string {
  const [y, m] = isoDate.split('-').map(Number) as [number, number];
  const start = m >= 4 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

export interface CiiLookup {
  value: number;
  year: string;
  /** Requested year is beyond the published table: latest index used. */
  estimated: boolean;
}

/** CII for the FY of a date. Dates before 1 April 2001 use the base year (value 100). */
export function ciiForDate(isoDate: string): CiiLookup {
  const fy = financialYear(isoDate);
  if (isoDate < '2001-04-01') return { value: 100, year: '2001-02', estimated: false };
  const value = COST_INFLATION_INDEX[fy];
  if (value !== undefined) return { value, year: fy, estimated: false };
  return { value: COST_INFLATION_INDEX[LATEST_CII_YEAR]!, year: LATEST_CII_YEAR, estimated: true };
}

/** True when the asset was held for more than 24 months. */
export function isLongTerm(purchaseIso: string, saleIso: string): boolean {
  const [py, pm, pd] = purchaseIso.split('-').map(Number) as [number, number, number];
  const limit = new Date(Date.UTC(py, pm - 1 + 24, pd));
  return new Date(`${saleIso}T00:00:00Z`).getTime() > limit.getTime();
}

export function monthsHeld(purchaseIso: string, saleIso: string): number {
  const [py, pm, pd] = purchaseIso.split('-').map(Number) as [number, number, number];
  const [sy, sm, sd] = saleIso.split('-').map(Number) as [number, number, number];
  return Math.max(0, (sy - py) * 12 + (sm - pm) - (sd < pd ? 1 : 0));
}

export type SellerType = 'resident' | 'nri';

export interface CapitalGainsInput {
  salePriceInr: number;
  transferExpensesInr?: number;
  /** Purchase cost (or fair market value on 1 April 2001 for older property). */
  purchaseCostInr: number;
  purchaseDate: string;
  saleDate: string;
  improvementCostInr?: number;
  improvementDate?: string;
  sellerType: SellerType;
  /** Exemptions claimed (e.g. reinvestment in a new house or specified bonds). */
  exemptionInr?: number;
}

export interface TaxOption {
  label: string;
  ratePct: number;
  gainInr: number;
  taxInr: number;
  taxWithCessInr: number;
}

export interface CapitalGainsResult {
  error?: string;
  term: 'short' | 'long';
  monthsHeld: number;
  netSaleInr: number;
  /** Long-term only: the options compared; best first. */
  options: TaxOption[];
  best?: TaxOption;
  /** Short-term only: gain to add to income. */
  shortTermGainInr?: number;
  indexedCostInr?: number;
  indexedImprovementInr?: number;
  purchaseCii?: CiiLookup;
  saleCii?: CiiLookup;
  grandfatherEligible: boolean;
  notes: string[];
}

const round = (n: number) => Math.round(n);

function option(label: string, ratePct: number, gross: number, exemption: number): TaxOption {
  const gain = Math.max(0, gross - exemption);
  const tax = (gain * ratePct) / 100;
  return { label, ratePct, gainInr: round(gain), taxInr: round(tax), taxWithCessInr: round(tax * (1 + CESS_PCT / 100)) };
}

export function calculateCapitalGains(input: CapitalGainsInput): CapitalGainsResult {
  const notes: string[] = [];
  const base = { term: 'short' as const, monthsHeld: 0, netSaleInr: 0, options: [], grandfatherEligible: false, notes };
  if (!input.purchaseDate || !input.saleDate) return { ...base, error: 'Enter both purchase and sale dates.' };
  if (input.saleDate <= input.purchaseDate) return { ...base, error: 'Sale date must be after the purchase date.' };

  const sale = Math.max(0, input.salePriceInr);
  const expenses = Math.max(0, input.transferExpensesInr ?? 0);
  const cost = Math.max(0, input.purchaseCostInr);
  const improvement = Math.max(0, input.improvementCostInr ?? 0);
  const exemption = Math.max(0, input.exemptionInr ?? 0);
  const netSale = sale - expenses;
  const months = monthsHeld(input.purchaseDate, input.saleDate);
  const longTerm = isLongTerm(input.purchaseDate, input.saleDate);

  if (input.purchaseDate < '2001-04-01') {
    notes.push('Bought before 1 April 2001: enter the fair market value as on 1 April 2001 as the purchase cost.');
  }

  if (!longTerm) {
    return {
      term: 'short',
      monthsHeld: months,
      netSaleInr: round(netSale),
      options: [],
      shortTermGainInr: round(netSale - cost - improvement),
      grandfatherEligible: false,
      notes: [...notes, 'Held for 24 months or less: the gain is short-term and is added to your income, taxed at your slab rate.'],
    };
  }

  const plain = option(`${LTCG_RATE_PCT}% without indexation`, LTCG_RATE_PCT, netSale - cost - improvement, exemption);
  const options: TaxOption[] = [plain];

  const grandfatherEligible =
    input.sellerType === 'resident' && input.purchaseDate < GRANDFATHER_CUTOFF && input.saleDate >= GRANDFATHER_CUTOFF;
  const indexedOnly = input.saleDate < GRANDFATHER_CUTOFF;
  const purchaseCii = ciiForDate(input.purchaseDate);
  const saleCii = ciiForDate(input.saleDate);
  let indexedCost: number | undefined;
  let indexedImprovement: number | undefined;

  if (grandfatherEligible || indexedOnly) {
    indexedCost = (cost * saleCii.value) / purchaseCii.value;
    indexedImprovement = 0;
    if (improvement > 0) {
      const impDate = input.improvementDate && input.improvementDate >= '2001-04-01' ? input.improvementDate : input.purchaseDate;
      indexedImprovement = (improvement * saleCii.value) / ciiForDate(impDate).value;
    }
    const indexed = option(
      `${LTCG_INDEXED_RATE_PCT}% with indexation`,
      LTCG_INDEXED_RATE_PCT,
      netSale - indexedCost - indexedImprovement,
      exemption,
    );
    if (indexedOnly) {
      options.splice(0, 1, indexed);
      notes.push('Sold before 23 July 2024: the old rule (20% with indexation) applies.');
    } else {
      options.push(indexed);
    }
    if (saleCii.estimated) {
      notes.push(`Cost Inflation Index for ${financialYear(input.saleDate)} is not notified yet; ${LATEST_CII_YEAR} value used.`);
    }
  } else if (input.sellerType === 'nri') {
    notes.push('NRI sellers: 12.5% without indexation applies; the 20%-with-indexation option is for resident individuals and HUFs only.');
  } else if (input.purchaseDate >= GRANDFATHER_CUTOFF) {
    notes.push('Bought on or after 23 July 2024: only 12.5% without indexation is available.');
  }

  options.sort((a, b) => a.taxInr - b.taxInr);
  if (exemption > 0) notes.push('Exemption is deducted from the gain; check the conditions with your CA before claiming it.');

  return {
    term: 'long',
    monthsHeld: months,
    netSaleInr: round(netSale),
    options,
    best: options[0],
    indexedCostInr: indexedCost !== undefined ? round(indexedCost) : undefined,
    indexedImprovementInr: indexedImprovement !== undefined ? round(indexedImprovement) : undefined,
    purchaseCii: grandfatherEligible || indexedOnly ? purchaseCii : undefined,
    saleCii: grandfatherEligible || indexedOnly ? saleCii : undefined,
    grandfatherEligible,
    notes,
  };
}
