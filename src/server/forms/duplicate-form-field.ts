import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { readInputType } from "@/lib/forms/input-type";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { newId } from "@/lib/ids/new-id";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertIdFieldStaysEncrypted } from "./assert-id-field-stays-encrypted";
import { duplicateFormFieldSchema } from "./duplicate-form-field-schema";
import { ensureUniqueFieldKey } from "./ensure-unique-field-key";
import { loadFieldOrThrow } from "./load-field-or-throw";
import { loadFormOrThrow } from "./load-form-or-throw";
import { toJsonOrDbNull } from "./to-json-or-db-null";
import { writeFieldPositions } from "./write-field-positions";

const COPY_SUFFIX = " (copy)";
const LABEL_MAX = 1000;
// Room for the "_2" style suffix that keeps the copy's key unique, inside the 64-character key limit.
const KEY_BASE_MAX = 60;

// Copies a question and puts the copy right below the original. The stored columns are copied raw (choices, rules and
// validation are not resolved). The label gets " (copy)", the key is made unique, and the record mapping is cleared, since a
// mapping is unique per form. A whole repeating section is not copied.
export async function duplicateFormField(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(duplicateFormFieldSchema, input);
  await requirePermission(ctx, "forms", "update");
  const form = await loadFormOrThrow(ctx, data.formId);
  const field = await loadFieldOrThrow(ctx, form.id, data.fieldId);
  const marker = readInputType(field.inputType);
  if (marker === "repeat_start" || marker === "repeat_end") {
    throw new ValidationError("Copying a whole repeating section is not available yet.");
  }
  const key = await ensureUniqueFieldKey(ctx, form.id, field.key.slice(0, KEY_BASE_MAX));
  // A block with no label (a text block, a page break) keeps none: clients can see a block's label.
  const label = field.label === null || field.label === "" ? field.label : field.label.slice(0, LABEL_MAX - COPY_SUFFIX.length) + COPY_SUFFIX;
  const stored = asJsonRecord(field.options);
  const options = "mapTo" in stored ? { ...stored, mapTo: null } : field.options;
  assertIdFieldStaysEncrypted(field, { type: field.type, key, label, options });
  const copyId = newId();
  const scoped = getScopedDb(ctx);

  return scoped.$transaction(async (tx) => {
    const rows = await tx.formField.findMany({
      where: { formId: form.id },
      orderBy: [{ position: "asc" }, { id: "asc" }],
      select: { id: true },
    });
    const ids = rows.map((row) => row.id);
    ids.splice(ids.indexOf(field.id) + 1, 0, copyId);
    const copy = await tx.formField.create({
      data: {
        id: copyId,
        workspaceId: ctx.workspaceId,
        formId: form.id,
        optionPresetId: field.optionPresetId,
        type: field.type,
        label,
        key,
        placeholder: field.placeholder,
        subtext: field.subtext,
        helpText: field.helpText,
        inputType: field.inputType,
        options: toJsonOrDbNull(options),
        validation: toJsonOrDbNull(field.validation),
        condition: toJsonOrDbNull(field.condition),
        isRequired: field.isRequired,
        hideLabel: field.hideLabel,
        isReadOnly: field.isReadOnly,
        layoutWidth: field.layoutWidth,
        position: field.position,
      },
    });
    await writeFieldPositions(tx, form.id, ids);
    await writeAudit(tx, ctx, { action: "FORM_FIELD_ADDED", resource: "forms", resourceId: form.id, summary: "Duplicated a question on " + form.title });
    return copy;
  });
}
