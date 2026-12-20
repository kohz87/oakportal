import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { deleteDraftSchema } from "./schemas";

// Deletes a saved draft, its resume link and the files it held, with the reason in the audit history (as Oakcloud did: the row
// is removed, not hidden). In one step the draft is deleted, its uploads are let go of (left unattached) and the audit entry is
// written; only then are the stored bytes removed, and the rows of a file are dropped only once its bytes are gone. A file whose
// bytes cannot be removed stays unattached and the nightly cleanup retries it. A file a response has taken in the meantime is
// never touched. Returns how many files are still waiting for that retry.
export async function deleteDraft(ctx: Ctx, input: unknown): Promise<{ filesLeft: number }> {
  const data = parseOrThrow(deleteDraftSchema, input);
  await requirePermission(ctx, "forms", "delete");
  const scoped = getScopedDb(ctx);
  const uploads = await scoped.$transaction(async (tx) => {
    const draft = await tx.formDraft.findFirst({ where: { id: data.draftId, formId: data.formId }, select: { id: true } });
    if (!draft) throw new NotFoundError("Draft not found");
    const held = await tx.formUpload.findMany({ where: { draftId: draft.id, submissionId: null }, select: { id: true, fileId: true } });
    if (held.length > 0) await tx.formUpload.updateMany({ where: { id: { in: held.map((upload) => upload.id) } }, data: { draftId: null } });
    const removed = await tx.formDraft.deleteMany({ where: { id: draft.id, formId: data.formId } });
    if (removed.count === 0) throw new NotFoundError("Draft not found");
    await writeAudit(tx, ctx, {
      action: "FORM_DRAFT_DELETED",
      resource: "forms",
      resourceId: data.formId,
      summary: "Deleted a saved form draft",
      after: { draftId: draft.id, reason: data.reason, files: held.length },
    });
    return held;
  });
  if (uploads.length === 0) return { filesLeft: 0 };
  const provider = getStorageProvider();
  // Still unattached to any response: a file a submit has taken since is left alone.
  const free = await scoped.formUpload.findMany({
    where: { id: { in: uploads.map((upload) => upload.id) }, draftId: null, submissionId: null },
    select: { id: true, fileId: true },
  });
  const files = free.length
    ? await scoped.storedFile.findMany({ where: { id: { in: free.map((upload) => upload.fileId) } }, select: { id: true, provider: true, storageKey: true } })
    : [];
  const gone = new Set<string>();
  for (const file of files) {
    if (file.provider !== provider.id) continue;
    try {
      if (await provider.exists(file.storageKey)) await provider.remove(file.storageKey);
      gone.add(file.id);
    } catch {
      // Left for the nightly cleanup.
    }
  }
  if (gone.size > 0) {
    await scoped.$transaction(async (tx) => {
      await tx.formUpload.deleteMany({ where: { id: { in: free.filter((upload) => gone.has(upload.fileId)).map((upload) => upload.id) }, draftId: null, submissionId: null } });
      await tx.storedFile.deleteMany({ where: { id: { in: [...gone] } } });
    });
  }
  return { filesLeft: files.length - gone.size };
}
