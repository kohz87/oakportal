import { writeAudit } from "@/lib/audit/write-audit";
import { countNoun } from "@/lib/labels/count-noun";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { purgeRunSteps } from "../../../../scripts/migration/repair/lib/purge-run-steps";
import { applyCycleFixups } from "./apply-cycle-fixups";
import { applyRedactedValues } from "./apply-redacted-values";
import { buildRestoreReport } from "./build-restore-report";
import { captureLiveCredentials } from "./credentials/capture-live-credentials";
import { carryLiveCredentials } from "./credentials/carry-live-credentials";
import { prepareKeptCredentialRows } from "./credentials/prepare-kept-credential-rows";
import { captureRedactedValues } from "./capture-redacted-values";
import { detachCycleColumns, type CycleFixup } from "./detach-cycle-columns";
import { ensureRestorerMembership } from "./ensure-restorer-membership";
import { insertModelRows } from "./insert-model-rows";
import { pickInsertColumns } from "./pick-insert-columns";
import { readTableColumns } from "./read-table-columns";
import { pauseAutomationsAfterRestore } from "./pause-automations-after-restore";
import { KEPT_CREDENTIAL_MODELS, MERGE_FIRST, MERGE_LAST } from "./restore-model-sets";
import { replayMigrationRowFixes } from "./replay-migration-row-fixes";
import { resolveMissingUsers } from "./resolve-missing-users";
import type { BackupRow, RestoreModelCount, RestoreReport, RestoreRun, UserReference } from "./restore-types";
import { shownCode } from "@/lib/labels/shown-code";

// An agent token whose creator's account is gone is skipped (it would come back revoked anyway).
const TOKEN_CREATOR_REF: UserReference = { table: "AgentToken", column: "createdById", notNull: true, cascade: true };

// One hour. A big workspace restores in minutes; Prisma's default of 5 seconds would cut it off.
const TRANSACTION_MS = 60 * 60 * 1000;

// The whole database change in ONE transaction: read what must be kept (link copies, the restorer's membership, the file keys),
// clear the replaced tables with the purge plan's steps, put the backup's rows back parents first, fill the circular links,
// add back any missing roles and audit rows, check the row counts and the membership, and write the audit entry. Any failure
// rolls everything back. Returns the report and the keys of the stored files that are no longer used.
export async function runRestoreTransaction(ctx: Ctx, run: RestoreRun): Promise<{ report: RestoreReport; oldKeys: string[] }> {
  const { archive, plan, backup, safety } = run;
  const workspaceId = ctx.workspaceId;
  return db.$transaction(
    async (tx) => {
      if (run.upgrade) replayMigrationRowFixes(archive.rows, archive.schemaMigration);
      const membership = ctx.userId ? await ensureRestorerMembership(tx, workspaceId, ctx.userId, null) : null;
      const live = await tx.storedFile.findMany({ where: { workspaceId, workspaceBackups: { none: {} } }, select: { storageKey: true } });
      const capture = await captureRedactedValues(tx, workspaceId);
      const liveCredentials = await captureLiveCredentials(tx, workspaceId);
      const users = await resolveMissingUsers(tx, [...plan.userRefs, TOKEN_CREATOR_REF], archive.rows);
      const now = new Date().toISOString();
      const linkCounts = carryLiveCredentials(archive.rows, liveCredentials, now, ctx.userId);
      prepareKeptCredentialRows(archive.rows, now);
      const secrets = applyRedactedValues(archive.rows, capture);
      // An older backup: the columns to write are taken from the rows as they are NOW, so the values set above (revoked, cancelled, off) are never dropped.
      const liveColumns = run.upgrade ? await readTableColumns(tx, Object.keys(archive.rows)) : null;
      const columnsFor = (model: string, rows: BackupRow[]) => (liveColumns ? pickInsertColumns(rows, liveColumns.get(model)) : undefined);
      const removedCounts = await purgeRunSteps(tx, plan.steps, workspaceId, []);
      const models: RestoreModelCount[] = [];
      const fixups: [string, CycleFixup[]][] = [];
      let keptAdded = 0;
      for (const model of MERGE_FIRST) {
        const mergeRows = archive.rows[model] ?? [];
        const added = await insertModelRows(tx, model, mergeRows, true, columnsFor(model, mergeRows));
        if (KEPT_CREDENTIAL_MODELS.includes(model)) keptAdded += added;
      }
      for (const model of plan.insertOrder) {
        const rows = archive.rows[model] ?? [];
        const columns = plan.cycleColumns.get(model) ?? [];
        if (columns.length > 0) fixups.push([model, detachCycleColumns(rows, columns)]);
        const restored = await insertModelRows(tx, model, rows, false, columnsFor(model, rows));
        if (restored !== rows.length) throw new Error("Restored " + restored + " of " + countNoun(rows.length, "row") + " of " + shownCode(model) + ".");
        const removed = removedCounts.deleted.find((entry) => entry.table === model)?.count ?? 0;
        models.push({ model, removed, restored });
      }
      for (const [model, list] of fixups) await applyCycleFixups(tx, model, list);
      for (const model of MERGE_LAST) {
        const lastRows = archive.rows[model] ?? [];
        await insertModelRows(tx, model, lastRows, true, columnsFor(model, lastRows));
      }
      // After every row is back, so the restored automations are the ones paused.
      await pauseAutomationsAfterRestore(tx, workspaceId);
      if (ctx.userId) await ensureRestorerMembership(tx, workspaceId, ctx.userId, membership);
      const newKeys = new Set((archive.rows.StoredFile ?? []).map((row) => String(row.storageKey)));
      const oldKeys = live.map((file) => file.storageKey).filter((key) => !newKeys.has(key));
      const report = buildRestoreReport(run, models, secrets, users, oldKeys.length, { ...linkCounts, keptAdded });
      await writeAudit(tx, ctx, {
        action: "BACKUP_RESTORED",
        resource: "backup",
        resourceId: backup.id,
        summary:
          "Restored backup " + backup.name + ": " + report.rowsRestored + " records and " + report.filesRestored +
          " files put back, " + report.rowsRemoved + " records and " + report.filesRemoved + " files replaced. Safety backup: " + safety.name + ".",
        after: {
          ...report,
          models: Object.fromEntries(report.models.filter((entry) => entry.removed > 0 || entry.restored > 0).map((entry) => [entry.model, { removed: entry.removed, restored: entry.restored }])),
        },
      });
      return { report, oldKeys };
    },
    { timeout: TRANSACTION_MS, maxWait: 10_000 },
  );
}

