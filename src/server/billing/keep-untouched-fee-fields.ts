import type { BillingFrequency, BillingTiming } from "@/generated/prisma/client";
import { ValidationError } from "@/lib/errors";
import { CUSTOM_PREPAID_MESSAGE } from "./billing-constants";

type StoredFee = { currency: string; customFrequencyLabel: string | null; displayOrder: number; billingFrequency: BillingFrequency; billingTiming: BillingTiming };
type FeeEdit = { currency?: string; customFrequencyLabel?: string | null; displayOrder?: number; billingFrequency: BillingFrequency; billingTiming: BillingTiming; tieredPricing?: unknown };

// The columns of a fee line or default fee that an edit says nothing about, as they are stored: its currency, custom cadence label, place in the list and
// tiers. The label goes when the cadence changes, the tiers when the timing does. A prepaid Custom fee (an imported one) stays Custom; none is made here.
// Spread it over the columns made from the edit; a key that is undefined leaves the stored value alone.
export function keepUntouchedFeeFields(before: StoredFee, edit: FeeEdit) {
  const sameCadence = before.billingFrequency === edit.billingFrequency;
  const sameTiming = before.billingTiming === edit.billingTiming;
  if (edit.billingTiming === "PREPAID" && edit.billingFrequency === "CUSTOM" && !(sameCadence && sameTiming)) {
    throw new ValidationError(CUSTOM_PREPAID_MESSAGE, { billingFrequency: [CUSTOM_PREPAID_MESSAGE] });
  }
  return {
    currency: edit.currency ?? before.currency,
    displayOrder: edit.displayOrder ?? before.displayOrder,
    customFrequencyLabel: edit.customFrequencyLabel !== undefined ? edit.customFrequencyLabel || null : sameCadence ? before.customFrequencyLabel : null,
    ...(edit.tieredPricing === undefined && sameTiming ? { tieredPricing: undefined } : {}),
  };
}
