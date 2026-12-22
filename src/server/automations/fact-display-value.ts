import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";

// One fact as the text shown on the run detail: masked text, plain numbers and yes/no, lists joined, and "No answer" for an empty one.
export function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "No answer";
  if (typeof value === "string") return maskIdText(value);
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map((item) => displayValue(item)).join(", ");
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.value === "string") return maskIdText(record.value);
    if (typeof record.time === "string") return record.time;
    return "Answered";
  }
  return "Answered";
}
