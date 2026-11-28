import type { Prisma } from "@/generated/prisma/client";
import { toInputJsonObject } from "@/lib/db/to-input-json-object";

// Json input for a settings object (never null).
export function jsonObject(value: object): Prisma.InputJsonObject {
  return toInputJsonObject(value);
}
