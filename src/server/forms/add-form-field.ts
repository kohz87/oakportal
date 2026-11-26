import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { newId } from "@/lib/ids/new-id";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { ensureUniqueFieldKey } from "./ensure-unique-field-key";
import { loadFormOrThrow } from "./load-form-or-throw";
import { toFieldOptionsJson } from "./to-field-options-json";
import { addFormFieldSchema } from "./schemas";
import { toFieldKey } from "./to-field-key";

// Adds a question at the end of the form. Its answer key is made from the label and kept unique in the form.
export async function addFormField(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(addFormFieldSchema, input);
  await requirePermission(ctx, "forms", "update");
  const form = await loadFormOrThrow(ctx, data.formId);
  const key = await ensureUniqueFieldKey(ctx, form.id, toFieldKey(data.label));
  const scoped = getScopedDb(ctx);
  const last = await scoped.formField.findFirst({ where: { formId: form.id }, orderBy: { position: "desc" }, select: { position: true } });
  return scoped.$transaction(async (tx) => {
    const field = await tx.formField.create({
      data: {
        id: newId(),
        workspaceId: ctx.workspaceId,
        formId: form.id,
        type: data.type,
        label: data.label,
        key,
        isRequired: data.isRequired,
        options: toFieldOptionsJson({ choices: data.choices, mapTo: null, presetId: null }),
        position: (last?.position ?? 0) + 1,
      },
    });
    await writeAudit(tx, ctx, {
      action: "FORM_FIELD_ADDED",
      resource: "forms",
      resourceId: form.id,
      summary: "Added question \"" + data.label + "\" to " + form.title,
    });
    return field;
  });
}
