import { mkdir, rm } from "node:fs/promises";
import type { Ctx } from "@/lib/ctx/types";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { IMPORT_AUDIT } from "../audit/import-audit-actions";
import { writeImportAudit } from "../audit/write-import-audit";
import type { InstallImportLock } from "../lock/acquire-install-import-lock";
import type { OakcloudImportRow } from "../record/import-record-types";
import { importFailureCode } from "../run/import-failure-code";
import { stagingFolderFor } from "../run/staging-folder-for";
import { resolveImportFile } from "../upload/resolve-import-file";
import { describeTemplateFileCounts } from "./describe-template-file-counts";
import { recordTemplateFilesNote } from "./record-template-files-note";
import { backupWorkspacesNote } from "./backup-workspaces-note";
import { restoreTemplateFiles } from "./restore-template-files";

const WRONG_PASSWORD_NOTE = "Template files: the restore did not finish. Wrong backup password, or the backup file is damaged.";

// Runs the restore for one import row, audits the outcome (counts and a short code only, never the password) and releases the lock.
// An unexpected error is logged once through the redacting logger; its short reference is shown on the card and in the audit entry.
export async function runTemplateFilesRestore(input: { record: OakcloudImportRow; ctx: Ctx; password: string; lock: InstallImportLock }): Promise<void> {
  const { record, ctx, lock } = input;
  const stagingRoot = stagingFolderFor(record.id);
  try {
    await mkdir(stagingRoot, { recursive: true, mode: 0o700 });
    const result = await restoreTemplateFiles({ backupPath: resolveImportFile(record.storedPath ?? ""), password: input.password, stagingRoot, workspaceId: ctx.workspaceId });
    let summary = result.inBackup ? describeTemplateFileCounts(result.counts.templates, "restored") : "Template files: this backup has no data for this workspace.";
    // Generated documents' Word files are mentioned only when there are any, so a workspace without them reads as before.
    if (result.inBackup && result.counts.generated.found > 0) summary += " " + describeTemplateFileCounts(result.counts.generated, "restored", "Generated documents' Word files", "the document's own folder");
    if (result.inBackup && result.otherWorkspaces > 0) summary += " Skipped (other workspace): " + result.otherWorkspaces + ".";
    // Without data for this workspace, the backup's workspace ids are kept too; names are shown only to a viewer who can switch to them.
    await recordTemplateFilesNote(record.id, summary, ...(result.inBackup || result.otherWorkspaceIds.length === 0 ? [] : [backupWorkspacesNote(result.otherWorkspaceIds)]));
    await writeImportAudit(ctx, { action: IMPORT_AUDIT.templateFilesFinished, resourceId: record.id, summary, after: { ...result.counts.templates, generatedDocuments: result.counts.generated, otherWorkspacesSkipped: result.otherWorkspaces } });
  } catch (err) {
    const code = importFailureCode(err);
    const reference = code === "backup_refused" ? null : logUnexpectedError("Template file restore failed", err);
    const note = reference === null ? WRONG_PASSWORD_NOTE : "Template files: the restore did not finish. Reference " + reference + ".";
    await recordTemplateFilesNote(record.id, note).catch(() => undefined);
    await writeImportAudit(ctx, {
      action: IMPORT_AUDIT.templateFilesFailed,
      resourceId: record.id,
      summary: "Restoring template files did not finish (" + code + (reference === null ? "" : ", reference " + reference) + ").",
    }).catch((auditErr: unknown) => {
      logUnexpectedError("Template file restore did not record its outcome", auditErr);
    });
  } finally {
    await rm(stagingRoot, { recursive: true, force: true }).catch(() => undefined);
    await lock.release();
  }
}
