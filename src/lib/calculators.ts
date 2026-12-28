export type BuyerCategory = 'male' | 'female' | 'joint';
export type StampDutyCity = 'mumbai' | 'thane';

export interface EmiInput {
  principalInr: number;
  annualRatePct: number;
  tenureYears: number;
}

export interface EmiResult {
  principalInr: number;
  monthlyEmi: number;
  totalInterest: number;
  totalPayment: number;
}

export interface LandedCostInput {
  propertyPriceInr: number;
  city?: StampDutyCity;
  buyerCategory: BuyerCategory;
  isUnderConstruction: boolean;
  stampDutyRatePct?: number;
  gstRatePct?: number;
  otherChargesInr?: number;
}

export interface LandedCostResult {
  propertyPriceInr: number;
  stampDutyRatePct: number;
  stampDutyInr: number;
  registrationFeeInr: number;
  gstRatePct: number;
  gstInr: number;
  otherChargesInr: number;
  totalEstimatedCostInr: number;
}

// Official IGR Maharashtra rates (Metro Cess 1% included; TMC adds 1% LBT/local surcharge).
// Under the March 31, 2021 GR, the 1% women's rebate applies ONLY when all purchasers are female.
const STAMP_DUTY_DEFAULTS: Record<StampDutyCity, Record<BuyerCategory, number>> = {
  mumbai: {
    male: 6,
    female: 5,
    joint: 6,
  },
  thane: {
    male: 7,
    female: 6,
    joint: 7,
  },
};

const REGISTRATION_RATE = 0.01;
const REGISTRATION_CAP_INR = 30000;
const DEFAULT_UNDER_CONSTRUCTION_GST_PCT = 5;

function clampNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

/**
 * Return the default Maharashtra stamp duty percentage for a buyer category and municipal limit.
 */
export function getDefaultStampDutyPct(
  buyerCategory: BuyerCategory,
  city: StampDutyCity = 'mumbai',
): number {
  return STAMP_DUTY_DEFAULTS[city][buyerCategory];
}

/**
 * Compute standard reducing-balance monthly EMI and total repayment breakdown.
 */
export function calculateMonthlyEmi(input: EmiInput): EmiResult {
  const principalInr = Math.round(clampNonNegative(input.principalInr));
  const months = Math.round(clampNonNegative(input.tenureYears) * 12);

  if (principalInr <= 0 || months <= 0) {
    return {
      principalInr: 0,
      monthlyEmi: 0,
      totalInterest: 0,
      totalPayment: 0,
    };
  }

  const annualRatePct = clampNonNegative(input.annualRatePct);
  if (annualRatePct === 0) {
    return {
      principalInr,
      monthlyEmi: Math.round(principalInr / months),
      totalInterest: 0,
      totalPayment: principalInr,
    };
  }

  const monthlyRate = annualRatePct / 12 / 100;
  const growthFactor = Math.pow(1 + monthlyRate, months);
  // Prevent Infinity / Infinity -> NaN on extreme tenures by taking the perpetuity limit.
  const rawEmi = Number.isFinite(growthFactor)
    ? (principalInr * monthlyRate * growthFactor) / (growthFactor - 1)
    : principalInr * monthlyRate;

  const monthlyEmi = Math.round(clampNonNegative(rawEmi));
  // Ensure rounding down on very small rates never yields negative totalInterest.
  const totalPayment = Math.max(principalInr, monthlyEmi * months);
  const totalInterest = totalPayment - principalInr;

  return {
    principalInr,
    monthlyEmi,
    totalInterest,
    totalPayment,
  };
}

/**
 * Estimate Maharashtra property landed cost including stamp duty, capped registration, GST, and other charges.
 */
export function calculateMaharashtraLandedCost(input: LandedCostInput): LandedCostResult {
  const propertyPriceInr = Math.round(clampNonNegative(input.propertyPriceInr));
  const stampDutyRatePct =
    input.stampDutyRatePct !== undefined
      ? clampNonNegative(input.stampDutyRatePct)
      : getDefaultStampDutyPct(input.buyerCategory, input.city ?? 'mumbai');
  const gstRatePct = input.isUnderConstruction
    ? clampNonNegative(input.gstRatePct ?? DEFAULT_UNDER_CONSTRUCTION_GST_PCT)
    : 0;
  const otherChargesInr = Math.round(clampNonNegative(input.otherChargesInr ?? 0));

  const stampDutyInr = Math.round((propertyPriceInr * stampDutyRatePct) / 100);
  const registrationFeeInr = Math.min(Math.round(propertyPriceInr * REGISTRATION_RATE), REGISTRATION_CAP_INR);
  const gstInr = Math.round((propertyPriceInr * gstRatePct) / 100);
  const totalEstimatedCostInr =
    propertyPriceInr + stampDutyInr + registrationFeeInr + gstInr + otherChargesInr;

  return {
    propertyPriceInr,
    stampDutyRatePct,
    stampDutyInr,
    registrationFeeInr,
    gstRatePct,
    gstInr,
    otherChargesInr,
    totalEstimatedCostInr,
  };
}
