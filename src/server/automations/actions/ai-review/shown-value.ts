import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { maskIdValue } from "@/lib/crypto/id-number/mask-id-value";

// One stored value as text (or a list of texts). Null when there is nothing to show or the shape is not known.
export function shownValue(isIdNumber: boolean, value: unknown): string | string[] | null {
  if (Array.isArray(value)) {
    const items = value.flatMap((slot) => {
      const one = shownValue(isIdNumber, slot);
      return typeof one === "string" ? [one] : [];
    });
    return items.length > 0 ? items : null;
  }
  if (value === null || value === undefined) return null;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed === "") return null;
    // Image or file data (a drawn signature) is never text for the model.
    if (trimmed.startsWith("data:")) return "Provided";
    return isIdNumber ? maskIdValue(trimmed) : maskIdText(trimmed);
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.masked === "string") return record.masked;
    if (typeof record.time === "string" && typeof record.timezone === "string") return maskIdText(record.time + " " + record.timezone);
    if (record.signed === true || record.provided === true) return "Provided";
  }
  return null;
}
