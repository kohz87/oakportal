import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { logger } from "@/lib/log/logger";
import { assertOakcloudImportAccess } from "../access/assert-oakcloud-import-access";
import { IMPORT_AUDIT } from "../audit/import-audit-actions";
import { writeImportAudit } from "../audit/write-import-audit";
import { acquireInstallImportLock } from "../lock/acquire-install-import-lock";
import { markStaleImportsFailed } from "../lock/mark-stale-imports-failed";
import { findImportRecord } from "../record/find-import-record";
import { isActiveAdminOf } from "../run/is-active-admin-of";
import { parseRunInput } from "../run/parse-run-input";
import type { RunStart } from "../run/start-tracked-run";
import { verifyStoredFile } from "../run/verify-stored-file";
import { recordTemplateFilesNote } from "./record-template-files-note";
import { runTemplateFilesRestore } from "./run-template-files-restore";
import { TEMPLATE_FILES_RUNNING_NOTE } from "./template-files-note";

const RUNNING_MESSAGE = "An import or preview is running.";

// Starts putting back the missing Word template files of the workspace the Admin is acting in, from an already-staged backup, in
// the background. It copies only files that are not in storage and match their record, and changes no database row. One preview,
// import or restore runs at a time. The import row is read again once the lock is held, because stale runs are cleared then.
export async function startTemplateFilesRestore(ctx: Ctx, input: unknown): Promise<RunStart> {
  await assertOakcloudImportAccess(ctx);
  if (!(await isActiveAdminOf(ctx.userId, ctx.workspaceId))) throw new PermissionError("Only an Admin can restore template files.");
  const parsed = parseRunInput(input);
  const first = await findImportRecord(parsed.importId);
  if (!first) throw new NotFoundError("That import does not exist.");
  const lock = await acquireInstallImportLock();
  if (!lock) return { kind: "busy" };
  try {
    await markStaleImportsFailed();
    const record = await findImportRecord(parsed.importId);
    if (!record) throw new NotFoundError("That import does not exist.");
    if (record.status === "PREVIEWING" || record.status === "IMPORTING") throw new ValidationError(RUNNING_MESSAGE);
    await verifyStoredFile(record);
    await writeImportAudit(ctx, { action: IMPORT_AUDIT.templateFilesStarted, resourceId: record.id, summary: "Started restoring missing template files from an Oakcloud backup." });
    await recordTemplateFilesNote(record.id, TEMPLATE_FILES_RUNNING_NOTE);
    const finished = runTemplateFilesRestore({ record, ctx, password: parsed.password, lock }).catch(() => {
      logger.error("Template file restore did not record its outcome");
    });
    return { kind: "started", finished };
  } catch (err) {
    await lock.release();
    throw err;
  }
}
