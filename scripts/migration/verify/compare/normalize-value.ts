import { stableJson } from "./stable-json";

const DECIMAL = /^-?\d+(\.\d+)?$/;

// One comparable text per value: instants by time, decimals without trailing zeros (12.50 is 12.5), JSON with sorted
// keys. null and undefined are the same empty value.
export function normalizeValue(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "invalid-date" : "time:" + String(value.getTime());
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "object" && (Array.isArray(value) || value.constructor === Object)) return "json:" + stableJson(value);
  const text = String(value);
  if (!DECIMAL.test(text)) return text;
  return text.includes(".") ? text.replace(/0+$/, "").replace(/\.$/, "") : text;
}
