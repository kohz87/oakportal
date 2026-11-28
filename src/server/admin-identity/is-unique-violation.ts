// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
// Prisma reports a unique constraint failure with code P2002.
export function isUniqueViolation(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: unknown }).code === "P2002";
}
