/**
 * "How much home can I afford?" — combines loan eligibility, RBI LTV limits and
 * Maharashtra purchase costs (stamp duty, registration, GST) paid from own savings.
 */
import { calculateMaharashtraLandedCost, getDefaultStampDutyPct, type BuyerCategory, type StampDutyCity } from '@/lib/calculators';
import { calculateEligibility, emiFromLoan, maxLoanByLtv, type EligibilityInput } from '@/lib/tools/loan';

export interface AffordabilityInput extends EligibilityInput {
  savingsInr: number;
  city: StampDutyCity;
  buyerCategory: BuyerCategory;
  underConstruction: boolean;
  /** Other one-time costs: legal, society transfer, brokerage, shifting… */
  otherCostsInr?: number;
}

export interface AffordabilityResult {
  maxPropertyPriceInr: number;
  loanInr: number;
  downPaymentInr: number;
  stampDutyInr: number;
  registrationInr: number;
  gstInr: number;
  otherCostsInr: number;
  ownFundsUsedInr: number;
  emiInr: number;
  stampDutyPct: number;
  eligibleLoanInr: number;
  effectiveTenureYears: number;
  /** What stops a higher budget. */
  limitedBy: 'savings' | 'loan';
  notes: string[];
}

function breakdown(price: number, input: AffordabilityInput, eligibleLoan: number) {
  const loan = Math.min(eligibleLoan, maxLoanByLtv(price));
  const landed = calculateMaharashtraLandedCost({
    propertyPriceInr: price,
    city: input.city,
    buyerCategory: input.buyerCategory,
    isUnderConstruction: input.underConstruction,
  });
  const other = Math.max(0, input.otherCostsInr ?? 0);
  const own = price - loan + landed.stampDutyInr + landed.registrationFeeInr + landed.gstInr + other;
  return { loan, landed, other, own };
}

export function calculateAffordability(input: AffordabilityInput): AffordabilityResult {
  const eligibility = calculateEligibility(input);
  const savings = Math.max(0, input.savingsInr);
  let lo = 0;
  let hi = 1_000_000_000; // ₹100 Cr search ceiling
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2;
    if (breakdown(mid, input, eligibility.eligibleLoanInr).own <= savings) lo = mid;
    else hi = mid;
  }
  const price = Math.floor(lo / 10_000) * 10_000; // round down to ₹10,000
  const b = breakdown(price, input, eligibility.eligibleLoanInr);
  const ltvBound = maxLoanByLtv(price) < eligibility.eligibleLoanInr - 1;
  const notes = [...eligibility.notes];
  if (input.underConstruction) notes.push('GST on an under-construction home is counted as paid from your savings.');

  return {
    maxPropertyPriceInr: price,
    loanInr: Math.round(b.loan),
    downPaymentInr: Math.round(price - b.loan),
    stampDutyInr: Math.round(b.landed.stampDutyInr),
    registrationInr: Math.round(b.landed.registrationFeeInr),
    gstInr: Math.round(b.landed.gstInr),
    otherCostsInr: Math.round(b.other),
    ownFundsUsedInr: Math.round(b.own),
    emiInr: Math.round(emiFromLoan(b.loan, input.annualRatePct, eligibility.effectiveTenureYears * 12)),
    stampDutyPct: getDefaultStampDutyPct(input.buyerCategory, input.city),
    eligibleLoanInr: eligibility.eligibleLoanInr,
    effectiveTenureYears: eligibility.effectiveTenureYears,
    limitedBy: ltvBound ? 'savings' : 'loan',
    notes,
  };
}
