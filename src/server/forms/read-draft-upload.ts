import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { maskSplitIdText } from "./pdf/mask-split-id-text";
import { draftUploadRefSchema } from "./schemas";

// The bytes of one file a saved draft holds. Needs forms read; the file must belong to that draft of that form.
// An ID number in the name is masked, as in a response's files and in the draft's own list.
export async function readDraftUpload(ctx: Ctx, input: unknown): Promise<{ name: string; mimeType: string; bytes: Uint8Array }> {
  const { formId, draftId, uploadId } = parseOrThrow(draftUploadRefSchema, input);
  await requirePermission(ctx, "forms", "read");
  const scoped = getScopedDb(ctx);
  const draft = await scoped.formDraft.findFirst({ where: { id: draftId, formId }, select: { id: true } });
  if (!draft) throw new NotFoundError("Draft not found");
  const upload = await scoped.formUpload.findFirst({ where: { id: uploadId, draftId, submissionId: null }, select: { fileId: true } });
  if (!upload) throw new NotFoundError("File not found");
  const { file, bytes } = await readStoredFile(ctx, upload.fileId);
  return { name: maskSplitIdText(file.name), mimeType: file.mimeType, bytes };
}
