import { BILLING_FREQUENCY_LABELS } from "@/server/billing/billing-constants";
import type { BillingFrequency } from "@/generated/prisma/client";

// The cadence word on the Services tab (mockup: Annually). Other cadences keep the billing label.
export function cadenceLabel(frequency: string): string {
  if (frequency === "ANNUALLY") return "Annually";
  return BILLING_FREQUENCY_LABELS[frequency as BillingFrequency] ?? frequency;
}
