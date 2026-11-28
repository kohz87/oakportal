import type { Prisma } from "@/generated/prisma/client";
import { toInputJson } from "@/lib/db/to-input-json";
import type { FinancialFlag } from "./financial-types";

// Totals findings as the Json column stores them (always a list, empty when everything agrees).
export function flagsToJson(flags: FinancialFlag[]): Prisma.InputJsonValue {
  return toInputJson(flags);
}
