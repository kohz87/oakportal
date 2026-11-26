import type { ExchangeRate, ExchangeRateType } from "@/generated/prisma/client";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { rateSourceLabel } from "./rate-source-label";

// Plain strings only: Decimal and Date values do not cross into client components.
export type ExchangeRateDto = {
  id: string;
  sourceCurrency: string;
  targetCurrency: string;
  rate: string;
  inverseRate: string | null;
  rateDayKey: string;
  rateType: ExchangeRateType;
  sourceLabel: string;
  isManual: boolean;
  manualReason: string | null;
};

export function toRateDto(row: ExchangeRate): ExchangeRateDto {
  return {
    id: row.id,
    sourceCurrency: row.sourceCurrency,
    targetCurrency: row.targetCurrency,
    rate: row.rate.toFixed(8),
    inverseRate: row.inverseRate ? row.inverseRate.toFixed(8) : null,
    rateDayKey: storedDayKey(row.rateDate),
    rateType: row.rateType,
    sourceLabel: rateSourceLabel(row.rateType),
    isManual: row.rateType === "MANUAL_RATE",
    manualReason: row.manualReason,
  };
}
