import { describe, expect, it } from 'vitest';
import {
  calculateMaharashtraLandedCost,
  calculateMonthlyEmi,
  getDefaultStampDutyPct,
} from '@/lib/calculators';

describe('getDefaultStampDutyPct', () => {
  it('returns official Mumbai (BMC) and Thane (TMC) defaults including non-concessional male+female joint rates', () => {
    expect(getDefaultStampDutyPct('male')).toBe(6);
    expect(getDefaultStampDutyPct('female')).toBe(5);
    expect(getDefaultStampDutyPct('joint')).toBe(6);

    expect(getDefaultStampDutyPct('male', 'mumbai')).toBe(6);
    expect(getDefaultStampDutyPct('female', 'mumbai')).toBe(5);
    expect(getDefaultStampDutyPct('joint', 'mumbai')).toBe(6);

    expect(getDefaultStampDutyPct('male', 'thane')).toBe(7);
    expect(getDefaultStampDutyPct('female', 'thane')).toBe(6);
    expect(getDefaultStampDutyPct('joint', 'thane')).toBe(7);
  });
});

describe('calculateMonthlyEmi', () => {
  it('computes standard amortized monthly EMI, total payment, and total interest', () => {
    const result = calculateMonthlyEmi({
      principalInr: 16000000,
      annualRatePct: 8.5,
      tenureYears: 20,
    });

    expect(result.principalInr).toBe(16000000);
    expect(Math.abs(result.monthlyEmi - 138852)).toBeLessThanOrEqual(5);
    expect(result.totalPayment).toBeGreaterThan(result.principalInr);
    expect(result.totalInterest).toBe(result.totalPayment - result.principalInr);
  });

  it('handles 0% interest rate without division-by-zero', () => {
    const evenResult = calculateMonthlyEmi({
      principalInr: 1200000,
      annualRatePct: 0,
      tenureYears: 10,
    });
    expect(evenResult).toEqual({
      principalInr: 1200000,
      monthlyEmi: 10000,
      totalInterest: 0,
      totalPayment: 1200000,
    });

    const roundedResult = calculateMonthlyEmi({
      principalInr: 1000000,
      annualRatePct: 0,
      tenureYears: 10,
    });
    expect(roundedResult.monthlyEmi).toBe(Math.round(1000000 / 120));
    expect(roundedResult.totalInterest).toBe(0);
    expect(roundedResult.totalPayment).toBe(1000000);
  });

  it('returns clean zeroes for zero, negative, or NaN principal and tenure', () => {
    const invalidCases = [
      { principalInr: 0, annualRatePct: 8.5, tenureYears: 20 },
      { principalInr: -500000, annualRatePct: 8.5, tenureYears: 20 },
      { principalInr: Number.NaN, annualRatePct: 8.5, tenureYears: 20 },
      { principalInr: 1000000, annualRatePct: 8.5, tenureYears: 0 },
      { principalInr: 1000000, annualRatePct: 8.5, tenureYears: -5 },
      { principalInr: 1000000, annualRatePct: 8.5, tenureYears: Number.NaN },
    ];

    for (const input of invalidCases) {
      const result = calculateMonthlyEmi(input);
      expect(result).toEqual({
        principalInr: 0,
        monthlyEmi: 0,
        totalInterest: 0,
        totalPayment: 0,
      });
      expect(Number.isFinite(result.monthlyEmi)).toBe(true);
    }
  });

  it('clamps negative or NaN interest rates and handles extreme tenures without NaN or Infinity', () => {
    const negativeRate = calculateMonthlyEmi({
      principalInr: 1200000,
      annualRatePct: -4,
      tenureYears: 10,
    });
    expect(negativeRate.monthlyEmi).toBe(10000);
    expect(negativeRate.totalInterest).toBe(0);

    const nanRate = calculateMonthlyEmi({
      principalInr: 1200000,
      annualRatePct: Number.NaN,
      tenureYears: 10,
    });
    expect(nanRate.monthlyEmi).toBe(10000);
    expect(nanRate.totalInterest).toBe(0);

    const extremeTenure = calculateMonthlyEmi({
      principalInr: 1000000,
      annualRatePct: 20,
      tenureYears: 10000,
    });
    expect(Number.isFinite(extremeTenure.monthlyEmi)).toBe(true);
    expect(Number.isFinite(extremeTenure.totalInterest)).toBe(true);
    expect(Number.isFinite(extremeTenure.totalPayment)).toBe(true);
    expect(extremeTenure.monthlyEmi).toBeGreaterThan(0);
  });
});

