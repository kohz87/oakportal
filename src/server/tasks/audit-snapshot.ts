// Plain values for audit before/after: dates become ISO strings, undefined keys are dropped.
export function auditSnapshot(row: Record<string, unknown>, keys: readonly string[]): Record<string, string | number | boolean | null> {
  const out: Record<string, string | number | boolean | null> = {};
  for (const key of keys) {
    const value = row[key];
    if (value === undefined) continue;
    if (value instanceof Date) out[key] = value.toISOString();
    else if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") out[key] = value;
    else out[key] = String(value);
  }
  return out;
}
