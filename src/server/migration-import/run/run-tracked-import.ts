import { mkdir, rm } from "node:fs/promises";
import type { Ctx } from "@/lib/ctx/types";
import type { OakcloudImportRow } from "../record/import-record-types";
import type { InstallImportLock } from "../lock/acquire-install-import-lock";
import { resolveImportFile } from "../upload/resolve-import-file";
import { grantImporterAdmin } from "./grant-importer-admin";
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
  try {
    await mkdir(stagingRoot, { recursive: true, mode: 0o700 });
    report = await runOakcloudImport({
      backupPath: resolveImportFile(record.storedPath ?? ""),
      password,
      dryRun,
      stagingRoot,
      onProgress: writer.onProgress,
    });
  } catch (err) {
    code = importFailureCode(err);
  } finally {
    await writer.settle();
    await rm(stagingRoot, { recursive: true, force: true }).catch(() => undefined);
  }
  if (report !== null && !dryRun) {
    // The importer must be able to open what they imported, so they are made an Admin of each workspace this run created (the person who clicked Import now, not the uploader).
    report.warnings.push(...(await grantImporterAdmin(ctx, report)));
  }
  try {
    await finishImportRun({ record, ctx, dryRun, report, code });
  } finally {
    await lock.release();
  }
}
