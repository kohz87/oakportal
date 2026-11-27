import type { PrismaClient } from "@/generated/prisma/client";
import type { PurgeFk } from "./purge-types";

export interface PurgeMembers {
  scoped: string[];
  children: string[];
}

// Tables never treated as workspace data: the workspace row itself and the global identity table.
const NEVER_MEMBERS = new Set(["Workspace", "User"]);

// The tables whose rows belong to one workspace. Scoped tables have a workspaceId column. Child tables have none but hold a
// foreign key to a table that is already a member (RolePermission through Role), found by following relations until
// nothing new turns up.
export async function findPurgeMemberTables(db: PrismaClient, fks: PurgeFk[]): Promise<PurgeMembers> {
  const rows = await db.$queryRaw<{ t: string }[]>`
    SELECT c.relname::text AS t FROM pg_class c JOIN pg_attribute a ON a.attrelid = c.oid
    WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r' AND a.attname = 'workspaceId' AND a.attnum > 0 AND NOT a.attisdropped
    ORDER BY 1`;
  const scoped = rows.map((r) => r.t).filter((t) => !NEVER_MEMBERS.has(t));
  const known = new Set(scoped);
  const children: string[] = [];
  let grew = true;
  while (grew) {
    grew = false;
    for (const fk of fks) {
      if (known.has(fk.table) || NEVER_MEMBERS.has(fk.table) || !known.has(fk.refTable)) continue;
      known.add(fk.table);
      children.push(fk.table);
      grew = true;
    }
  }
  return { scoped, children: children.sort() };
}
