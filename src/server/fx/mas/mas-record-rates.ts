import type { ExchangeRateType } from "@/generated/prisma/client";
import { divideRoundHalfUp } from "../divide-round-half-up";
import { rateTextToScaled } from "../rate-text-to-scaled";
import { RATE_SCALE } from "../rate-scale";
import { MAS_CURRENCY_FIELDS } from "./mas-currency-map";
import type { ParsedMasRate } from "./mas-rate-types";

type MasRecord = Readonly<Record<string, string | undefined>>;

// Turns one MAS record (one period) into rates. Fields that are missing or not plain numbers are skipped,
// so one odd field does not drop the whole period.
export function masRecordRates(
  record: MasRecord,
  rateDayKey: string,
  rateType: Extract<ExchangeRateType, "MAS_DAILY_RATE" | "MAS_MONTHLY_RATE">,
): ParsedMasRate[] {
  const isPreliminary = record.preliminary === "1";
  const rates: ParsedMasRate[] = [];
  for (const [field, spec] of Object.entries(MAS_CURRENCY_FIELDS)) {
    const text = record[field];
    if (text === undefined) continue;
    let quoted: bigint;
    try {
      quoted = rateTextToScaled(text);
    } catch {
      continue;
    }
    if (quoted <= BigInt(0)) continue;
    const perUnit = divideRoundHalfUp(quoted, BigInt(spec.divisor));
    if (perUnit <= BigInt(0) || perUnit > RATE_SCALE * BigInt(1000000)) continue;
    rates.push({ sourceCurrency: spec.currency, rateDayKey, rateType, rateScaled: perUnit, isPreliminary });
  }
  return rates;
}
