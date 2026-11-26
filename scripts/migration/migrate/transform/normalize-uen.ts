// Oakportal keys a company by its UEN with spaces and dashes removed and upper case, so the import does the same.
export function normalizeUen(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const cleaned = String(value).replace(/[\s-]+/g, "").toUpperCase();
  return cleaned === "" ? null : cleaned;
}
