import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

export interface SubmissionUploadRow {
  uploadId: string;
  fieldKey: string | null;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

// The files a response holds, with the name and size from storage. Bytes are never read here.
export async function listSubmissionUploads(ctx: Ctx, submissionId: string): Promise<SubmissionUploadRow[]> {
  const scoped = getScopedDb(ctx);
  const uploads = await scoped.formUpload.findMany({
    where: { submissionId },
    orderBy: { createdAt: "asc" },
    select: { id: true, fieldKey: true, fileId: true },
  });
  if (uploads.length === 0) return [];
  const files = await scoped.storedFile.findMany({
    where: { id: { in: uploads.map((upload) => upload.fileId) } },
    select: { id: true, name: true, mimeType: true, sizeBytes: true },
  });
  const byId = new Map(files.map((file) => [file.id, file]));
  return uploads.flatMap((upload) => {
    const file = byId.get(upload.fileId);
    if (!file) return [];
    return [{ uploadId: upload.id, fieldKey: upload.fieldKey, fileName: file.name, mimeType: file.mimeType, sizeBytes: Number(file.sizeBytes) }];
  });
}
