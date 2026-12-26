import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { restoreRecordSchema } from "./schemas";

// Takes an archived template back out of the bin, on or off as it was. One that was off (a conversion nobody checked, a Word template that
// was replaced) must not come back on: only the switch dialog turns a template on.
export async function restoreTemplate(ctx: Ctx, input: unknown) {
  const { id } = parseOrThrow(restoreRecordSchema, input);
  await requirePermission(ctx, "templates", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.documentTemplate.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!before) throw new NotFoundError("This template is not in the recycle bin.");
    await tx.documentTemplate.update({ where: { id }, data: { deletedAt: null } });
    await writeAudit(tx, ctx, {
      action: "TEMPLATE_RESTORED",
      resource: "templates",
      resourceId: id,
      summary: "Restored template " + before.name,
    });
    return { id };
  });
}
