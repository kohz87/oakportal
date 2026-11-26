import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { restoreRecordSchema } from "./schemas";

// Takes an archived template back out of the bin and makes it active again (archiving set isActive to false).
export async function restoreTemplate(ctx: Ctx, input: unknown) {
  const { id } = parseOrThrow(restoreRecordSchema, input);
  await requirePermission(ctx, "templates", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.documentTemplate.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!before) throw new NotFoundError("Deleted template not found.");
    await tx.documentTemplate.update({ where: { id }, data: { deletedAt: null, isActive: true } });
    await writeAudit(tx, ctx, {
      action: "TEMPLATE_RESTORED",
      resource: "templates",
      resourceId: id,
      summary: "Restored template " + before.name,
    });
    return { id };
  });
}
