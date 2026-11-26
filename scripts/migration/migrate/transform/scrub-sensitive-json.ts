import { ID_NUMBER_KEY } from "./nric-pattern";
import { maskNricShapes } from "./mask-nric-shapes";

// S6: JSON or text bound for AuditLog.after and extraction fields (OCR of ID cards) is scrubbed first. Keys that hold an
// ID number are dropped, and NRIC/FIN-shaped strings anywhere are masked. Other values pass through unchanged.
export function scrubSensitiveJson(value: unknown): unknown {
  if (typeof value === "string") return maskNricShapes(value);
  if (Array.isArray(value)) return value.map(scrubSensitiveJson);
  if (value !== null && typeof value === "object" && (value as object).constructor === Object) {
    const out: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
      if (!ID_NUMBER_KEY.test(key)) out[key] = scrubSensitiveJson(inner);
    }
    return out;
  }
  return value;
}
