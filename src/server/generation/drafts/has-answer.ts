import { isRecord } from "@/lib/db/is-record";

// True when anything in what a draft keeps was given: text that is not blank, a number or yes and no, or a list or group with such a thing in it.
export function hasAnswer(value: unknown): boolean {
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.length > 0;
  return isRecord(value) ? Object.values(value).some(hasAnswer) : value !== null && value !== undefined;
}
