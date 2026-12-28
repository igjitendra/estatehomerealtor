import { describe, expect, it } from 'vitest';
import { calculateAffordability } from '@/lib/tools/affordability';
import { AREA_UNITS, convertArea, formatAreaValue } from '@/lib/tools/area';
import {
  calculateCapitalGains,
  ciiForDate,
  COST_INFLATION_INDEX,
  financialYear,
  isLongTerm,
} from '@/lib/tools/capital-gains';
import {
  calculateEligibility,
  emiFromLoan,
  loanFromEmi,
  maxLoanByLtv,
  minPropertyValueForLoan,
} from '@/lib/tools/loan';
import { calculatePropertyTds } from '@/lib/tools/tds';

const L = 100_000;

describe('loan maths', () => {
  it('EMI and loan are inverse', () => {
    const emi = emiFromLoan(50 * L, 8.5, 240);
    expect(Math.round(emi)).toBe(43391);
    expect(Math.round(loanFromEmi(emi, 8.5, 240))).toBe(50 * L);
    expect(loanFromEmi(1000, 0, 12)).toBe(12000);
  });

  it('applies RBI LTV slabs', () => {
    expect(maxLoanByLtv(30 * L)).toBe(27 * L); // 90%
    expect(maxLoanByLtv(50 * L)).toBe(40 * L); // 80%
    expect(maxLoanByLtv(200 * L)).toBe(150 * L); // 75%
    expect(minPropertyValueForLoan(27 * L)).toBe(30 * L);
    expect(minPropertyValueForLoan(80 * L)).toBeCloseTo((80 * L) / 0.75);
    for (const p of [10, 33, 34, 37, 38, 93, 94, 100, 500]) {
      const loan = maxLoanByLtv(p * L);
      expect(minPropertyValueForLoan(loan)).toBeLessThanOrEqual(p * L + 1);
    }
  });

  it('computes eligibility from FOIR and caps tenure by retirement age', () => {
    const r = calculateEligibility({ netMonthlyIncomeInr: 1 * L, existingEmisInr: 10000, annualRatePct: 8.5, tenureYears: 20, ageYears: 30 });
    // 50% of 1L minus 10k = 40k EMI capacity
    expect(r.maxEmiInr).toBeLessThanOrEqual(40000);
    expect(r.maxEmiInr).toBeGreaterThan(39900);
    expect(r.eligibleLoanInr).toBeGreaterThan(46 * L);
    expect(r.eligibleLoanInr).toBeLessThan(46.2 * L);
    const old = calculateEligibility({ netMonthlyIncomeInr: 1 * L, annualRatePct: 8.5, tenureYears: 20, ageYears: 52 });
    expect(old.effectiveTenureYears).toBe(8);
    expect(old.notes[0]).toMatch(/Tenure limited to 8 years/);
    const none = calculateEligibility({ netMonthlyIncomeInr: 50000, existingEmisInr: 30000, annualRatePct: 8.5, tenureYears: 20, ageYears: 30 });
    expect(none.eligibleLoanInr).toBe(0);
  });
});

describe('affordability', () => {
  it('spends savings on down payment and purchase costs without exceeding them', () => {
    const r = calculateAffordability({
      netMonthlyIncomeInr: 1.5 * L, annualRatePct: 8.5, tenureYears: 20, ageYears: 32,
      savingsInr: 25 * L, city: 'thane', buyerCategory: 'male', underConstruction: false,
    });
    expect(r.stampDutyPct).toBe(7);
    expect(r.ownFundsUsedInr).toBeLessThanOrEqual(25 * L);
    expect(r.ownFundsUsedInr).toBeGreaterThan(24.8 * L);
    expect(r.maxPropertyPriceInr).toBe(r.loanInr + r.downPaymentInr);
    expect(r.loanInr).toBeLessThanOrEqual(r.eligibleLoanInr);
    expect(r.loanInr).toBeLessThanOrEqual(maxLoanByLtv(r.maxPropertyPriceInr) + 1);
  });

  it('women buyers in Mumbai get the lower stamp duty and a slightly higher budget', () => {
    const base = { netMonthlyIncomeInr: 2 * L, annualRatePct: 8.5, tenureYears: 20, ageYears: 35, savingsInr: 40 * L, city: 'mumbai' as const, underConstruction: false };
    const man = calculateAffordability({ ...base, buyerCategory: 'male' });
    const woman = calculateAffordability({ ...base, buyerCategory: 'female' });
    expect(man.stampDutyPct).toBe(6);
    expect(woman.stampDutyPct).toBe(5);
    expect(woman.maxPropertyPriceInr).toBeGreaterThan(man.maxPropertyPriceInr);
  });
});

