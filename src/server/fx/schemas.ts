import { z } from "zod";
import { rateTextToScaled } from "./rate-text-to-scaled";

const isoCode = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .refine((value) => /^[A-Z]{3}$/.test(value), "Use a three-letter currency code such as USD");

const manualCode = isoCode.refine((value) => value !== "SGD", "SGD is the home currency, so rates are entered against it");

const dayKey = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date")
  .refine((value) => !Number.isNaN(Date.parse(value + "T00:00:00Z")), "Use a real date");

const rate = z
  .string()
  .trim()
  .regex(/^\d{1,9}(\.\d{1,8})?$/, "Enter the rate with up to eight decimals, such as 1.2700")
  .refine((value) => rateTextToScaled(value) > BigInt(0), "The rate must be above zero");

const reason = z.string().trim().max(500).nullable().optional();

export const listRatesSchema = z.object({
  currency: isoCode.optional(),
  source: z.enum(["ALL", "MANUAL", "MAS_DAILY", "MAS_MONTHLY"]).optional(),
  from: dayKey.optional(),
  to: dayKey.optional(),
});

export const createManualRateSchema = z.object({
  sourceCurrency: manualCode,
  rate,
  rateDate: dayKey,
  reason,
});

export const updateManualRateSchema = z.object({
  rateId: z.string().min(1),
  rate: rate.optional(),
  rateDate: dayKey.optional(),
  reason,
});

export const deleteManualRateSchema = z.object({ rateId: z.string().min(1) });

export const convertAmountSchema = z.object({
  amountCents: z.number().int(),
  currency: isoCode,
  targetCurrency: isoCode.default("SGD"),
  dayKey,
});

export const syncMasSchema = z.object({ kind: z.enum(["MAS_DAILY", "MAS_MONTHLY"]) });
