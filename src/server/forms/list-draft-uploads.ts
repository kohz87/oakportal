import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { draftUploadListSchema } from "./schemas";

export interface DraftUploadRow {
  uploadId: string;
  fieldKey: string | null;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

// The files a saved draft holds, oldest first, with the name and size from storage. Bytes are never read here. A file
// name is masked for an ID-shaped text (the download keeps the real name). Needs forms read.
export async function listDraftUploads(ctx: Ctx, input: unknown): Promise<DraftUploadRow[]> {
  const { formId, draftId } = parseOrThrow(draftUploadListSchema, input);
  await requirePermission(ctx, "forms", "read");
  const scoped = getScopedDb(ctx);
  const draft = await scoped.formDraft.findFirst({ where: { id: draftId, formId }, select: { id: true } });
  if (!draft) throw new NotFoundError("Draft not found");
  const uploads = await scoped.formUpload.findMany({
    where: { draftId, submissionId: null },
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
    return [
      {
        uploadId: upload.id,
        fieldKey: upload.fieldKey,
        fileName: maskIdText(file.name),
        mimeType: file.mimeType,
        sizeBytes: Number(file.sizeBytes),
      },
    ];
  });
}
