import { Prisma, type BillingFrequency, type BillingTiming } from "@/generated/prisma/client";
import { ValidationError } from "@/lib/errors";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { parseAmountCents } from "../parse-amount-cents";
import { tierIssuesToFieldErrors } from "../field-errors";
import { toJsonInput } from "../json-input";
import { tieredPricingErrors } from "../tiered/tiered-pricing-errors";
import type { TieredPricing } from "../tiered/tiered-pricing-types";

type FeeLineFields = {
  description: string;
  amount: string;
  currency: string;
  billingFrequency: BillingFrequency;
  customFrequencyLabel?: string | null;
  billingStartDate?: string | null;
  billingTiming: BillingTiming;
  postpaidTrigger?: string | null;
  tieredPricing?: TieredPricing | null;
  isIncluded?: boolean;
  displayOrder: number;
};

// The stored columns for a client service fee line.
export function toFeeLineData(input: FeeLineFields) {
  const pricing = input.tieredPricing ?? null;
  if (pricing) {
    const issues = tieredPricingErrors(pricing);
    if (issues.length > 0) throw new ValidationError("Check the tiers", tierIssuesToFieldErrors(issues));
  }
  return {
    description: input.description,
    amountCents: parseAmountCents(input.amount),
    currency: input.currency,
    billingFrequency: input.billingFrequency,
    customFrequencyLabel: input.customFrequencyLabel || null,
    billingStartDate: input.billingStartDate ? dayKeyToDbDate(input.billingStartDate) : null,
    billingTiming: input.billingTiming,
    postpaidTrigger: input.postpaidTrigger || null,
    tieredPricing: pricing ? toJsonInput(pricing) : Prisma.DbNull,
    isIncluded: input.isIncluded ?? false,
    displayOrder: input.displayOrder,
  };
}
