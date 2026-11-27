import { maskIdText } from "./mask-id-text";

// A copy of the JSON value with every NRIC/FIN-shaped string masked (see maskIdText). Keys, numbers, dates and everything
// else pass through. Use it where stored JSON is shown or sent; the stored value itself is never changed.
export function maskIdJson<T>(value: T): T {
  if (typeof value === "string") return maskIdText(value) as T;
  if (Array.isArray(value)) return value.map((item) => maskIdJson(item as unknown)) as T;
  if (value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value)) out[key] = maskIdJson(inner as unknown);
    return out as T;
  }
  return value;
}
