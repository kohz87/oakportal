import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { countNoun } from "@/lib/labels/count-noun";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { deleteResponseSchema } from "./response-schemas";
import { loadResponseFiles } from "./load-response-files";
import { removeFileBytes } from "./remove-file-bytes";

// Deletes one response (soft: deletedAt is set), with its uploaded files and the stored files behind them. The bytes go first, one file at a
// time. If one file cannot be removed the rest are not tried, the response stays, and the error says which files were already removed, so
// the person can retry. Only when every file is gone is the row marked deleted, in one transaction with the counts and the audit entry.
export async function deleteResponse(ctx: Ctx, input: unknown): Promise<{ id: string; filesRemoved: number }> {
  await requirePermission(ctx, "forms", "delete");
  if (ctx.actor !== "person" || ctx.userId === null) throw new PermissionError("Only a signed-in person can delete a response.");
  const data = parseOrThrow(deleteResponseSchema, input);
  const db = getScopedDb(ctx);
  const submission = await db.formSubmission.findFirst({
    where: { id: data.submissionId, formId: data.formId, deletedAt: null },
    select: { id: true },
  });
  if (!submission) throw new NotFoundError("Response not found");
  const files = await loadResponseFiles(ctx, submission.id);
  const removedNames: string[] = [];
  for (const file of files) {
    if (!(await removeFileBytes(file))) {
      const names = removedNames.map((name) => maskIdText(name)).join(", ");
      // Files that are already gone are on record even though the response stays.
      if (removedNames.length > 0) {
        await db.$transaction((tx) =>
          writeAudit(tx, ctx, {
            action: "FORM_RESPONSE_FILES_REMOVED",
            resource: "forms",
            resourceId: submission.id,
            summary: "Removed some files of a form response before the delete stopped",
            after: { removed: removedNames.length, of: files.length, reason: data.reason },
          }),
        );
      }
      if (removedNames.length === 0) throw new ConflictError("A file could not be removed. The response is still here. Try again.");
      throw new ConflictError(
        "Removed " + removedNames.length + " of " + countNoun(files.length, "file") + " (" + names + ") before one could not be removed. The response is still here. Try again to finish deleting it.",
      );
    }
    removedNames.push(file.name);
  }
  const fileIds = files.map((file) => file.fileId);
  await db.$transaction(async (tx) => {
    const updated = await tx.formSubmission.updateMany({
      where: { id: submission.id, formId: data.formId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (updated.count === 0) throw new ConflictError("This response was already deleted.");
    await tx.formUpload.deleteMany({ where: { submissionId: submission.id } });
    if (fileIds.length > 0) await tx.storedFile.deleteMany({ where: { id: { in: fileIds } } });
    await tx.form.updateMany({ where: { id: data.formId, submissionsCount: { gt: 0 } }, data: { submissionsCount: { decrement: 1 } } });
    await writeAudit(tx, ctx, {
      action: "FORM_RESPONSE_DELETED",
      resource: "forms",
      resourceId: submission.id,
      summary: "Deleted a form response and its files",
      after: { reason: data.reason, files: files.length },
    });
  });
  return { id: submission.id, filesRemoved: files.length };
}
