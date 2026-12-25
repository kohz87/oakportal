type AuditedFee = { amountCents: bigint | null; currency: string; billingFrequency: string; customFrequencyLabel: string | null; billingTiming: string };

// What the history keeps of a fee before and after a change: a change of currency or cadence alters what the client pays, so both are there with the amount.
export function feeAuditValues(fee: AuditedFee) {
  return {
    amount: fee.amountCents === null ? null : String(fee.amountCents),
    currency: fee.currency,
    billingFrequency: fee.billingFrequency,
    customFrequencyLabel: fee.customFrequencyLabel,
    billingTiming: fee.billingTiming,
  };
}
