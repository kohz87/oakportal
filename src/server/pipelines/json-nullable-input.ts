import { Prisma } from "@/generated/prisma/client";

// Json input for a nullable Json column: null is stored as a database NULL.
export function jsonNullableInput(value: unknown): Prisma.InputJsonValue | typeof Prisma.DbNull {
  if (value === null || value === undefined) return Prisma.DbNull;
  return value as Prisma.InputJsonValue;
}
