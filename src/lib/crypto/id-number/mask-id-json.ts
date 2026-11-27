import { isIdNumberKey } from "./is-id-number-key";
import { maskIdText } from "./mask-id-text";
import { maskIdValue } from "./mask-id-value";

// A copy of the JSON value with every ID number masked: NRIC/FIN-shaped strings anywhere (see maskIdText), and every string or
// number under a key that names an ID number (see isIdNumberKey), whatever its shape (a passport number under identificationNumber).
// Keys, dates and everything else pass through. Use it where stored JSON is shown or sent; the stored value itself is never changed.
export function maskIdJson<T>(value: T, underIdKey = false): T {
  if (typeof value === "string") return (underIdKey ? maskIdValue(maskIdText(value)) : maskIdText(value)) as T;
  if (typeof value === "number" && underIdKey) return maskIdValue(String(value)) as T;
  if (Array.isArray(value)) return value.map((item) => maskIdJson(item as unknown, underIdKey)) as T;
  if (value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value)) out[key] = maskIdJson(inner as unknown, underIdKey || isIdNumberKey(key));
    return out as T;
  }
  return value;
}
