import { db } from "@/lib/db/client";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import type { JobContext } from "../types";

const HOUR_MS = 60 * 60 * 1000;
const ORPHAN_AFTER_MS = 24 * HOUR_MS;

// Purges form drafts past their expiry, and form uploads that belong to neither a draft nor a submission and are over
// 24 hours old. Each row's stored bytes are removed first; a file whose bytes cannot be removed keeps its rows for the next run.
// Idempotent: rows and bytes already gone are skipped.
export async function formsCleanupJob(jobCtx?: JobContext): Promise<string> {
  const now = new Date();
  const provider = getStorageProvider();
  const expiredDrafts = await db.formDraft.findMany({ where: { expiresAt: { lt: now } }, select: { id: true } });
  const draftIds = expiredDrafts.map((draft) => draft.id);
  const draftUploads = draftIds.length
    ? await db.formUpload.findMany({ where: { draftId: { in: draftIds }, submissionId: null }, select: { id: true, fileId: true } })
    : [];
  const orphans = await db.formUpload.findMany({
    where: { draftId: null, submissionId: null, createdAt: { lt: new Date(now.getTime() - ORPHAN_AFTER_MS) } },
    select: { id: true, fileId: true },
  });
  const fileIds = [...new Set([...draftUploads, ...orphans].map((upload) => upload.fileId))];
  const files = fileIds.length
    ? await db.storedFile.findMany({ where: { id: { in: fileIds } }, select: { id: true, provider: true, storageKey: true } })
    : [];

  for (const file of files) {
    if (file.provider !== provider.id) {
      jobCtx?.log.warn("form upload kept: its provider is not available", { fileId: file.id, provider: file.provider });
      continue;
    }
    if (await provider.exists(file.storageKey)) await provider.remove(file.storageKey);
  }

  const removed = await db.$transaction(async (tx) => {
    const drafts = await tx.formDraft.deleteMany({ where: { id: { in: draftIds } } });
    const uploads = await tx.formUpload.deleteMany({ where: { id: { in: orphans.map((upload) => upload.id) } } });
    await tx.storedFile.deleteMany({ where: { id: { in: fileIds } } });
    return { drafts: drafts.count, uploads: uploads.count };
  });
  jobCtx?.log.info("forms cleanup done", { drafts: removed.drafts, orphanUploads: removed.uploads, files: fileIds.length });
  return "Removed " + removed.drafts + " expired drafts and " + removed.uploads + " orphan uploads (" + fileIds.length + " files)";
}
