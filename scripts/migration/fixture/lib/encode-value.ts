/** Turns one JS value into a pg parameter: undefined is null, plain objects become JSON text. */
export function encodeValue(value: unknown): unknown {
  if (value === undefined) return null;
  if (value === null || value instanceof Date || Array.isArray(value)) return value;
  if (typeof value === "object") return JSON.stringify(value);
  return value;
}
