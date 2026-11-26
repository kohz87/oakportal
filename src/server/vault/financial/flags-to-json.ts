import type { Prisma } from "@/generated/prisma/client";
import type { FinancialFlag } from "./financial-types";

// Totals findings as the Json column stores them (always a list, empty when everything agrees).
export function flagsToJson(flags: FinancialFlag[]): Prisma.InputJsonValue {
  return flags as unknown as Prisma.InputJsonValue;
}
