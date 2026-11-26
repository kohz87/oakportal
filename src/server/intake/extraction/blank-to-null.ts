// Models often write "" for an unknown value. Empty strings become null, recursively, before the schema reads them.
export function blankToNull(value: unknown): unknown {
  if (typeof value === "string") return value.trim() === "" ? null : value;
  if (Array.isArray(value)) return value.map(blankToNull);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, blankToNull(child)]));
  }
  return value;
}
