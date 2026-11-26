import type { Prisma } from "@/generated/prisma/client";

// Json input for a settings object (never null).
export function jsonObject(value: object): Prisma.InputJsonObject {
  return value as unknown as Prisma.InputJsonObject;
}
