import type { ExchangeRateType } from "@/generated/prisma/client";
import { rateSourceLabel } from "./rate-source-label";

const TYPES: readonly ExchangeRateType[] = ["MAS_DAILY_RATE", "MAS_MONTHLY_RATE", "MANUAL_RATE"];

// The rate types whose source name ("MAS daily", "Manual") contains the typed text, ignoring case.
export function rateTypesMatching(text: string): ExchangeRateType[] {
  const needle = text.trim().toLowerCase();
  if (!needle) return [];
  return TYPES.filter((type) => rateSourceLabel(type).toLowerCase().includes(needle));
}
