import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertAllowedInSection } from "./repeat/assert-allowed-in-section";
import { assertSectionsPaired } from "./repeat/assert-sections-paired";
import { assertConditionOrderNotWorse } from "./assert-condition-order-not-worse";
import { loadFormOrThrow } from "./load-form-or-throw";
import { reorderFormFieldsSchema } from "./schemas";
import { writeFieldPositions } from "./write-field-positions";

// Sets the question order to the ids given. The list must be exactly the form's questions, or the builder is stale.
export async function reorderFormFields(ctx: Ctx, input: unknown): Promise<void> {
  const data = parseOrThrow(reorderFormFieldsSchema, input);
  await requirePermission(ctx, "forms", "update");
  const form = await loadFormOrThrow(ctx, data.formId);
  const current = await getScopedDb(ctx).formField.findMany({ where: { formId: form.id }, select: { id: true, key: true, condition: true, type: true, inputType: true, label: true, position: true } });
  const known = new Set(current.map((row) => row.id));
  const requested = new Set(data.fieldIds);
  if (requested.size !== data.fieldIds.length || known.size !== requested.size || data.fieldIds.some((id) => !known.has(id))) {
    throw new ConflictError("The question list changed. Reload the builder and try again.");
  }
  const positions = new Map(data.fieldIds.map((id, index) => [id, index]));
  // Only a rule this order newly breaks is refused, so a form that was already out of order can still be rearranged.
  assertConditionOrderNotWorse(
    current,
    current.map((row) => ({ key: row.key, position: positions.get(row.id) ?? 0, condition: row.condition })),
  );
  // A move must not leave a repeating section without its start or end, nor put an upload, signature or name check inside one.
  const byId = new Map(current.map((row) => [row.id, row]));
  const before = [...current].sort((a, b) => a.position - b.position);
  const after = data.fieldIds.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
  assertSectionsPaired(before, after);
  assertAllowedInSection(before, after);
  await getScopedDb(ctx).$transaction(async (tx) => {
    await writeFieldPositions(tx, form.id, data.fieldIds);
    await writeAudit(tx, ctx, {
      action: "FORM_FIELDS_REORDERED",
      resource: "forms",
      resourceId: form.id,
      summary: "Reordered the questions on " + form.title,
    });
  });
}
