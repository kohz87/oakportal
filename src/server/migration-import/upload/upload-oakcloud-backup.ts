import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { db } from "@/lib/db/client";
import { writeAudit } from "@/lib/audit/write-audit";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { assertOakcloudImportAccess } from "../access/assert-oakcloud-import-access";
import { createImportRecord } from "../record/create-import-record";
import type { OakcloudImportRow } from "../record/import-record-types";
import { IMPORT_AUDIT } from "../audit/import-audit-actions";
import { writeImportAudit } from "../audit/write-import-audit";
import { oakcloudImportMaxBytes } from "./oakcloud-import-max-bytes";
import { storeUploadBody } from "./store-upload-body";
import { uploadRefusalMessage } from "./upload-refusal-message";

export type OakcloudUploadInput = {
  body: ReadableStream<Uint8Array>;
  fileName: string;
  declaredBytes: number | null;
};

// Stores an uploaded backup and creates its row (UPLOADED). Access is checked before anything is read.
// Started, finished and failed are each audited in the acting workspace; a refused caller gets no audit row,
// because an agent or system caller may have no person to name in it.
export async function uploadOakcloudBackup(ctx: Ctx, input: OakcloudUploadInput): Promise<OakcloudImportRow> {
  await assertOakcloudImportAccess(ctx);
  await writeImportAudit(ctx, { action: IMPORT_AUDIT.uploadStarted, resourceId: null, summary: "Started an Oakcloud backup upload." });
  try {
    const maxBytes = oakcloudImportMaxBytes();
    if (input.declaredBytes !== null && input.declaredBytes > maxBytes) {
      throw new ValidationError(uploadRefusalMessage("too-large"));
    }
    const stored = await storeUploadBody(input.body, maxBytes);
    return await db.$transaction(async (tx) => {
      const row = await createImportRecord(tx, {
        id: stored.id,
        status: "UPLOADED",
        fileName: sanitizeFileName(input.fileName),
        sizeBytes: BigInt(stored.sizeBytes),
        storedPath: stored.storedPath,
        sha256: stored.sha256,
        startedById: ctx.userId,
        startedInWorkspaceId: ctx.workspaceId,
      });
      await writeAudit(tx, ctx, {
        action: IMPORT_AUDIT.uploadFinished,
        resource: "backup",
        resourceId: row.id,
        summary: "Uploaded an Oakcloud backup file of " + stored.sizeBytes + " bytes.",
      });
      return row;
    });
  } catch (err) {
    await writeImportAudit(ctx, {
      action: IMPORT_AUDIT.uploadFailed,
      resourceId: null,
      summary: "The Oakcloud backup upload did not finish.",
    });
    throw err;
  }
}