describe('calculateMaharashtraLandedCost', () => {
  it('applies category stamp duty defaults and ₹30,000 registration cap for ₹2 Cr ready property', () => {
    const male = calculateMaharashtraLandedCost({
      propertyPriceInr: 20000000,
      buyerCategory: 'male',
      isUnderConstruction: false,
    });
    expect(male).toEqual({
      propertyPriceInr: 20000000,
      stampDutyRatePct: 6,
      stampDutyInr: 1200000,
      registrationFeeInr: 30000,
      gstRatePct: 0,
      gstInr: 0,
      otherChargesInr: 0,
      totalEstimatedCostInr: 21230000,
    });

    const female = calculateMaharashtraLandedCost({
      propertyPriceInr: 20000000,
      buyerCategory: 'female',
      isUnderConstruction: false,
    });
    expect(female.stampDutyRatePct).toBe(5);
    expect(female.stampDutyInr).toBe(1000000);
    expect(female.totalEstimatedCostInr).toBe(21030000);

    const joint = calculateMaharashtraLandedCost({
      propertyPriceInr: 20000000,
      buyerCategory: 'joint',
      isUnderConstruction: false,
    });
    expect(joint.stampDutyRatePct).toBe(6);
    expect(joint.stampDutyInr).toBe(1200000);
    expect(joint.totalEstimatedCostInr).toBe(21230000);

    const thaneFemale = calculateMaharashtraLandedCost({
      propertyPriceInr: 20000000,
      city: 'thane',
      buyerCategory: 'female',
      isUnderConstruction: false,
    });
    expect(thaneFemale.stampDutyRatePct).toBe(6);
    expect(thaneFemale.stampDutyInr).toBe(1200000);
    expect(thaneFemale.totalEstimatedCostInr).toBe(21230000);

    const thaneJoint = calculateMaharashtraLandedCost({
      propertyPriceInr: 20000000,
      city: 'thane',
      buyerCategory: 'joint',
      isUnderConstruction: false,
    });
    expect(thaneJoint.stampDutyRatePct).toBe(7);
    expect(thaneJoint.stampDutyInr).toBe(1400000);
    expect(thaneJoint.totalEstimatedCostInr).toBe(21430000);
  });

  it('charges 1% registration fee below ₹30 Lakh and caps at ₹30,000 above', () => {
    const belowCap = calculateMaharashtraLandedCost({
      propertyPriceInr: 2500000,
      buyerCategory: 'male',
      isUnderConstruction: false,
    });
    expect(belowCap.registrationFeeInr).toBe(25000);

    const atCap = calculateMaharashtraLandedCost({
      propertyPriceInr: 3000000,
      buyerCategory: 'male',
      isUnderConstruction: false,
    });
    expect(atCap.registrationFeeInr).toBe(30000);

    const aboveCap = calculateMaharashtraLandedCost({
      propertyPriceInr: 5000000,
      buyerCategory: 'male',
      isUnderConstruction: false,
    });
    expect(aboveCap.registrationFeeInr).toBe(30000);
  });

  it('applies 5% GST only when isUnderConstruction is true and honors explicit overrides', () => {
    const underConstruction = calculateMaharashtraLandedCost({
      propertyPriceInr: 20000000,
      buyerCategory: 'male',
      isUnderConstruction: true,
    });
    expect(underConstruction.gstRatePct).toBe(5);
    expect(underConstruction.gstInr).toBe(1000000);
    expect(underConstruction.totalEstimatedCostInr).toBe(22230000);

    const readyIgnoringGst = calculateMaharashtraLandedCost({
      propertyPriceInr: 20000000,
      buyerCategory: 'male',
      isUnderConstruction: false,
      gstRatePct: 5,
    });
    expect(readyIgnoringGst.gstRatePct).toBe(0);
    expect(readyIgnoringGst.gstInr).toBe(0);

    const overridden = calculateMaharashtraLandedCost({
      propertyPriceInr: 10000000,
      buyerCategory: 'female',
      isUnderConstruction: true,
      stampDutyRatePct: 7,
      gstRatePct: 1,
      otherChargesInr: 150000,
    });
    expect(overridden).toEqual({
      propertyPriceInr: 10000000,
      stampDutyRatePct: 7,
      stampDutyInr: 700000,
      registrationFeeInr: 30000,
      gstRatePct: 1,
      gstInr: 100000,
      otherChargesInr: 150000,
      totalEstimatedCostInr: 10980000,
    });
  });

  it('clamps negative or NaN numeric inputs safely without NaN or negative totals', () => {
    const invalid = calculateMaharashtraLandedCost({
      propertyPriceInr: Number.NaN,
      buyerCategory: 'male',
      isUnderConstruction: true,
      stampDutyRatePct: -2,
      gstRatePct: Number.NaN,
      otherChargesInr: -5000,
    });

    expect(invalid).toEqual({
      propertyPriceInr: 0,
      stampDutyRatePct: 0,
      stampDutyInr: 0,
      registrationFeeInr: 0,
      gstRatePct: 0,
      gstInr: 0,
      otherChargesInr: 0,
      totalEstimatedCostInr: 0,
    });
  });
});
