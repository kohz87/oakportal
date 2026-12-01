// The "status" text inside an audit entry's before or after snapshot, or null when it has none.
export function statusInJson(json: unknown): string | null {
  if (typeof json !== "object" || json === null) return null;
  const value = (json as Record<string, unknown>).status;
  return typeof value === "string" ? value : null;
}
