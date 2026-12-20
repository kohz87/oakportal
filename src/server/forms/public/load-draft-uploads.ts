import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

export interface DraftUpload {
  uploadId: string;
  fieldKey: string;
  fileId: string;
  name: string;
  sizeBytes: number;
}

// The files already kept for a draft, one or several per file answer, with the name the person gave them and the size.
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
    select: { id: true, name: true, sizeBytes: true },
  });
  const byId = new Map(files.map((file) => [file.id, file]));
  return rows.flatMap((row) =>
    row.fieldKey && byId.has(row.fileId)
      ? [{ uploadId: row.id, fieldKey: row.fieldKey, fileId: row.fileId, name: byId.get(row.fileId)?.name ?? "", sizeBytes: Number(byId.get(row.fileId)?.sizeBytes ?? 0) }]
      : [],
  );
}
