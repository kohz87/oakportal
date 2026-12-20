import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertFieldRemovable } from "./assert-field-removable";
import { loadFieldOrThrow } from "./load-field-or-throw";
import { loadFormOrThrow } from "./load-form-or-throw";
import { removeRepeatSection } from "./remove-repeat-section";
import { removeFormFieldSchema } from "./schemas";
import { writeFieldPositions } from "./write-field-positions";

// Removes a question and closes the gap in the order. Refused while another question's show or hide rule reads it. Answers already given to it are kept on the responses.
export async function removeFormField(ctx: Ctx, input: unknown): Promise<void> {
  const data = parseOrThrow(removeFormFieldSchema, input);
  await requirePermission(ctx, "forms", "update");
  const form = await loadFormOrThrow(ctx, data.formId);
  const field = await loadFieldOrThrow(ctx, form.id, data.fieldId);
  // A repeating section's marker goes with its partner, never alone (the questions inside stay).
  if (field.type === "PAGE_BREAK" && (field.inputType === "repeat_start" || field.inputType === "repeat_end")) {
    await removeRepeatSection(ctx, { formId: form.id, fieldId: field.id });
    return;
  }
  const scoped = getScopedDb(ctx);
  const others = await scoped.formField.findMany({ where: { formId: form.id, NOT: { id: field.id } }, select: { key: true, label: true, condition: true } });
  assertFieldRemovable(field, others);
  await scoped.$transaction(async (tx) => {
    await tx.formField.deleteMany({ where: { id: field.id, formId: form.id } });
    const remaining = await tx.formField.findMany({ where: { formId: form.id }, orderBy: { position: "asc" }, select: { id: true } });
    await writeFieldPositions(tx, form.id, remaining.map((row) => row.id));
    await writeAudit(tx, ctx, {
      action: "FORM_FIELD_REMOVED",
      resource: "forms",
      resourceId: form.id,
      summary: "Removed a question from " + form.title,
    });
  });
}
