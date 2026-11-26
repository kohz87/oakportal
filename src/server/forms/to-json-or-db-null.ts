import { Prisma } from "@/generated/prisma/client";
import { toInputJson } from "./to-input-json";

// Nullable Json columns need the Prisma sentinel for SQL NULL; a plain null is refused by Prisma.
export function toJsonOrDbNull(value: unknown): Prisma.InputJsonValue | typeof Prisma.DbNull {
  if (value === null || value === undefined) return Prisma.DbNull;
  return toInputJson(value);
}
