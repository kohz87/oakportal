// Recursively makes a value plain: BigInt and Decimal become strings, Date stays a Date.
export function convertValue(value: unknown): unknown {
  if (typeof value === "bigint") return value.toString();
  if (value === null || typeof value !== "object" || value instanceof Date) return value;
  if (Array.isArray(value)) return value.map(convertValue);
  const withJson = value as { toJSON?: () => unknown };
  // Prisma Decimal serialises to a string through toJSON.
  if (typeof withJson.toJSON === "function") return withJson.toJSON();
  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) out[key] = convertValue(item);
  return out;
}
