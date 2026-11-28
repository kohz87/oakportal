import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { StorageProvider } from "@/lib/storage/types";
import type { JobContext } from "../types";
import { HOUR_MS } from "@/lib/time/ms-constants";

const ORPHAN_AFTER_MS = 24 * HOUR_MS;

export type FormsCleanupCounts = { drafts: number; uploads: number; files: number; kept: number };

// Forms cleanup for one workspace, through the scoped client. Each row's stored bytes are removed first; a file whose
// bytes cannot be removed keeps its rows for the next run. Idempotent: rows and bytes already gone are skipped.
export async function cleanFormsInWorkspace(ctx: Ctx, provider: StorageProvider, now: Date, jobCtx?: JobContext): Promise<FormsCleanupCounts> {
  const scoped = getScopedDb(ctx);
  const expiredDrafts = await scoped.formDraft.findMany({ where: { expiresAt: { lt: now } }, select: { id: true } });
  const draftIds = expiredDrafts.map((draft) => draft.id);
  const draftUploads = draftIds.length
    ? await scoped.formUpload.findMany({ where: { draftId: { in: draftIds }, submissionId: null }, select: { id: true, fileId: true, draftId: true } })
    : [];
  const orphans = await scoped.formUpload.findMany({
    where: { draftId: null, submissionId: null, createdAt: { lt: new Date(now.getTime() - ORPHAN_AFTER_MS) } },
    select: { id: true, fileId: true },
  });
  const fileIds = [...new Set([...draftUploads, ...orphans].map((upload) => upload.fileId))];
  const files = fileIds.length
    ? await scoped.storedFile.findMany({ where: { id: { in: fileIds } }, select: { id: true, provider: true, storageKey: true } })
    : [];

  // Only files whose bytes are gone (removed now, or already missing) may lose their rows.
  const goneIds = new Set<string>();
  for (const file of files) {
    if (file.provider !== provider.id) {
      jobCtx?.log.warn("form upload kept: its provider is not available", { fileId: file.id, provider: file.provider });
      continue;
    }
    try {
      if (await provider.exists(file.storageKey)) await provider.remove(file.storageKey);
      goneIds.add(file.id);
    } catch (err) {
      jobCtx?.log.warn("form upload kept: its bytes could not be removed", { fileId: file.id, error: err instanceof Error ? err.message : String(err) });
    }
  }
  // A draft with any kept file stays whole, so the next run finds the file again.
  const keptDraftIds = new Set(draftUploads.filter((upload) => !goneIds.has(upload.fileId)).map((upload) => upload.draftId));
  const doomedDraftIds = draftIds.filter((id) => !keptDraftIds.has(id));
  const doomedOrphans = orphans.filter((upload) => goneIds.has(upload.fileId));
  const doomedFileIds = [...goneIds];

  const removed = await scoped.$transaction(async (tx) => {
    const drafts = await tx.formDraft.deleteMany({ where: { id: { in: doomedDraftIds } } });
    const uploads = await tx.formUpload.deleteMany({ where: { id: { in: doomedOrphans.map((upload) => upload.id) } } });
    await tx.storedFile.deleteMany({ where: { id: { in: doomedFileIds } } });
    return { drafts: drafts.count, uploads: uploads.count };
  });
  return { drafts: removed.drafts, uploads: removed.uploads, files: doomedFileIds.length, kept: fileIds.length - doomedFileIds.length };
}
