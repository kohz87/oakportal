import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { restoreRecordSchema } from "./schemas";

// Takes a deleted form back out of the bin. It comes back in its saved status (draft, published or archived).
export async function restoreForm(ctx: Ctx, input: unknown) {
  const { id } = parseOrThrow(restoreRecordSchema, input);
  await requirePermission(ctx, "forms", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.form.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!before) throw new NotFoundError("Deleted form not found.");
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
