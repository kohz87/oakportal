import type { PrismaClient } from "@/generated/prisma/client";
import { purgeQuote } from "./purge-quote";
import type { PurgeFk, PurgeUsers } from "./purge-types";

// Tables that hold only a person's own sign-in data. They go with the person and never keep a user alive.
export const PURGE_USER_OWNED = new Set(["Membership", "Session", "PasswordResetToken", "UserPasswordHistory"]);

// Which of the workspace's people may be deleted with it. A person stays when they belong to another workspace, or when any
// row outside this workspace still points at them (many of those links are Restrict, so deleting would fail or change another
// workspace's data). Decided before anything is deleted, from the rows that will remain.
export async function findPurgeUsers(db: PrismaClient, workspaceId: string, fks: PurgeFk[], scoped: ReadonlySet<string>): Promise<PurgeUsers> {
  const members = await db.$queryRaw<{ id: string }[]>`SELECT DISTINCT "userId" AS id FROM "Membership" WHERE "workspaceId" = ${workspaceId}`;
  const candidates = members.map((m) => m.id);
  if (candidates.length === 0) return { deleteIds: [], keptWithOtherMembership: 0, keptStillReferenced: 0 };
  const elsewhere = await db.$queryRawUnsafe<{ id: string }[]>(
    'SELECT DISTINCT "userId" AS id FROM "Membership" WHERE "userId" = ANY($1::text[]) AND "workspaceId" <> $2',
    candidates,
    workspaceId,
  );
  const keepOther = new Set(elsewhere.map((r) => r.id));
  const free = candidates.filter((id) => !keepOther.has(id));
  const referenced = new Set<string>();
  for (const fk of fks) {
    if (fk.refTable !== "User" || PURGE_USER_OWNED.has(fk.table) || fk.columns.length !== 1) continue;
    const column = purgeQuote(fk.columns[0].name);
    const outside = scoped.has(fk.table) ? ' AND "workspaceId" <> $2' : "";
    const sql = "SELECT DISTINCT " + column + " AS id FROM " + purgeQuote(fk.table) + " WHERE " + column + " = ANY($1::text[])" + outside;
    const rows = await db.$queryRawUnsafe<{ id: string }[]>(sql, ...(outside === "" ? [free] : [free, workspaceId]));
    for (const row of rows) referenced.add(row.id);
  }
  return {
    deleteIds: free.filter((id) => !referenced.has(id)),
    keptWithOtherMembership: keepOther.size,
    keptStillReferenced: free.filter((id) => referenced.has(id)).length,
  };
}
