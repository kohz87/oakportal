import type { PrismaClient } from "@/generated/prisma/client";
import { acquireInstallImportLock } from "@/server/migration-import/lock/acquire-install-import-lock";
import { buildMigrationContext } from "../../migrate/context/build-migration-context";
import { RESTORE_PLANS } from "./restore-dropped-plans";
import { restoreDroppedFind } from "./restore-dropped-find";
import { restoreDroppedPlace } from "./restore-dropped-place";
import { restoreDroppedWrite } from "./restore-dropped-write";
import type { RestoreFound, RestoreInput, RestoreReport } from "./restore-dropped-types";

// Adds the questions linked to a list, and the notes on a contact, that the first Oakcloud import skipped because the list
// or the contact was copied after them. The backup is the same file the import read. It only adds rows: nothing that is
// already in Oakportal is changed, a question whose key is in use is left alone, and a second run adds nothing.
// A preview (dryRun) reads and counts only. The install-wide import lock is held, which stops an import started from Setup; the command-line import does not take it, so do not run one at the same time.
export async function restoreDroppedRun(db: PrismaClient, input: RestoreInput): Promise<RestoreReport> {
  const workspace = await db.workspace.findUnique({ where: { slug: input.workspaceSlug }, select: { id: true, slug: true } });
  if (workspace === null) throw new Error("No workspace has that slug.");
  const lock = await acquireInstallImportLock();
  if (lock === null) throw new Error("An Oakcloud import or preview is running. Wait for it to finish, then try again.");
  try {
    // The workspace id is the Oakcloud tenant id (the import keeps it), so it also names the tenant in the backup.
    const ctx = buildMigrationContext({ source: input.source, files: null, target: db, workspaceId: workspace.id, sourceTenantId: workspace.id, dryRun: input.dryRun });
    const found: RestoreFound[] = [];
    for (const plan of RESTORE_PLANS) {
      const first = await restoreDroppedFind(ctx, plan);
      const one: RestoreFound = { ...first, orders: [] };
      if (plan.spec.target === "FormField") {
        // Questions are placed by their neighbours, not by the backup's numbers, and checked as the builder checks a move.
        const placed = await restoreDroppedPlace(ctx, plan.spec, first.rows);
        Object.assign(one.report, { placed: placed.placed, refused: placed.refused, checkOrder: placed.checkOrder, renamed: placed.renamed, restore: placed.rows.length, required: placed.placed.filter((p) => p.required).length });
        one.rows = placed.rows;
        one.orders = placed.orders;
      }
      one.report.ids = one.rows.map((r) => String(r.data.id));
      // Counted from the rows that will be written, after any question was refused.
      one.report.onDeleted = one.rows.filter((r) => r.onDeleted).length;
      found.push(one);
    }
    const total = found.reduce((sum, f) => sum + f.rows.length, 0);
    const base = { workspaceSlug: workspace.slug, workspaceId: workspace.id, dryRun: input.dryRun, tables: found.map((f) => f.report) };
    if (input.dryRun) return { ...base, audit: "dry-run" };
    if (total === 0) return { ...base, audit: "nothing-to-add" };
    await restoreDroppedWrite(db, ctx, workspace.slug, found);
    return { ...base, audit: "written" };
  } finally {
    await lock.release();
  }
}
