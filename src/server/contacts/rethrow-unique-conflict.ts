import { ConflictError } from "@/lib/errors";

// A concurrent write can pass a check-first lookup and hit a unique index instead (Prisma code P2002).
// Turns that into a ConflictError with the given message; any other error is rethrown unchanged.
export function rethrowUniqueConflict(err: unknown, message: string): never {
  if ((err as { code?: string } | null)?.code === "P2002") throw new ConflictError(message);
  throw err;
}
