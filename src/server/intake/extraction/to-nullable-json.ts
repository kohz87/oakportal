import { Prisma } from "@/generated/prisma/client";

// Json columns that allow null need Prisma.JsonNull to store a null value.
export function toNullableJson(value: unknown): Prisma.InputJsonValue | typeof Prisma.JsonNull {
  return value === null || value === undefined ? Prisma.JsonNull : (value as Prisma.InputJsonValue);
}
