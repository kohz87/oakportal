import type { Prisma } from "@/generated/prisma/client";

// Turns a plain value into the Json input type. Only plain data (no Dates, undefined or class instances) goes in.
export function toInputJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}
