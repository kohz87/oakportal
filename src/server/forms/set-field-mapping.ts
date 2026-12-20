import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertChoicesMappable } from "./assert-choices-mappable";
import { readOptionsColumn } from "@/server/forms/read-options-column";
import { readStoredList } from "@/lib/forms/options/read-stored-list";
import { toFieldOptionsJson } from "./to-field-options-json";
import { loadFieldOrThrow } from "./load-field-or-throw";
import { loadFormOrThrow } from "./load-form-or-throw";
import type { MappingTarget } from "./mapping-targets";
import { setFieldMappingSchema } from "./schemas";

// Maps a question onto a record field, or clears the mapping. One record field can be mapped by one question only.
export async function setFieldMapping(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(setFieldMappingSchema, input);
  await requirePermission(ctx, "forms", "update");
  const form = await loadFormOrThrow(ctx, data.formId);
  const field = await loadFieldOrThrow(ctx, form.id, data.fieldId);
  const mapTo = data.mapTo as MappingTarget | null;
  if (mapTo === "contact.idNumber" && field.type !== "SHORT_TEXT") {
    throw new ValidationError("Only a short text question can hold an ID number.", { mapTo: ["Choose a short text question."] });
  }
  if (mapTo) {
    const siblings = await getScopedDb(ctx).formField.findMany({ where: { formId: form.id, NOT: { id: field.id } }, select: { options: true } });
    if (siblings.some((sibling) => readOptionsColumn(sibling.options).mapTo === mapTo)) {
      throw new ConflictError("Another question already maps to this field.");
    }
  }
  const current = readOptionsColumn(field.options);
  if (mapTo && mapTo !== current.mapTo) assertChoicesMappable(current.entries, field.type);
  const options = toFieldOptionsJson({ stored: readStoredList(field.options), mapTo, presetId: current.presetId });
  return getScopedDb(ctx).$transaction(async (tx) => {
    const updated = await tx.formField.update({ where: { id: field.id }, data: { options } });
    await writeAudit(tx, ctx, {
      action: "FORM_FIELD_MAPPED",
      resource: "forms",
      resourceId: form.id,
      summary: "Changed the record mapping for a question on " + form.title,
    });
    return updated;
  });
}
