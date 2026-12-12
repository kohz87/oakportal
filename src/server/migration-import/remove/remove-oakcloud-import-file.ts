import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { db } from "@/lib/db/client";
import { writeAudit } from "@/lib/audit/write-audit";
import { assertOakcloudImportAccess } from "../access/assert-oakcloud-import-access";
import { acquireInstallImportLock } from "../lock/acquire-install-import-lock";
import { IMPORT_AUDIT } from "../audit/import-audit-actions";
import { findImportRecord } from "../record/find-import-record";
import type { OakcloudImportRow } from "../record/import-record-types";
import { updateImportRecord } from "../record/update-import-record";
import { discardFile } from "../upload/discard-file";
import { resolveImportFile } from "../upload/resolve-import-file";

// Deletes the stored backup file and clears storedPath. The row, its reports and its audit entries stay.
export async function removeOakcloudImportFile(ctx: Ctx, importId: string): Promise<OakcloudImportRow> {
  await assertOakcloudImportAccess(ctx);
  const record = await findImportRecord(importId);
  if (!record) throw new NotFoundError("That import does not exist.");
  if (record.storedPath === null) return record;
  const lock = await acquireInstallImportLock();
  if (!lock) throw new ConflictError("An import or preview is running. Remove the file when it finishes.");
  try {
    await discardFile(resolveImportFile(record.storedPath));
    return await db.$transaction(async (tx) => {
      const updated = await updateImportRecord(tx, record.id, { storedPath: null });
      await writeAudit(tx, ctx, {
        action: IMPORT_AUDIT.fileRemoved,
        resource: "backup",
        resourceId: record.id,
        summary: record.dryRunReport || record.finalReport
          ? "Removed the stored Oakcloud backup file. The import record and its report are kept."
          : "Removed the stored Oakcloud backup file. The import record is kept.",
      });
      return updated;
    });
  } finally {
    await lock.release();
  }
}
