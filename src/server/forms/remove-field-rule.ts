import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadFieldOrThrow } from "./load-field-or-throw";
import { loadFormOrThrow } from "./load-form-or-throw";
import { removeFormFieldSchema } from "./schemas";
import { toJsonOrDbNull } from "./to-json-or-db-null";
import { isImportedRule } from "./rules/is-imported-rule";

// Removes an imported show or hide rule on purpose, so the question always shows. The only way to clear a rule that came
// from Oakcloud; a plain save keeps it. Audited.
export async function removeFieldRule(ctx: Ctx, input: unknown): Promise<void> {
  const data = parseOrThrow(removeFormFieldSchema, input);
  await requirePermission(ctx, "forms", "update");
  const form = await loadFormOrThrow(ctx, data.formId);
  const field = await loadFieldOrThrow(ctx, form.id, data.fieldId);
  if (!isImportedRule(field.condition)) throw new ValidationError("This question has no imported rule to remove.");
  const scoped = getScopedDb(ctx);
  await scoped.$transaction(async (tx) => {
    await tx.formField.update({ where: { id: field.id }, data: { condition: toJsonOrDbNull(null) } });
    await writeAudit(tx, ctx, {
      action: "FORM_FIELD_RULE_REMOVED",
      resource: "forms",
      resourceId: form.id,
      summary: 'Removed the imported show or hide rule from "' + (field.label || "Untitled question") + '" on ' + form.title,
    });
  });
}
