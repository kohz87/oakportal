import { Prisma, type BillingFrequency, type BillingTiming } from "@/generated/prisma/client";
import { ValidationError } from "@/lib/errors";
import { parseAmountCents } from "../parse-amount-cents";
import { tierIssuesToFieldErrors } from "../field-errors";
import { toJsonInput } from "../json-input";
import { tieredPricingErrors } from "../tiered/tiered-pricing-errors";
import type { TieredPricing } from "../tiered/tiered-pricing-types";

type TemplateFields = {
  description: string;
  defaultAmount?: string | null;
  currency: string;
  billingFrequency: BillingFrequency;
  customFrequencyLabel?: string | null;
  billingTiming: BillingTiming;
  postpaidTrigger?: string | null;
  tieredPricing?: TieredPricing | null;
  displayOrder: number;
};

// The stored columns for a fee template. A tier table is checked here so a bad one never reaches the database.
export function toFeeTemplateData(input: TemplateFields) {
  const pricing = input.tieredPricing ?? null;
  if (pricing) {
    const issues = tieredPricingErrors(pricing);
    if (issues.length > 0) throw new ValidationError("Check the tiers", tierIssuesToFieldErrors(issues));
  }
  return {
    description: input.description,
    defaultAmountCents: input.defaultAmount ? parseAmountCents(input.defaultAmount) : null,
    currency: input.currency,
    billingFrequency: input.billingFrequency,
    customFrequencyLabel: input.customFrequencyLabel || null,
    billingTiming: input.billingTiming,
    postpaidTrigger: input.postpaidTrigger || null,
    tieredPricing: pricing ? toJsonInput(pricing) : Prisma.DbNull,
    displayOrder: input.displayOrder,
  };
}
