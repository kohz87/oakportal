import { BILLING_FREQUENCY_LABELS } from "@/server/billing/billing-constants";
import { FEE_FREQUENCY_OPTIONS } from "./fee-line-options";

// The cadences a fee form offers. Custom has no interval to bill on, so it is only there for a fee that already has it: without it the browser would choose
// the first one in the list, Monthly.
export function feeFrequencyOptions(fee?: { billingFrequency: string; customFrequencyLabel: string | null }) {
  if (fee?.billingFrequency !== "CUSTOM") return FEE_FREQUENCY_OPTIONS;
  const label = BILLING_FREQUENCY_LABELS.CUSTOM + (fee.customFrequencyLabel ? " (" + fee.customFrequencyLabel + ")" : "");
  return [...FEE_FREQUENCY_OPTIONS, { value: "CUSTOM", label }];
}
