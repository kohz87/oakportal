import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertFormTitleFree } from "@/server/forms/assert-form-title-free";
import { restoreRecordSchema } from "./schemas";

// Takes a deleted form back out of the bin. It comes back in its saved status (draft, published or archived).
// Refused while another form has the same name, the same rule as creating one.
export async function restoreForm(ctx: Ctx, input: unknown) {
  const { id } = parseOrThrow(restoreRecordSchema, input);
  await requirePermission(ctx, "forms", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.form.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!before) throw new NotFoundError("Deleted form not found.");
    try {
      await assertFormTitleFree(tx, ctx.workspaceId, before.title, id);
    } catch (err) {
      if (!(err instanceof ValidationError)) throw err;
      throw new ValidationError('Another form is already called "' + before.title + '". Rename that form first, then restore this one.');
    }
    await tx.form.update({ where: { id }, data: { deletedAt: null } });
    await writeAudit(tx, ctx, {
      action: "FORM_RESTORED",
      resource: "forms",
      resourceId: id,
      summary: "Restored form " + before.title,
    });
    return { id };
  });
}
