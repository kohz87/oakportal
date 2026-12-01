import { z } from "zod";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { isRealDayKey } from "@/lib/time/is-real-day-key";
import { dateRangeMessage } from "@/lib/validation/date-range-message";
import { BILLING_BULK_LIMIT } from "./billing-limits";
import { BILLING_STATUS_TABS, POSTPAID_TRIGGERS } from "./billing-constants";
import { timingRules } from "./timing-rules";

const dayKey = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a date as YYYY-MM-DD")
  .refine(isRealDayKey, "Enter a date that exists, as YYYY-MM-DD");
const amountText = z.string().trim().regex(/^\d{1,16}(\.\d{1,2})?$/, "Enter an amount such as 220.00");
const quantityText = z.string().trim().regex(/^\d{1,12}(\.\d{1,2})?$/, "Enter a quantity such as 12 or 12.50");
const id = z.string().min(1).max(64);
const reason = z.string().trim().min(3, "Give a reason of at least 3 characters").max(1000);
const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();

const frequency = z.enum(["MONTHLY", "QUARTERLY", "SEMI_ANNUALLY", "ANNUALLY", "ONE_TIME", "CUSTOM"]);
const timing = z.enum(["PREPAID", "POSTPAID"]);
const trigger = z.enum(POSTPAID_TRIGGERS);
const tier = z.object({
  upTo: z.string().trim().nullable(),
  flatAmount: z.string().trim(),
  unitAmount: z.string().trim(),
});
const tieredPricing = z
  .object({
    mode: z.enum(["VOLUME", "GRADUATED"]),
    unitLabel: z.string().trim().min(1).max(100),
    tiers: z.array(tier).min(1).max(20),
  })
  .nullable()
  .optional();

const feeTemplateFields = z.object({
  description: z.string().trim().min(1, "Describe the fee").max(500),
  defaultAmount: amountText.nullable().optional(),
  currency: z.string().trim().toUpperCase().length(3).default("SGD"),
  billingFrequency: frequency,
  customFrequencyLabel: optionalText(100),
  billingTiming: timing,
  postpaidTrigger: trigger.nullable().optional(),
  tieredPricing,
  displayOrder: z.number().int().min(0).max(9999).default(0),
});

export const createFeeTemplateSchema = feeTemplateFields.extend({ variantId: id }).superRefine(timingRules);
export const updateFeeTemplateSchema = feeTemplateFields.extend({ id }).superRefine(timingRules);

const feeLineFields = z.object({
  description: z.string().trim().min(1, "Describe the fee").max(500),
  amount: amountText,
  currency: z.string().trim().toUpperCase().length(3).default("SGD"),
  billingFrequency: frequency,
  customFrequencyLabel: optionalText(100),
  billingStartDate: dayKey.nullable().optional(),
  billingTiming: timing,
  postpaidTrigger: trigger.nullable().optional(),
  tieredPricing,
  isIncluded: z.boolean().default(false),
  displayOrder: z.number().int().min(0).max(9999).default(0),
});

export const createFeeLineSchema = feeLineFields.extend({ clientServiceId: id }).superRefine(timingRules);
export const updateFeeLineSchema = feeLineFields.extend({ id }).superRefine(timingRules);
export const removeFeeLineSchema = z.object({ id, reason });

export const markBilledSchema = z.object({
  ids: z.array(id).min(1, "Select at least one occurrence").max(BILLING_BULK_LIMIT),
  billedDate: dayKey,
  externalReference: optionalText(200),
});
export const setBillingDispositionSchema = z.discriminatedUnion("disposition", [
  z.object({ clientServiceId: id, disposition: z.literal("NOT_REQUIRED"), reason }),
  z.object({ clientServiceId: id, disposition: z.literal("REVIEW_AGAIN") }),
]);
export const waiveOccurrenceSchema = z.object({ id, reason });
// A deferred date must be in the future: today and earlier days are refused (checked against today in Singapore).
const futureDayKey = dayKey.refine((day) => day > singaporeDayKey(new Date()), "Choose a date after today.");
export const deferOccurrenceSchema = z.object({ id, date: futureDayKey, reason });
export const reopenOccurrenceSchema = z.object({ id });
export const enterQuantitySchema = z.object({ id, quantity: quantityText });

export const billingFilterSchema = z.object({
  tab: z.enum(BILLING_STATUS_TABS).default("open"),
  q: z.string().trim().max(200).optional(),
  companyId: z.string().trim().max(64).optional(),
  // Expected-date range (inclusive) and service family name.
  from: dayKey.optional(),
  to: dayKey.optional(),
  family: z.string().trim().max(200).optional(),
}).refine((value) => !dateRangeMessage(value.from, value.to), { message: "The To date can't be before the From date.", path: ["to"] });

export const generateBillingSchema = z
  .object({ from: dayKey, to: dayKey })
  .refine((value) => !dateRangeMessage(value.from, value.to), { message: "The To date can't be before the From date.", path: ["to"] });
