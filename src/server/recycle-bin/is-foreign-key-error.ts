// True for a database foreign-key failure (Prisma code P2003): another row still points at the record.
export function isForeignKeyError(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && (err as { code: unknown }).code === "P2003";
}
