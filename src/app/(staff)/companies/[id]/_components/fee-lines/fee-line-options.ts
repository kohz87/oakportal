import { BILLING_FREQUENCY_LABELS, POSTPAID_TRIGGER_LABELS, POSTPAID_TRIGGERS } from "@/server/billing/billing-constants";
import { TIERED_PRICING_MODE_LABELS } from "@/server/billing/tiered/tiered-pricing-types";

// Select options for the fee line form. Cadence and timing follow the fee template form.
export const FEE_FREQUENCY_OPTIONS = (["MONTHLY", "QUARTERLY", "SEMI_ANNUALLY", "ANNUALLY", "ONE_TIME"] as const).map((value) => ({
  value,
  label: BILLING_FREQUENCY_LABELS[value],
}));

export const FEE_TIMING_OPTIONS = [
  { value: "PREPAID", label: "In advance (prepaid, on the schedule)" },
  { value: "POSTPAID", label: "On completion (postpaid, on a filing)" },
];

export const FEE_TRIGGER_OPTIONS = [
  { value: "", label: "No filing trigger" },
  ...POSTPAID_TRIGGERS.map((value) => ({ value, label: POSTPAID_TRIGGER_LABELS[value] })),
];

export const FEE_TIER_MODE_OPTIONS = Object.entries(TIERED_PRICING_MODE_LABELS).map(([value, label]) => ({ value, label }));

// Tier rows on the form (the shared reader reads five).
export const FEE_TIER_ROWS = 5;
