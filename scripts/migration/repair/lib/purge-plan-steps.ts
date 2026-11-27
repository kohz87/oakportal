import type { PrismaClient } from "@/generated/prisma/client";
import { buildPurgeWhere } from "./purge-build-where";
import { purgeClearableColumn } from "./purge-clearable-column";
import { findPurgeMemberTables } from "./purge-find-member-tables";
import { orderPurgeTables } from "./purge-order-tables";
import { readPurgeForeignKeys } from "./purge-read-foreign-keys";
import type { PurgeFk, PurgeStep } from "./purge-types";

export interface PurgePlan {
  steps: PurgeStep[];
  fks: PurgeFk[];
  scoped: Set<string>;
}

// The ordered SQL for removing one workspace: first the links that point in circles are cleared, then every table of the
// workspace is deleted children first, and the workspace row goes last. Computed from the schema each time, so a new table
// is covered without editing this tool. Dry run and real run use this same list.
export async function planPurgeSteps(db: PrismaClient): Promise<PurgePlan> {
  const fks = await readPurgeForeignKeys(db);
  const members = await findPurgeMemberTables(db, fks);
  const scoped = new Set(members.scoped);
  const all = [...members.scoped, ...members.children];
  const { order, breaks } = orderPurgeTables(all, fks);
  const steps: PurgeStep[] = [];
  for (const fk of breaks) {
    const column = purgeClearableColumn(fk);
    if (column === null) continue;
    const where = buildPurgeWhere(fk.table, "t", scoped, fks) + ' AND t."' + column + '" IS NOT NULL';
    steps.push({ kind: "clear", table: fk.table, column, where, param: "workspace" });
  }
  for (const table of order) steps.push({ kind: "delete", table, where: buildPurgeWhere(table, "t", scoped, fks), param: "workspace" });
  steps.push({ kind: "delete", table: "Workspace", where: 't."id" = $1', param: "workspace" });
  return { steps, fks, scoped };
}
