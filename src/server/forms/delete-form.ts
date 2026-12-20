import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { formRefSchema } from "./form-ref-schema";
import { loadFormOrThrow } from "./load-form-or-throw";

// Moves an archived form to the recycle bin. Only an archived form can go; restoreForm brings it back in its saved status.
export async function deleteForm(ctx: Ctx, input: unknown): Promise<void> {
  const data = parseOrThrow(formRefSchema, input);
  await requirePermission(ctx, "forms", "delete");
  const before = await loadFormOrThrow(ctx, data.formId);
  if (before.status !== "ARCHIVED") throw new ValidationError("Archive the form first.");
  await getScopedDb(ctx).$transaction(async (tx) => {
    const form = await tx.form.update({
      where: { id: before.id },
      data: { deletedAt: new Date(), updatedById: ctx.userId },
    });
    await writeAudit(tx, ctx, {
      action: "FORM_DELETED",
      resource: "forms",
      resourceId: form.id,
      summary: "Moved form " + form.title + " to the recycle bin",
    });
  });
}
