import { isRecord } from "./is-record";

// Adds workspaceId as a top-level filter. Prisma's unique where rejects AND, so spread is used.
// A caller's own workspaceId is overwritten, which can only narrow the result.
export function scopeWhere(where: unknown, workspaceId: string): Record<string, unknown> {
  return { ...(isRecord(where) ? where : {}), workspaceId };
}
