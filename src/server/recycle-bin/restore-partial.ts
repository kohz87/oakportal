import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { RestoredWith } from "@/lib/templates/gone/restored-text";
import { lockEverything } from "../templates/clear/lock-everything";
import { restorePrintedSections } from "./restore-printed-sections";
import { restoreRecordSchema } from "./schemas";

// Takes a section back out of the bin, with the ones inside it.
export async function restorePartial(ctx: Ctx, input: unknown): Promise<{ id: string } & RestoredWith> {
  const { id } = parseOrThrow(restoreRecordSchema, input);
  await requirePermission(ctx, "partials", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    await lockEverything(tx, ctx.workspaceId);
    const before = await tx.templatePartial.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!before) throw new NotFoundError("This section is not in the recycle bin.");
    await tx.templatePartial.update({ where: { id }, data: { deletedAt: null } });
    await writeAudit(tx, ctx, {
      action: "PARTIAL_RESTORED",
      resource: "partials",
      resourceId: id,
      summary: "Restored section " + before.name,
    });
    return { id, ...(await restorePrintedSections(tx, ctx, { templateIds: [], sectionIds: [id] })) };
  });
}
