import type { FormFieldType } from "@/generated/prisma/enums";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { dateRangeBounds } from "@/server/forms/responses/date-range-bounds";
import type { AttachmentRow } from "@/server/forms/responses/load-attachment-rows";
import type { ResponseFilter } from "@/server/forms/responses/response-filter";
import type { ExportDraft } from "./export-types";
import { maskedAnswerRecord } from "./masked-answer-record";
import { nameOwnerFiles } from "./name-owner-files";
import { uploadNameMap } from "./upload-name-map";

// The saved drafts the Saved drafts tab shows (unexpired), last saved first, within the filter's date range. The schema has no deleted flag on
// drafts yet, so none is checked here.
export async function loadExportDrafts(
  ctx: Ctx,
  form: { id: string; title: string; slug: string },
  filter: ResponseFilter,
  fieldTemplates: ReadonlyMap<string, string>,
  fields: readonly { key: string; type: FormFieldType }[],
): Promise<ExportDraft[]> {
  const db = getScopedDb(ctx);
  const bounds = dateRangeBounds(filter.from, filter.to);
  const lastSaved: { gte?: Date; lt?: Date } = {};
  if (bounds.gte) lastSaved.gte = bounds.gte;
  if (bounds.lt) lastSaved.lt = bounds.lt;
  const drafts = await db.formDraft.findMany({
    where: { formId: form.id, expiresAt: { gt: new Date() }, lastSavedAt: lastSaved },
    orderBy: { lastSavedAt: "desc" },
    select: { id: true, respondentName: true, respondentEmail: true, answers: true, metadata: true, lastSavedAt: true },
  });
  if (drafts.length === 0) return [];
  const uploads = await db.formUpload.findMany({
    where: { draftId: { in: drafts.map((draft) => draft.id) } },
    select: { id: true, draftId: true, fieldKey: true, fileId: true },
    orderBy: { createdAt: "asc" },
  });
  // The scoped client does not allow reading a relation, so the stored files are a second query.
  const storedFiles = new Map(
    (await db.storedFile.findMany({ where: { id: { in: uploads.map((upload) => upload.fileId) } }, select: { id: true, name: true, mimeType: true, sizeBytes: true } })).map((file) => [file.id, file]),
  );
  return drafts.map((draft) => {
    const files: AttachmentRow[] = uploads
      .filter((upload) => upload.draftId === draft.id && storedFiles.has(upload.fileId))
      .map((upload) => ({
        uploadId: upload.id,
        fileId: upload.fileId,
        fieldKey: upload.fieldKey,
        name: storedFiles.get(upload.fileId)!.name,
        mimeType: storedFiles.get(upload.fileId)!.mimeType,
        sizeBytes: storedFiles.get(upload.fileId)!.sizeBytes,
      }));
    const names = nameOwnerFiles(files, {
      fieldTemplates,
      form,
      submissionId: draft.id,
      submittedAt: draft.lastSavedAt,
      answers: maskedAnswerRecord(draft.answers, fields),
    });
    return {
      savedAt: draft.lastSavedAt,
      respondentName: draft.respondentName,
      respondentEmail: draft.respondentEmail,
      attachmentNames: files.map((file) => names.get(file.uploadId) ?? file.name),
      metadata: draft.metadata,
      answers: draft.answers,
      uploadNames: uploadNameMap(files, names),
    };
  });
}
