import type { Prisma } from "@/generated/prisma/client";
import { toInputJson } from "./to-input-json";

// Json input for a column that holds an object (never an array or null). Same checks as toInputJson.
export function toInputJsonObject(value: object): Prisma.InputJsonObject {
  if (Array.isArray(value)) throw new TypeError("Expected a JSON object, got an array");
  return toInputJson(value) as Prisma.InputJsonObject;
}
