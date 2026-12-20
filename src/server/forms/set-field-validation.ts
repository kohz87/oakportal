import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { mergeFieldValidation } from "@/lib/forms/validation/merge-field-validation";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadFieldOrThrow } from "./load-field-or-throw";
import { loadFormOrThrow } from "./load-form-or-throw";
import { setFieldValidationSchema } from "./set-field-validation-schema";
import { toJsonOrDbNull } from "./to-json-or-db-null";

// Changes the upload file name template of an upload question. Writes nothing (and no audit entry) when the value would not
// change. Only the key in the schema can be patched.
export async function setFieldValidation(ctx: Ctx, input: unknown): Promise<void> {
  const data = parseOrThrow(setFieldValidationSchema, input);
  await requirePermission(ctx, "forms", "update");
  const form = await loadFormOrThrow(ctx, data.formId);
  const field = await loadFieldOrThrow(ctx, form.id, data.fieldId);
  if (field.type !== "FILE_UPLOAD") throw new ValidationError("Only an upload question has a file name template.");
  const value = data.patch.uploadFileNameTemplate;
  const patch = value === undefined ? {} : { uploadFileNameTemplate: value === null || value.trim() === "" ? null : value };
  const merged = mergeFieldValidation(field.validation, patch);
  if (JSON.stringify(merged) === JSON.stringify(asJsonRecord(field.validation))) return;
  const scoped = getScopedDb(ctx);
  await scoped.$transaction(async (tx) => {
    await tx.formField.update({
      where: { id: field.id },
      data: { validation: toJsonOrDbNull(Object.keys(merged).length === 0 ? null : merged) },
    });
    await writeAudit(tx, ctx, {
      action: "FORM_FIELD_UPDATED",
      resource: "forms",
      resourceId: form.id,
      summary: "Changed the upload file name on a question of " + form.title,
    });
  });
}
