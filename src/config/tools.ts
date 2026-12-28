/** Free property tools: one place for titles, links, sources and the last fact-check date. */

export const TOOLS_LAST_CHECKED = '2026-12-28';

export interface ToolSource {
  label: string;
  url: string;
}

export interface ToolInfo {
  slug: string;
  path: string;
  title: string;
  shortTitle: string;
  summary: string;
  audience: 'Buyers' | 'Sellers' | 'Everyone';
  icon: 'bank' | 'wallet' | 'ruler' | 'chart' | 'receipt' | 'calculator';
  sources: ToolSource[];
}

const RBI_LTV: ToolSource = {
  label: 'RBI: Housing loans – Loan to Value (LTV) ratio',
  url: 'https://www.rbi.org.in/scripts/BS_ViewMasDirections.aspx?id=6984',
};
const IGR: ToolSource = { label: 'IGR Maharashtra (stamp duty & registration)', url: 'https://igrmaharashtra.gov.in/' };

export const TOOLS: ToolInfo[] = [
  {
    slug: 'home-loan-eligibility',
    path: '/tools/home-loan-eligibility/',
    title: 'Home Loan Eligibility Calculator',
    shortTitle: 'Loan eligibility',
    summary: 'How much home loan can you get on your salary? See your loan amount, EMI and the property value it supports.',
    audience: 'Buyers',
    icon: 'bank',
    sources: [RBI_LTV],
  },
  {
    slug: 'property-budget-calculator',
    path: '/tools/property-budget-calculator/',
    title: 'Property Budget Calculator – How Much Home Can I Afford?',
    shortTitle: 'Budget planner',
    summary: 'Combine your savings and loan eligibility with stamp duty, registration and GST to find your real home budget in Mumbai or Thane.',
    audience: 'Buyers',
    icon: 'wallet',
    sources: [RBI_LTV, IGR],
  },
  {
    slug: 'area-converter',
    path: '/tools/area-converter/',
    title: 'Area Converter – Sq Ft, Sq M, Guntha, Acre',
    shortTitle: 'Area converter',
    summary: 'Convert square feet, square metres, square yards, guntha, acre and hectare instantly.',
    audience: 'Everyone',
    icon: 'ruler',
    sources: [],
  },
  {
    slug: 'capital-gains-tax-calculator',
    path: '/tools/capital-gains-tax-calculator/',
    title: 'Capital Gains Tax Calculator on Sale of Property',
    shortTitle: 'Capital gains tax',
    summary: 'Selling a flat? Compare 12.5% without indexation and 20% with indexation, and see which one saves more tax.',
    audience: 'Sellers',
    icon: 'chart',
    sources: [
      { label: 'Income Tax Department: Cost Inflation Index', url: 'https://www.incometaxindia.gov.in/w/cost-inflation-index' },
      {
        label: 'CBDT Notification 85/2026: CII for FY 2026-27',
        url: 'https://www.incometaxindia.gov.in/documents/d/guest/notification-no-85-2026-pdf',
      },
      { label: 'Income Tax Department: Tax on long-term capital gains', url: 'https://www.incometaxindia.gov.in/w/tax-on-long-term-capital-gains%E2%80%8B' },
    ],
  },
  {
    slug: 'tds-on-property-calculator',
    path: '/tools/tds-on-property-calculator/',
    title: 'TDS on Property Purchase Calculator',
    shortTitle: 'TDS on purchase',
    summary: 'Buying a property of ₹50 lakh or more? Work out the 1% TDS you must deduct and deposit before paying the seller.',
    audience: 'Buyers',
    icon: 'receipt',
    sources: [
      { label: 'Income Tax Department: TDS on purchase of immovable property', url: 'https://www.incometaxindia.gov.in/w/tds-purchase-of-immovable-property' },
      { label: 'Income Tax e-filing portal (pay TDS on property)', url: 'https://www.incometax.gov.in/' },
    ],
  },
];

/** The existing EMI + landed-cost calculator, listed with the tools. */
export const EMI_CALCULATOR_TOOL = {
  path: '/calculators/',
  shortTitle: 'EMI & landed cost',
  title: 'Home Loan EMI & Stamp Duty Calculator',
  summary: 'Monthly EMI plus Maharashtra stamp duty, registration and GST for a specific flat price.',
  audience: 'Buyers' as const,
  icon: 'calculator' as const,
};

export function getTool(slug: string): ToolInfo {
  const tool = TOOLS.find((t) => t.slug === slug);
  if (!tool) throw new Error(`Unknown tool ${slug}`);
  return tool;
}
