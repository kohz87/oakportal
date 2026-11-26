import type { Prisma } from "@/generated/prisma/client";
import { convertValue } from "./convert-value";

// Converts a value for an audit before/after column (Json). Same rules as toPlain.
export function auditJson(value: unknown): Prisma.InputJsonValue {
  return convertValue(value) as Prisma.InputJsonValue;
}
