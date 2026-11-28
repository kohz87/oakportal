import { mkdir, rm } from "node:fs/promises";
import type { Ctx } from "@/lib/ctx/types";
import type { OakcloudImportRow } from "../record/import-record-types";
import type { InstallImportLock } from "../lock/acquire-install-import-lock";
import { resolveImportFile } from "../upload/resolve-import-file";
import { grantFailedRunWorkspaces } from "./grant-failed-run-workspaces";
import { isActiveAdminOf } from "./is-active-admin-of";
import { grantImporterAdmin } from "./grant-importer-admin";
import { recordCreatedWorkspace } from "./record-created-workspace";
import { finishImportRun } from "./finish-import-run";
import { importFailureCode } from "./import-failure-code";
import { createProgressWriter } from "./progress-writer";
import { runOakcloudImport } from "./oakcloud-import-engine";
import { stagingFolderFor } from "./staging-folder-for";
import type { OakcloudImportReport } from "../report/import-report-type";

export type TrackedRunInput = {
  record: OakcloudImportRow;
  ctx: Ctx;
  password: string;
  dryRun: boolean;
  lock: InstallImportLock;
};

// Runs the engine for one row and records the outcome, then releases the install lock. The password lives only in this call.
// Callers have checked the gate and the file; a run that cannot finish is recorded as FAILED with a short code.
export async function runTrackedImport(input: TrackedRunInput): Promise<void> {
  const { record, ctx, password, dryRun, lock } = input;
  const stagingRoot = stagingFolderFor(record.id);
  const writer = createProgressWriter(record.id);
  let report: OakcloudImportReport | null = null;
  let code = "";
  // Every workspace this run creates, noted at once (on the row too) so a run that fails part way still grants the importer.
  const createdIds: string[] = [];
  // Lines about who was (not) made Admin when the run ended without a report; stored on the row and shown on the import page.
  let notes: string[] = [];
  try {
    await mkdir(stagingRoot, { recursive: true, mode: 0o700 });
    report = await runOakcloudImport({
      backupPath: resolveImportFile(record.storedPath ?? ""),
      password,
      dryRun,
      stagingRoot,
      onProgress: writer.onProgress,
      authoriseExistingWorkspace: (workspaceId) => isActiveAdminOf(ctx.userId, workspaceId),
      onWorkspaceCreated: async (workspaceId) => {
        createdIds.push(workspaceId);
        if (ctx.userId !== null) await recordCreatedWorkspace(record.id, workspaceId, ctx.userId);
      },
    });
  } catch (err) {
    code = importFailureCode(err);
  } finally {
    await writer.settle();
    await rm(stagingRoot, { recursive: true, force: true }).catch(() => undefined);
  }
  try {
    // The importer must be able to open what they imported, so they are made an Admin of each workspace this run created (the person who clicked Import now, not the uploader).
    // This also runs for a run that failed part way: the workspaces it created are known from the callback, so none is left that nobody can open.
    if (report !== null && !dryRun) report.warnings.push(...(await grantImporterAdmin(ctx, report, { backupSha256: record.sha256, importId: record.id })));
    else if (!dryRun && createdIds.length > 0) notes = await grantFailedRunWorkspaces(ctx, createdIds);
    await finishImportRun({ record, ctx, dryRun, report, code, notes });
  } finally {
    await lock.release();
  }
}
