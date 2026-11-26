import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

export interface DraftUpload {
  uploadId: string;
  fieldKey: string;
  fileId: string;
  name: string;
}

// The files already kept for a draft, one per file answer, with the name the person gave them.
export async function loadDraftUploads(ctx: Ctx, draftId: string): Promise<DraftUpload[]> {
  const scoped = getScopedDb(ctx);
  const rows = await scoped.formUpload.findMany({
    where: { draftId },
    orderBy: { createdAt: "asc" },
    select: { id: true, fieldKey: true, fileId: true },
  });
  if (rows.length === 0) return [];
  const files = await scoped.storedFile.findMany({
    where: { id: { in: rows.map((row) => row.fileId) } },
    select: { id: true, name: true },
  });
  const names = new Map(files.map((file) => [file.id, file.name]));
  return rows.flatMap((row) =>
    row.fieldKey && names.has(row.fileId)
      ? [{ uploadId: row.id, fieldKey: row.fieldKey, fileId: row.fileId, name: names.get(row.fileId) ?? "" }]
      : [],
  );
}
