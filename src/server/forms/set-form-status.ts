import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { FormStatus } from "@/generated/prisma/enums";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadFormOrThrow } from "./load-form-or-throw";

// Moves a form between draft, published and archived. Publishing needs at least one question.
export async function setFormStatus(ctx: Ctx, formId: string, status: FormStatus) {
  await requirePermission(ctx, "forms", "update");
  const existing = await loadFormOrThrow(ctx, formId);
  if (status === "PUBLISHED") {
    const questions = await getScopedDb(ctx).formField.count({ where: { formId } });
    if (questions === 0) throw new ValidationError("Add at least one question before publishing.");
  }
  return getScopedDb(ctx).$transaction(async (tx) => {
    const form = await tx.form.update({
      where: { id: existing.id },
      data: { status, updatedById: ctx.userId },
    });
    await writeAudit(tx, ctx, {
      action: status === "PUBLISHED" ? "FORM_PUBLISHED" : "FORM_STATUS_CHANGED",
      resource: "forms",
      resourceId: form.id,
      summary: "Set " + form.title + " to " + status.toLowerCase(),
    });
    return form;
  });
}
