/**
 * TDS when buying property from a resident seller — Income-tax Act, 2025, section 393(1)
 * (formerly section 194-IA of the 1961 Act): 1% of the consideration or stamp duty value,
 * whichever is higher, when the consideration is ₹50 lakh or more. Not for rural agricultural land.
 * Paid through Form 141 (earlier Form 26QB); the seller gets Form 132 (earlier Form 16B).
 */

export const TDS_THRESHOLD_INR = 5_000_000;
export const TDS_RATE_PCT = 1;

export interface TdsInput {
  considerationInr: number;
  stampDutyValueInr?: number;
  sellerResident: boolean;
  buyers?: number;
  sellers?: number;
}

export interface TdsResult {
  applicable: boolean;
  /** Seller is NRI: different provision, not calculated here. */
  nriSeller: boolean;
  baseInr: number;
  tdsInr: number;
  /** TDS split equally between buyers (each files their own form). */
  perBuyerInr: number;
  netPayableToSellerInr: number;
  reason: string;
}

export function calculatePropertyTds(input: TdsInput): TdsResult {
  const consideration = Math.max(0, input.considerationInr);
  const sdv = Math.max(0, input.stampDutyValueInr ?? 0);
  const buyers = Math.max(1, Math.round(input.buyers ?? 1));
  const base = Math.max(consideration, sdv);
  const empty = { baseInr: base, tdsInr: 0, perBuyerInr: 0, netPayableToSellerInr: consideration };

  if (!input.sellerResident) {
    return {
      ...empty,
      applicable: false,
      nriSeller: true,
      reason:
        'The seller is an NRI, so the 1% rule does not apply. TDS is deducted under the provisions for payments to non-residents, usually at a much higher rate, and the buyer needs a TAN. Speak to a CA before paying.',
    };
  }
  if (consideration < TDS_THRESHOLD_INR) {
    return {
      ...empty,
      applicable: false,
      nriSeller: false,
      reason: 'No TDS: the total sale consideration is below ₹50 lakh.',
    };
  }
  const tds = Math.round((base * TDS_RATE_PCT) / 100);
  return {
    applicable: true,
    nriSeller: false,
    baseInr: base,
    tdsInr: tds,
    perBuyerInr: Math.round(tds / buyers),
    netPayableToSellerInr: consideration - tds,
    reason:
      sdv > consideration
        ? 'TDS is 1% of the stamp duty value because it is higher than the agreed price.'
        : 'TDS is 1% of the agreed sale price.',
  };
}
