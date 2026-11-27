import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { db } from "@/lib/db/client";
import { writeAudit } from "@/lib/audit/write-audit";
import { assertOakcloudImportAccess } from "../access/assert-oakcloud-import-access";
import { acquireInstallImportLock } from "../lock/acquire-install-import-lock";
import { IMPORT_AUDIT } from "../audit/import-audit-actions";
import { markStaleImportsFailed } from "../lock/mark-stale-imports-failed";
import { findImportRecord } from "../record/find-import-record";
import { discardFile } from "../upload/discard-file";
import { resolveImportFile } from "../upload/resolve-import-file";

// Deletes an import entry: its stored file (when still there) and the row with its preview and import reports.
// Data an import already brought in stays, and the audit log keeps the history. The install lock is taken first: while it is held
// no run is going, so a row still marked PREVIEWING or IMPORTING (left by a crash) is stale and is marked FAILED before the delete.
// A run that is really going holds the lock, so the delete is refused then.
export async function deleteOakcloudImport(ctx: Ctx, importId: string): Promise<void> {
  await assertOakcloudImportAccess(ctx);
  const lock = await acquireInstallImportLock();
  if (!lock) throw new ConflictError("An import or preview is running. Delete the entry when it finishes.");
  try {
    await markStaleImportsFailed();
    const record = await findImportRecord(importId);
    if (!record) throw new NotFoundError("That import does not exist.");
    await db.$transaction(async (tx) => {
      await tx.oakcloudImport.delete({ where: { id: record.id } });
      await writeAudit(tx, ctx, {
        action: IMPORT_AUDIT.entryDeleted,
        resource: "backup",
        resourceId: record.id,
        summary: "Deleted the Oakcloud import entry " + record.fileName + " and its reports. Imported data is kept.",
      });
    });
    // After the commit: if this fails the row is already gone and only a stray file is left, never a row pointing at no file.
    if (record.storedPath !== null) await discardFile(resolveImportFile(record.storedPath));
  } finally {
    await lock.release();
  }
}
