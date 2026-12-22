import type { MigrationContext } from "../../migrate/context/types";
import { cachedColumns } from "../../migrate/engine/cached-columns";
import { delegateFor } from "../../migrate/engine/delegate-for";
import { prepareRow } from "../../migrate/engine/prepare-row";
import { readSourceRows } from "../../migrate/engine/read-source-rows";
import type { RestorePlan } from "./restore-dropped-plans";
import type { RestoreRow, RestoreTableReport } from "./restore-dropped-types";

// Reads one table of the backup and sorts its rows of the lost kind: add, already there, key in use, or cannot be added.
// Writes nothing, and never looks at a row that belongs to another workspace of the backup.
export async function restoreDroppedFind(ctx: MigrationContext, plan: RestorePlan): Promise<{ report: RestoreTableReport; rows: RestoreRow[] }> {
  const { spec } = plan;
  const report: RestoreTableReport = { table: spec.target, considered: 0, restore: 0, alreadyThere: 0, keyInUse: 0, cannot: {}, required: 0, ids: [], missingParent: 0, placed: [], refused: [], checkOrder: [], onDeleted: 0, skipped: [], renamed: [] };
  // Only questions are named one by one; a note that cannot be added stays a count.
  const skipped = (formId: unknown, key: unknown, why: string) => {
    if (spec.target === "FormField") report.skipped.push({ formId: String(formId), key: String(key), why });
  };
  const rows: RestoreRow[] = [];
  const cols = await cachedColumns(ctx, spec.target);
  const own = delegateFor(ctx, spec.target);
  const parents = delegateFor(ctx, plan.parent.model);
  const usedKeys = new Set<string>();
  // Ids of this workspace's own forms (or contacts) in the backup, to tell a lost parent from another workspace's row.
  const ownParents = new Set((await readSourceRows(ctx.source, plan.parent.spec, ctx.sourceTenantId)).map((r) => String(r.id)));
  for (const row of (await readSourceRows(ctx.source, spec, ctx.sourceTenantId)).filter(plan.wanted)) {
    const parentId = row[plan.parent.field];
    const parent = parentId === null || parentId === undefined ? null : await parents.findFirst({ where: { id: String(parentId), workspaceId: ctx.workspaceId }, select: { id: true, deletedAt: true } });
    if (parent === null) {
      if (ownParents.has(String(parentId))) report.missingParent += 1;
      continue;
    }
    report.considered += 1;
    if (row.id !== null && row.id !== undefined && (await own.findFirst({ where: { id: String(row.id) }, select: { id: true } })) !== null) {
      report.alreadyThere += 1;
      continue;
    }
    const prepared = await prepareRow(ctx, spec, row, cols);
    if (prepared.skip) {
      // A failed conversion's message may quote the value (a note's text), so it is cut before anything prints it.
      const why = prepared.reason.replace(/^(a field could not be converted).*$/s, "$1");
      report.cannot[why] = (report.cannot[why] ?? 0) + 1;
      skipped(parentId, row.key, why);
      continue;
    }
    if (plan.keyFields !== null) {
      const where = Object.fromEntries(plan.keyFields.map((f) => [f, prepared.data[f]]));
      const text = JSON.stringify(where);
      if (usedKeys.has(text) || (await own.findFirst({ where, select: { id: true } })) !== null) {
        report.keyInUse += 1;
        skipped(parentId, row.key, "the form already has a question with that key");
        continue;
      }
      usedKeys.add(text);
    }
    if (prepared.data.isRequired === true) report.required += 1;
    report.restore += 1;
    rows.push({ data: prepared.data, onDeleted: (parent as { deletedAt: Date | null }).deletedAt !== null });
  }
  return { report, rows };
}
