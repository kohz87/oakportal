import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import type { AnswerField, ValidatedAnswers } from "./answer-types";

// A file answer may only name files this form stored for that question, not yet used by a response, and either
// attached to no draft or to the draft being saved or submitted. Anything else is refused.
export async function verifyUploadAnswers(
  ctx: Ctx,
  input: { formId: string; draftId: string | null; fields: readonly AnswerField[]; values: ValidatedAnswers },
): Promise<void> {
  for (const field of input.fields) {
    const value = input.values[field.key];
    if (field.type !== "FILE_UPLOAD" || !Array.isArray(value)) continue;
    const ids = (value as unknown[]).filter((id): id is string => typeof id === "string");
    if (ids.length === 0) continue;
    const found = await getScopedDb(ctx).formUpload.findMany({
      where: {
        formId: input.formId,
        fieldKey: field.key,
        fileId: { in: ids },
        submissionId: null,
        OR: [{ draftId: null }, ...(input.draftId ? [{ draftId: input.draftId }] : [])],
      },
      select: { fileId: true },
    });
    if (found.length !== new Set(ids).size) {
      throw new ValidationError("Some files could not be found.", { [field.key]: ["Upload the file again."] });
    }
  }
}
