// A short string code on a thrown value (for example a Prisma or Node error code), if it has one.
export function errorCodeOf(err: unknown): string | undefined {
  const code = typeof err === "object" && err !== null ? (err as { code?: unknown }).code : undefined;
  return typeof code === "string" ? code.slice(0, 40) : undefined;
}
