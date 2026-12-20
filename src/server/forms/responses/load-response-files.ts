import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

export interface ResponseFile {
  uploadId: string;
  fileId: string;
  storageKey: string;
  provider: string;
  name: string;
}

// The uploads of one response with the storage fields of each stored file (the bytes are not read here). Two queries, since the scoped client
// does not allow reading a relation.
export async function loadResponseFiles(ctx: Ctx, submissionId: string): Promise<ResponseFile[]> {
  const db = getScopedDb(ctx);
  const uploads = await db.formUpload.findMany({
    where: { submissionId },
    orderBy: { createdAt: "asc" },
    select: { id: true, fileId: true },
  });
  if (uploads.length === 0) return [];
  const files = await db.storedFile.findMany({
    where: { id: { in: uploads.map((upload) => upload.fileId) } },
    select: { id: true, storageKey: true, provider: true, name: true },
  });
  const byId = new Map(files.map((file) => [file.id, file]));
  return uploads.flatMap((upload) => {
    const file = byId.get(upload.fileId);
    return file ? [{ uploadId: upload.id, fileId: upload.fileId, storageKey: file.storageKey, provider: file.provider, name: file.name }] : [];
  });
}
