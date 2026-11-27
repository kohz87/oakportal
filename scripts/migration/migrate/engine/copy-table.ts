import type { MigrationContext, TableCounts } from "../context/types";
import { applyLateLinks } from "./apply-late-links";
import { cachedColumns } from "./cached-columns";
import { describeWriteError } from "./describe-write-error";
import { errorCode } from "./error-code";
import { noteBinned } from "./note-binned";
import { noteUnmapped } from "./note-unmapped";
import { rememberCopied } from "./remember-copied";
import { readSourceRows } from "./read-source-rows";
import { delegateFor } from "./delegate-for";
import { prepareRow } from "./prepare-row";
import { writeTargetRow } from "./write-target-row";
import { claimUnique, findDuplicate } from "./check-unique";
import type { TableSpec } from "./types";

// Copies one Oakcloud table into its Oakportal model. Each row is written, or skipped with a reason.
// Only per-row failures are caught; a bad table definition throws so the run stops with a clear message.
export async function copyTable(ctx: MigrationContext, module: string, spec: TableSpec): Promise<TableCounts> {
  const cols = await cachedColumns(ctx, spec.target);
  if (cols.size === 0) throw new Error(`Oakportal table ${spec.target} was not found; run the migrations first`);
  const delegate = delegateFor(ctx, spec.target);
  const hasWorkspace = cols.has("workspaceId");
  const read = await readSourceRows(ctx.source, spec, ctx.sourceTenantId);
  const rows = spec.shapeRows ? await spec.shapeRows(read, ctx) : read;
  const counts: TableCounts = { read: read.length, written: 0, skipped: read.length - rows.length, reasons: {} };
  if (counts.skipped > 0) counts.reasons["left out by the table rule"] = counts.skipped;
  noteUnmapped(ctx, spec, rows, cols);

  for (const row of rows) {
    const sourceId = row.id === undefined || row.id === null ? null : String(row.id);
    const fail = (message: string, warn: boolean): void => {
      counts.skipped += 1;
      counts.reasons[message] = (counts.reasons[message] ?? 0) + 1;
      if (warn) ctx.warnings.push({ module, table: spec.target, sourceId, message });
    };
    const prepared = await prepareRow(ctx, spec, row, cols);
    if (prepared.skip) {
      fail(prepared.reason, prepared.warn);
      continue;
    }
    const data = prepared.data;
    for (const note of prepared.notes ?? []) ctx.warnings.push({ module, table: spec.target, sourceId, message: note });
    const duplicate = findDuplicate(ctx, spec, data);
    if (duplicate) {
      if (spec.onDuplicate === "merge") {
        rememberCopied(ctx, spec.target, sourceId, duplicate.targetId);
        fail(duplicate.reason, true);
        continue;
      }
      if (typeof spec.onDuplicate === "object") {
        for (const field of spec.onDuplicate.blank) data[field] = null;
        ctx.warnings.push({ module, table: spec.target, sourceId, message: "duplicate of an earlier row: " + spec.onDuplicate.blank.join(", ") + " left empty" });
      } else {
        fail(duplicate.reason, true);
        continue;
      }
    }
    try {
      if (ctx.dryRun) {
        counts.written += 1;
        if (prepared.binnedFrom) noteBinned(counts, prepared.binnedFrom);
        rememberCopied(ctx, spec.target, sourceId, sourceId ?? "");
        claimUnique(ctx, spec, data, sourceId ?? "");
        // The preview queues late links too, so it shows the same warnings as the real run.
        for (const link of prepared.lateLinks ?? []) ctx.lateLinks.push({ model: spec.target, targetId: sourceId ?? "", sourceId, ...link });
        continue;
      }
      const outcome = await writeTargetRow(ctx, spec, delegate, data, hasWorkspace, (prepared.lateLinks ?? []).map((link) => link.field));
      if (outcome.kind === "other-workspace") {
        fail("this id already belongs to another workspace in Oakportal", true);
        continue;
      }
      counts.written += 1;
      if (outcome.created) counts.created = (counts.created ?? 0) + 1;
      else if (outcome.kept) counts.kept = (counts.kept ?? 0) + 1;
      else counts.updated = (counts.updated ?? 0) + 1;
      if (prepared.binnedFrom) noteBinned(counts, prepared.binnedFrom);
      rememberCopied(ctx, spec.target, sourceId, outcome.id);
      claimUnique(ctx, spec, data, outcome.id);
      for (const link of prepared.lateLinks ?? []) ctx.lateLinks.push({ model: spec.target, targetId: outcome.id, sourceId, ...link });
    } catch (err) {
      fail("write failed (" + errorCode(err) + ")", true);
      if (process.env.MIGRATION_DEBUG === "1") console.error(spec.target, sourceId, describeWriteError(err));
    }
  }
  // Links to an earlier row of this same table are set now, when every row of the table has been copied.
  await applyLateLinks(ctx, module, (link) => link.model === spec.target && link.parentModel === spec.target, true);
  return counts;
}
