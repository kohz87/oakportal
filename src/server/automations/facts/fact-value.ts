import { isIdNumberKey } from "@/lib/crypto/id-number/is-id-number-key";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { maskIdValue } from "@/lib/crypto/id-number/mask-id-value";

// One stored answer as a condition fact. An ID number is taken as its mask only (the encrypted half is never read): a field known to hold
// one is masked whatever its shape, and other text is scanned for ID numbers. Image and file data (a drawn signature) is only "Provided",
// so no binary text reaches a run. A choice with Other text or nested picks keeps its shape (rules compare its value), and each cell of
// a row in a list is read the same way. Any other shape becomes null. Used for the run's facts (saved on the run) and for matching.
export function factValue(value: unknown, isIdNumber = false, inList = false): unknown {
  if (Array.isArray(value)) return value.map((slot) => factValue(slot, isIdNumber, true));
  if (typeof value === "string") {
    if (value.trimStart().startsWith("data:")) return "Provided";
    return isIdNumber ? maskIdValue(value) : maskIdText(value);
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if ("encrypted" in record || "masked" in record) return typeof record.masked === "string" ? record.masked : null;
    if (typeof record.time === "string" && typeof record.timezone === "string") return { time: record.time, timezone: record.timezone };
    if (typeof record.value === "string" && Object.keys(record).every((key) => ["value", "detailText", "children"].includes(key))) {
      return {
        value: factValue(record.value, isIdNumber),
        ...(typeof record.detailText === "string" ? { detailText: maskIdText(record.detailText) } : {}),
        ...(Array.isArray(record.children) ? { children: factValue(record.children, isIdNumber) } : {}),
      };
    }
    if (!inList) return null;
    return Object.fromEntries(Object.entries(record).map(([key, cell]) => [key, factValue(cell, isIdNumber || isIdNumberKey(key))]));
  }
  if (isIdNumber && typeof value === "number") return maskIdValue(String(value));
  return value ?? null;
}
