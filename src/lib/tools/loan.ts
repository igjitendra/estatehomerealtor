/**
 * Home-loan eligibility maths. Pure functions, shared by the server page and the browser.
 * Lender rules vary; these are transparent estimates with every assumption editable.
 */

const LAKH = 100_000;

/** Loan amount that a given monthly EMI can repay (standard reducing-balance formula). */
export function loanFromEmi(emiInr: number, annualRatePct: number, tenureMonths: number): number {
  if (!(emiInr > 0) || !(tenureMonths > 0)) return 0;
  const r = annualRatePct / 12 / 100;
  if (r <= 0) return emiInr * tenureMonths;
  return (emiInr * (1 - (1 + r) ** -tenureMonths)) / r;
}

/** Monthly EMI for a loan. */
export function emiFromLoan(loanInr: number, annualRatePct: number, tenureMonths: number): number {
  if (!(loanInr > 0) || !(tenureMonths > 0)) return 0;
  const r = annualRatePct / 12 / 100;
  if (r <= 0) return loanInr / tenureMonths;
  const f = (1 + r) ** tenureMonths;
  return (loanInr * r * f) / (f - 1);
}

/**
 * RBI loan-to-value ceiling for individual housing loans:
 * up to ₹30 L → 90%, ₹30–75 L → 80%, above ₹75 L → 75% of the property value
 * (stamp duty and registration are not counted in the property value).
 */
export function maxLoanByLtv(propertyValueInr: number): number {
  const p = Math.max(0, propertyValueInr);
  return Math.max(Math.min(0.9 * p, 30 * LAKH), Math.min(0.8 * p, 75 * LAKH), 0.75 * p);
}

/** LTV percentage that applies to a loan of this size. */
export function ltvPctForLoan(loanInr: number): number {
  if (loanInr <= 30 * LAKH) return 90;
  if (loanInr <= 75 * LAKH) return 80;
  return 75;
}

/** Smallest property value at which RBI LTV rules allow this loan. */
export function minPropertyValueForLoan(loanInr: number): number {
  if (!(loanInr > 0)) return 0;
  return loanInr / (ltvPctForLoan(loanInr) / 100);
}

export interface EligibilityInput {
  netMonthlyIncomeInr: number;
  coApplicantIncomeInr?: number;
  existingEmisInr?: number;
  annualRatePct: number;
  tenureYears: number;
  ageYears: number;
  retirementAge?: number;
  /** Share of monthly income a lender lets go to all EMIs (FOIR). */
  foirPct?: number;
}

export interface EligibilityResult {
  totalIncomeInr: number;
  maxEmiInr: number;
  effectiveTenureYears: number;
  eligibleLoanInr: number;
  /** Property value needed so the loan fits RBI LTV limits. */
  propertyValueInr: number;
  ownContributionInr: number;
  ltvPct: number;
  totalInterestInr: number;
  notes: string[];
}

export const DEFAULT_FOIR_PCT = 50;
export const DEFAULT_RETIREMENT_AGE = 60;
export const MAX_TENURE_YEARS = 30;

export function calculateEligibility(input: EligibilityInput): EligibilityResult {
  const notes: string[] = [];
  const income = Math.max(0, input.netMonthlyIncomeInr) + Math.max(0, input.coApplicantIncomeInr ?? 0);
  const foir = Math.min(80, Math.max(10, input.foirPct ?? DEFAULT_FOIR_PCT));
  const existing = Math.max(0, input.existingEmisInr ?? 0);
  const maxEmi = Math.max(0, (income * foir) / 100 - existing);

  const retirement = input.retirementAge ?? DEFAULT_RETIREMENT_AGE;
  const yearsLeft = Math.max(0, Math.floor(retirement - input.ageYears));
  const requested = Math.min(MAX_TENURE_YEARS, Math.max(1, Math.round(input.tenureYears)));
  const tenure = Math.min(requested, yearsLeft);
  if (tenure < requested) {
    notes.push(
      tenure > 0
        ? `Tenure limited to ${tenure} years so the loan ends by age ${retirement}.`
        : `At age ${input.ageYears} lenders usually need a co-applicant or a shorter loan ending by age ${retirement}.`,
    );
  }
  if (existing > 0 && maxEmi === 0) {
    notes.push('Existing EMIs already use up the income share lenders usually allow for loans.');
  }

  const eligibleLoan = Math.floor(loanFromEmi(maxEmi, input.annualRatePct, tenure * 12) / 1000) * 1000;
  const propertyValue = minPropertyValueForLoan(eligibleLoan);
  const emi = emiFromLoan(eligibleLoan, input.annualRatePct, tenure * 12);
  return {
    totalIncomeInr: income,
    maxEmiInr: eligibleLoan > 0 ? emi : 0,
    effectiveTenureYears: tenure,
    eligibleLoanInr: eligibleLoan,
    propertyValueInr: propertyValue,
    ownContributionInr: Math.max(0, propertyValue - eligibleLoan),
    ltvPct: ltvPctForLoan(eligibleLoan),
    totalInterestInr: Math.max(0, emi * tenure * 12 - eligibleLoan),
    notes,
  };
}
