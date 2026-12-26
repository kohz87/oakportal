import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { restoreRecordSchema } from "./schemas";

// Takes a section back out of the bin.
export async function restorePartial(ctx: Ctx, input: unknown) {
  const { id } = parseOrThrow(restoreRecordSchema, input);
  await requirePermission(ctx, "partials", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.templatePartial.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!before) throw new NotFoundError("This section is not in the recycle bin.");
    await tx.templatePartial.update({ where: { id }, data: { deletedAt: null } });
    await writeAudit(tx, ctx, {
      action: "PARTIAL_RESTORED",
      resource: "partials",
      resourceId: id,
      summary: "Restored section " + before.name,
    });
    return { id };
  });
}
