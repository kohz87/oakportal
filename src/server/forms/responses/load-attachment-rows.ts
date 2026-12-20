import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

export interface AttachmentRow {
  uploadId: string;
  fileId: string;
  fieldKey: string | null;
  /** The stored name, raw. Callers mask it before showing it. */
  name: string;
  mimeType: string;
  sizeBytes: number;
}

// The files of many responses, grouped by response id, with no bytes: two queries (the uploads, then their stored files).
export async function loadAttachmentRows(ctx: Ctx, submissionIds: readonly string[]): Promise<Map<string, AttachmentRow[]>> {
  const grouped = new Map<string, AttachmentRow[]>();
  if (submissionIds.length === 0) return grouped;
  const db = getScopedDb(ctx);
  const uploads = await db.formUpload.findMany({
    where: { submissionId: { in: [...submissionIds] } },
    select: { id: true, submissionId: true, fieldKey: true, fileId: true },
    orderBy: { createdAt: "asc" },
  });
  const files = await db.storedFile.findMany({
    where: { id: { in: uploads.map((upload) => upload.fileId) } },
    select: { id: true, name: true, mimeType: true, sizeBytes: true },
  });
  const fileById = new Map(files.map((file) => [file.id, file]));
  for (const upload of uploads) {
    const file = fileById.get(upload.fileId);
    if (!file || upload.submissionId === null) continue;
    const row: AttachmentRow = {
      uploadId: upload.id,
      fileId: upload.fileId,
      fieldKey: upload.fieldKey,
      name: file.name,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
    };
    const list = grouped.get(upload.submissionId) ?? [];
    list.push(row);
    grouped.set(upload.submissionId, list);
  }
  return grouped;
}
