import { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { newId } from "@/lib/ids/new-id";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { NotFoundError } from "@/lib/errors";
import { writeFieldPositions } from "./write-field-positions";
import { requirePermission } from "@/lib/permissions/require-permission";
import { ensureUniqueFieldKey } from "./ensure-unique-field-key";
import { loadFormOrThrow } from "./load-form-or-throw";
import { toFieldOptionsJson } from "./to-field-options-json";
import { addFormFieldSchema } from "./schemas";
import { toFieldKey } from "./to-field-key";

// Adds a question at the end of the form, or directly below the question named in afterFieldId. Its answer key is made from the label and kept unique in the form.
export async function addFormField(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(addFormFieldSchema, input);
  await requirePermission(ctx, "forms", "update");
  const form = await loadFormOrThrow(ctx, data.formId);
  const key = await ensureUniqueFieldKey(ctx, form.id, toFieldKey(data.label));
  const scoped = getScopedDb(ctx);
  // A question fed by a list keeps the link, not a copy (as when the list is chosen in the question's own panel): later changes to the list reach it.
  if (data.presetId !== undefined && !(await scoped.formOptionPreset.findFirst({ where: { id: data.presetId }, select: { id: true } }))) {
    throw new NotFoundError("That list was not found.");
  }
  const rows = await scoped.formField.findMany({ where: { formId: form.id }, orderBy: { position: "asc" }, select: { id: true, position: true } });
  const after = data.afterFieldId === undefined ? rows.length - 1 : rows.findIndex((row) => row.id === data.afterFieldId);
  if (after < -1 || (data.afterFieldId !== undefined && after < 0)) throw new NotFoundError("Question not found");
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
        options: data.presetId === undefined ? toFieldOptionsJson({ stored: data.choices, mapTo: null, presetId: null }) : Prisma.DbNull,
        ...(data.presetId === undefined ? {} : { optionPresetId: data.presetId }),
        position: (rows.at(-1)?.position ?? 0) + 1,
      },
    });
    // A question added below another goes into the order there and the ones after it move down; added last, it is already in place.
    if (after < rows.length - 1) {
      const order = rows.map((row) => row.id);
      order.splice(after + 1, 0, field.id);
      await writeFieldPositions(tx, form.id, order);
    }
    await writeAudit(tx, ctx, {
      action: "FORM_FIELD_ADDED",
      resource: "forms",
      resourceId: form.id,
      summary: "Added question \"" + data.label + "\" to " + form.title,
    });
    return field;
  });
}
