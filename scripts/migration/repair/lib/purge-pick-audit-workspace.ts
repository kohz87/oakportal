import type { PrismaClient } from "@/generated/prisma/client";

// Where the audit entry goes: the workspace named on the command line, else the one the import was started in, else the oldest
// other active workspace. The purged workspace cannot hold its own record, and there is no platform-level audit. Null when
// there is no other workspace at all.
export async function purgePickAuditWorkspace(db: PrismaClient, purgedId: string, chosenId: string | null, startedInId: string | null): Promise<string | null> {
  for (const id of [chosenId, startedInId]) {
    if (id === null || id === purgedId) continue;
    if ((await db.workspace.findUnique({ where: { id }, select: { id: true } })) !== null) return id;
  }
  if (chosenId !== null) throw new Error("The workspace chosen for the audit entry does not exist, or is the one being purged.");
  const other = await db.workspace.findFirst({ where: { id: { not: purgedId }, status: "ACTIVE" }, orderBy: { createdAt: "asc" }, select: { id: true } });
  return other?.id ?? null;
}