describe('area converter', () => {
  it('uses exact factors', () => {
    const r = convertArea(1, 'acre');
    expect(r.sqft).toBe(43560);
    expect(r.guntha).toBe(40);
    expect(convertArea(1, 'guntha').sqft).toBe(1089);
    expect(convertArea(1, 'hectare').acre).toBeCloseTo(2.47105, 4);
    expect(convertArea(1000, 'sqft').sqm).toBeCloseTo(92.903, 3);
    expect(AREA_UNITS).toHaveLength(6);
    expect(formatAreaValue(1234567.8)).toBe('12,34,568');
  });
});

describe('capital gains', () => {
  it('maps dates to financial years and CII', () => {
    expect(financialYear('2024-03-31')).toBe('2023-24');
    expect(financialYear('2024-04-01')).toBe('2024-25');
    expect(ciiForDate('1995-06-01')).toEqual({ value: 100, year: '2001-02', estimated: false });
    expect(ciiForDate('2026-12-28').value).toBe(384);
    expect(ciiForDate('2027-05-01').estimated).toBe(true);
    expect(COST_INFLATION_INDEX['2015-16']).toBe(254);
  });

  it('treats more than 24 months as long-term', () => {
    expect(isLongTerm('2022-01-10', '2024-01-10')).toBe(false);
    expect(isLongTerm('2022-01-10', '2024-01-11')).toBe(true);
  });

  it('picks the lower of 12.5% and 20% with indexation for an old resident purchase', () => {
    const r = calculateCapitalGains({
      salePriceInr: 150 * L, purchaseCostInr: 50 * L, purchaseDate: '2015-06-01', saleDate: '2026-12-28', sellerType: 'resident',
    });
    expect(r.term).toBe('long');
    expect(r.grandfatherEligible).toBe(true);
    // indexed cost = 50L * 384 / 254
    expect(r.indexedCostInr).toBe(Math.round((50 * L * 384) / 254));
    const plain = r.options.find((o) => o.ratePct === 12.5)!;
    const indexed = r.options.find((o) => o.ratePct === 20)!;
    expect(plain.taxInr).toBe(12.5 * L);
    expect(indexed.taxInr).toBe(Math.round(((150 * L - (50 * L * 384) / 254) * 20) / 100));
    expect(r.best).toBe(r.options[0]);
    expect(r.best!.taxInr).toBe(Math.min(plain.taxInr, indexed.taxInr));
    expect(r.best!.taxWithCessInr).toBe(Math.round(r.best!.taxInr * 1.04));
  });

  it('gives NRIs and post-July-2024 buyers only 12.5%', () => {
    const nri = calculateCapitalGains({ salePriceInr: 150 * L, purchaseCostInr: 50 * L, purchaseDate: '2015-06-01', saleDate: '2026-12-28', sellerType: 'nri' });
    expect(nri.options).toHaveLength(1);
    expect(nri.best!.ratePct).toBe(12.5);
    const recent = calculateCapitalGains({ salePriceInr: 90 * L, purchaseCostInr: 70 * L, purchaseDate: '2024-08-01', saleDate: '2026-12-28', sellerType: 'resident' });
    expect(recent.options).toHaveLength(1);
    expect(recent.best!.taxInr).toBe(2.5 * L);
  });

  it('reports short-term gains without inventing a rate', () => {
    const r = calculateCapitalGains({ salePriceInr: 80 * L, transferExpensesInr: 1 * L, purchaseCostInr: 70 * L, purchaseDate: '2025-06-01', saleDate: '2026-12-01', sellerType: 'resident' });
    expect(r.term).toBe('short');
    expect(r.shortTermGainInr).toBe(9 * L);
    expect(r.options).toHaveLength(0);
  });

  it('applies exemptions, never negative tax, and validates dates', () => {
    const r = calculateCapitalGains({ salePriceInr: 100 * L, purchaseCostInr: 60 * L, purchaseDate: '2018-01-01', saleDate: '2026-12-01', sellerType: 'resident', exemptionInr: 100 * L });
    expect(r.best!.taxInr).toBe(0);
    expect(calculateCapitalGains({ salePriceInr: 1, purchaseCostInr: 1, purchaseDate: '2026-01-01', saleDate: '2025-01-01', sellerType: 'resident' }).error).toBeTruthy();
  });
});

describe('TDS on property purchase', () => {
  it('is nil below ₹50 lakh', () => {
    expect(calculatePropertyTds({ considerationInr: 49.99 * L, sellerResident: true }).tdsInr).toBe(0);
  });
  it('is 1% of the higher of price and stamp duty value', () => {
    const r = calculatePropertyTds({ considerationInr: 80 * L, stampDutyValueInr: 90 * L, sellerResident: true, buyers: 2 });
    expect(r.tdsInr).toBe(90000);
    expect(r.perBuyerInr).toBe(45000);
    expect(r.netPayableToSellerInr).toBe(80 * L - 90000);
    expect(r.reason).toMatch(/stamp duty value/);
  });
  it('does not calculate for NRI sellers', () => {
    const r = calculatePropertyTds({ considerationInr: 80 * L, sellerResident: false });
    expect(r.nriSeller).toBe(true);
    expect(r.tdsInr).toBe(0);
  });
});
