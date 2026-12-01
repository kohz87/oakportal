import { z } from "zod";
import { dateRangeMessage } from "@/lib/validation/date-range-message";
import { rateTextToScaled } from "./rate-text-to-scaled";

const isoCode = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .refine((value) => /^[A-Z]{3}$/.test(value), "Use a three-letter currency code such as USD.");

const manualCode = isoCode.refine((value) => value !== "SGD", "SGD is the home currency, so rates are entered against it.");

const dayKey = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date.")
  .refine((value) => !Number.isNaN(Date.parse(value + "T00:00:00Z")), "Use a real date.");

const RATE_PATTERN = /^\d{1,9}(\.\d{1,8})?$/;

// A rate is plain digits with up to eight decimals. The zero check only runs on text that has that shape: a failed
// pattern does not stop the checks after it, and converting "abc" would throw a plain error instead of a form message.
const rate = z
  .string()
  .trim()
  .regex(RATE_PATTERN, "Enter the rate as a number with up to eight decimals, such as 1.2700.")
  .refine((value) => !RATE_PATTERN.test(value) || rateTextToScaled(value) > BigInt(0), "The rate must be above zero.");

const reason = z.string().trim().max(500).nullable().optional();

export const listRatesSchema = z.object({
  /** Text in the search box: matches the currency code or the source name. */
  q: z.string().trim().max(100).optional(),
  /** "latest" lists only the newest rate of each currency. */
  view: z.enum(["all", "latest"]).optional(),
  currency: isoCode.optional(),
  source: z.enum(["ALL", "MANUAL", "MAS_DAILY", "MAS_MONTHLY"]).optional(),
  from: dayKey.optional(),
  to: dayKey.optional(),
}).refine((value) => !dateRangeMessage(value.from, value.to), { message: "The To date can't be before the From date.", path: ["to"] });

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
