import type { Prisma } from "@/generated/prisma/client";

// Typed JSON for a Json column on an agreement or item.
export function asJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}
