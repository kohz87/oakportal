import type { Prisma } from "@/generated/prisma/client";

// Plain JSON for a Json column. Typed objects with null members need this so Prisma accepts them.
export function toJsonInput(value: unknown): Prisma.InputJsonObject {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonObject;
}
