import { lstat } from "node:fs/promises";
import { join } from "node:path";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, ValidationError } from "@/lib/errors";
import { db } from "@/lib/db/client";
import { writeAudit } from "@/lib/audit/write-audit";
import { assertOakcloudImportAccess } from "../access/assert-oakcloud-import-access";
import { IMPORT_AUDIT } from "../audit/import-audit-actions";
import { writeImportAudit } from "../audit/write-import-audit";
import { createImportRecord } from "../record/create-import-record";
import { findImportByStoredPath } from "../record/find-import-by-stored-path";
import type { OakcloudImportRow } from "../record/import-record-types";
import { hashFileSha256 } from "../upload/hash-file-sha256";
import { importStoredPath } from "../upload/import-stored-path";
import { importsFolder } from "../upload/imports-folder";
import { oakcloudImportMaxBytes } from "../upload/oakcloud-import-max-bytes";
import { OAKBACKUP_MAGIC, startsWithOakbackupMagic } from "../upload/oakbackup-magic";
import { readFileHead } from "../upload/read-file-head";
import { uploadRefusalMessage } from "../upload/upload-refusal-message";
import { wrongMagicReason } from "../upload/wrong-magic-reason";
import { isStagedFileName } from "./is-staged-file-name";

// Creates an import row for a .oakbackup file that was copied into STORAGE_PATH/imports by hand. The file is not moved:
// the row points at it. A file already held by another import is refused, so removing one import never deletes another's file.
export async function pickStagedOakbackup(ctx: Ctx, name: string): Promise<OakcloudImportRow> {
  await assertOakcloudImportAccess(ctx);
  if (!isStagedFileName(name)) throw new ValidationError("Pick a .oakbackup file from the list.");
  const path = join(importsFolder(), name);
  const info = await lstat(path).catch(() => null);
  if (!info || !info.isFile()) throw new ValidationError("That file is no longer in the imports folder.");
  if (info.size === 0 || info.size > oakcloudImportMaxBytes()) throw new ValidationError(uploadRefusalMessage("too-large"));
  const storedPath = importStoredPath(name);
  if (await findImportByStoredPath(storedPath)) throw new ConflictError("That file is already used by another import.");
  await writeImportAudit(ctx, { action: IMPORT_AUDIT.uploadStarted, resourceId: null, summary: "Started picking a backup file from the imports folder." });
  try {
    const head = await readFileHead(path, OAKBACKUP_MAGIC.byteLength);
    if (!startsWithOakbackupMagic(head)) throw new ValidationError(uploadRefusalMessage(wrongMagicReason(head)));
    const sha256 = await hashFileSha256(path);
    return await db.$transaction(async (tx) => {
      const row = await createImportRecord(tx, {
        status: "UPLOADED",
        fileName: name,
        sizeBytes: BigInt(info.size),
        storedPath,
        sha256,
        startedById: ctx.userId,
        startedInWorkspaceId: ctx.workspaceId,
      });
      await writeAudit(tx, ctx, {
        action: IMPORT_AUDIT.uploadFinished,
        resource: "backup",
        resourceId: row.id,
        summary: "Picked an Oakcloud backup file from the imports folder.",
      });
      return row;
    });
  } catch (err) {
    await writeImportAudit(ctx, { action: IMPORT_AUDIT.uploadFailed, resourceId: null, summary: "The Oakcloud backup pick did not finish." });
    throw err;
  }
}
