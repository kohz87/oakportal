import type { BillingFrequency, BillingTiming, ServiceCadence } from "@/generated/prisma/client";
import type { TieredPricing } from "@/server/billing/tiered/tiered-pricing-types";

export type PlaceholderRef = { key: string; label?: string; required?: boolean };

// A fee template copied into a draft. amountCents is null when the amount is set per engagement.
export type VariantFeeTemplate = {
  description: string;
  defaultAmountCents: bigint | null;
  currency: string;
  billingFrequency: BillingFrequency;
  customFrequencyLabel: string | null;
  billingTiming: BillingTiming;
  postpaidTrigger: string | null;
  tieredPricing: TieredPricing | null;
  displayOrder: number;
};

// Everything an agreement item pins from the catalog when it is added or its wording is refreshed.
export type VariantSnapshot = {
  variantId: string;
  variantVersion: number;
  familyName: string;
  variantName: string;
  serviceCadence: ServiceCadence;
  customCadenceLabel: string | null;
  partialId: string;
  partialVersion: number;
  partialContent: string;
  placeholders: PlaceholderRef[];
  feeTemplates: VariantFeeTemplate[];
};
