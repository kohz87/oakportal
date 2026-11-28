import type { Prisma } from "@/generated/prisma/client";
import { assertPlainJson } from "./assert-plain-json";

// The one place a value becomes a Prisma Json input. Checks it is plain data (strings, finite numbers, booleans, null,
// arrays, plain objects; a Date becomes its ISO text; undefined properties are dropped) and copies it, so a later change
// to the original cannot alter what is written. Throws TypeError for anything else.
export function toInputJson(value: unknown): Prisma.InputJsonValue {
  assertPlainJson(value, "$");
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}
