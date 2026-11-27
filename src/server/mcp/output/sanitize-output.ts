import { isIdNumberKey } from "@/lib/crypto/id-number/is-id-number-key";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { maskTail } from "./mask-tail";

// Secret columns never leave the server.
const DROPPED_KEY = /encrypted|hash|secret|password|token/i;
// ID numbers (any key that names one, see isIdNumberKey, whatever the value's shape) and GST registration numbers: only the last four characters may leave the server. UENs are public registry data and are not masked.
const MASKED_KEY = /^(gstRegistrationNumber|idNumber)$/i;

// Makes a service result plain JSON: drops secret columns, masks ID numbers (by key, and any NRIC/FIN-shaped text as S••••567A), and turns BigInt, Date and
// Decimal-like values into text.
export function sanitizeOutput(value: unknown, key = ""): unknown {
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "string") return MASKED_KEY.test(key) || isIdNumberKey(key) ? maskTail(value) : maskIdText(value);
  if (value === null || typeof value !== "object") return value;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map((item) => sanitizeOutput(item, key));
  const withJson = value as { toJSON?: () => unknown };
  if (typeof withJson.toJSON === "function") return sanitizeOutput(withJson.toJSON(), key);
  const out: Record<string, unknown> = {};
  for (const [name, inner] of Object.entries(value)) {
    if (DROPPED_KEY.test(name)) continue;
    out[name] = sanitizeOutput(inner, name);
  }
  return out;
}
