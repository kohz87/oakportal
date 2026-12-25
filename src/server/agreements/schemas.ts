import { z } from "zod";
import { dayOf } from "./day-of";
import { parseTieredPricing } from "@/server/billing/tiered/parse-tiered-pricing";

const id = z.string().trim().min(1).max(64);

export const BILLING_FREQUENCY_VALUES = ["MONTHLY", "QUARTERLY", "SEMI_ANNUALLY", "ANNUALLY", "ONE_TIME", "CUSTOM"] as const;

export const agreementFeeLineSchema = z.object({
  id: id.optional(),
  companyId: id,
  description: z.string().trim().min(1, "Describe each fee.").max(500),
  amountCents: z.number().int("Amounts are whole cents.").min(0, "A fee cannot be negative.").max(1_000_000_000_00),
  currency: z.string().trim().toUpperCase().length(3).default("SGD"),
  billingFrequency: z.enum(BILLING_FREQUENCY_VALUES),
  customFrequencyLabel: z.string().trim().max(100).nullish().transform((value) => (value ? value : null)),
  billingStartDate: dayOf("billing start date").nullish().transform((value) => value ?? null),
  // Prepaid follows the schedule; postpaid bills when its trigger filing is Filed (tiers optional).
  billingTiming: z.enum(["PREPAID", "POSTPAID"]).default("PREPAID"),
  postpaidTrigger: z.string().trim().max(60).nullish().transform((value) => (value ? value : null)),
  tieredPricing: z
    .unknown()
    .nullish()
    .transform((value, ctx) => {
      if (value == null) return null;
      const pricing = parseTieredPricing(value);
      if (!pricing) ctx.addIssue({ code: "custom", message: "Check the price tiers." });
      return pricing;
    }),
  // Explicitly included at no charge: a zero amount is then intended.
  isIncluded: z.boolean().default(false),
  displayOrder: z.number().int().min(0).max(9999).default(0),
});

export const agreementItemSchema = z.object({
  id: id.optional(),
  serviceVariantId: id,
  entityCompanyIds: z.array(id).min(1, "Choose the companies this service covers.").max(20),
  startDate: dayOf("start date"),
  endDate: dayOf("end date").nullish().transform((value) => value ?? null),
  fieldValues: z.record(z.string().trim().min(1).max(100), z.string().max(2000)).default({}),
  displayOrder: z.number().int().min(0).max(200).default(0),
  // Empty on create: fee lines come from the variant's fee templates. Sent on update.
  feeLines: z.array(agreementFeeLineSchema).max(200).default([]),
});

// The editable part of a draft: everything except the primary company and the template.
export const agreementDraftBodySchema = z.object({
  relatedCompanyIds: z.array(id).max(20).default([]),
  agreementDate: dayOf("agreement date"),
  effectiveDate: dayOf("effective date").nullish().transform((value) => value ?? null),
  termMonths: z.number({ error: "Enter the term as a whole number of months, at least 1." }).int("Enter the term as a whole number of months, at least 1.").min(1, "Enter the term as a whole number of months, at least 1.").max(120, "The term is at most 120 months.").default(12),
  representativeOfficerIds: z.array(id).min(1, "Choose at least one authorised representative.").max(10),
  signerOfficerIds: z.array(id).min(1, "Choose at least one signer.").max(10),
  items: z.array(agreementItemSchema).min(1, "Add at least one service.").max(30),
});

export const createAgreementSchema = agreementDraftBodySchema.extend({
  primaryCompanyId: id,
  templateId: id,
});

export const updateAgreementDraftSchema = agreementDraftBodySchema.extend({
  agreementId: id,
});

export const agreementRefSchema = z.object({ agreementId: id });

// The reason is needed only for a hand activation with no completed signing, which the service checks.
export const activateAgreementSchema = agreementRefSchema.extend({
  reason: z.string().trim().max(1000, "Keep the reason within 1000 characters.").optional(),
});

export const terminateAgreementSchema = z.object({
  agreementId: id,
  reason: z.string().trim().min(3, "Give a reason (at least 3 characters).").max(300),
});

export type AgreementItemInput = z.output<typeof agreementItemSchema>;
export type AgreementFeeLineInput = z.output<typeof agreementFeeLineSchema>;
