import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadFormOrThrow } from "./load-form-or-throw";
import { updateFormSettingsSchema } from "./schemas";

// Changes the name, description and tags of a form. The public link and its fields are not touched.
export async function updateFormSettings(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(updateFormSettingsSchema, input);
  await requirePermission(ctx, "forms", "update");
  const before = await loadFormOrThrow(ctx, data.formId);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const form = await tx.form.update({
      where: { id: before.id },
      data: { title: data.title, description: data.description, tags: data.tags, updatedById: ctx.userId },
    });
    await writeAudit(tx, ctx, {
      action: "FORM_UPDATED",
      resource: "forms",
      resourceId: form.id,
      summary: "Updated form " + form.title,
    });
    return form;
  });
}
