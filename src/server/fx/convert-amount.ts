import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { convertCentsByInverse } from "./convert-cents-by-inverse";
import { convertCentsByRate } from "./convert-cents-by-rate";
import { DEFAULT_RATE_PREFERENCE } from "./rate-preference";
import { convertAmountSchema } from "./schemas";
import { lookupRateToSgd } from "./lookup-rate-to-sgd";
import { inverseRateScaled } from "./inverse-rate-scaled";
import { scaledToRateText } from "./scaled-to-rate-text";

export type ConversionLeg = { from: string; to: string; rate: string; rateDayKey: string; rateType: string };
export type ConvertedAmount = { amountCents: string; currency: string; legs: ConversionLeg[] };

// Converts integer cents from one currency to another through SGD, using the default rate preference.
// Each leg that uses a stored rate is listed so the result can show its working.
export async function convertAmount(ctx: Ctx, input: unknown): Promise<ConvertedAmount> {
  const data = parseOrThrow(convertAmountSchema, input);
  await requirePermission(ctx, "fx", "read");
  const amount = BigInt(data.amountCents);
  const from = data.currency;
  const to = data.targetCurrency;
  if (from === to) return { amountCents: amount.toString(), currency: to, legs: [] };

  const legs: ConversionLeg[] = [];
  let sgdCents = amount;
  if (from !== "SGD") {
    const rate = await lookupRateToSgd(ctx, from, data.dayKey, DEFAULT_RATE_PREFERENCE);
    sgdCents = convertCentsByRate(amount, rate.rateScaled);
    legs.push({ from, to: "SGD", rate: scaledToRateText(rate.rateScaled), rateDayKey: rate.rateDayKey, rateType: rate.rateType });
  }
  let result = sgdCents;
  if (to !== "SGD") {
    const rate = await lookupRateToSgd(ctx, to, data.dayKey, DEFAULT_RATE_PREFERENCE);
    result = convertCentsByInverse(sgdCents, rate.rateScaled);
    legs.push({
      from: "SGD",
      to,
      rate: scaledToRateText(inverseRateScaled(rate.rateScaled)),
      rateDayKey: rate.rateDayKey,
      rateType: rate.rateType,
    });
  }
  return { amountCents: result.toString(), currency: to, legs };
}
