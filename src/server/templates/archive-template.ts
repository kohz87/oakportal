import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { WriteResult } from "@/lib/proposals/write-result";
import { requirePersonWriter } from "./require-person-writer";

// Archives a template (soft delete). Generated documents keep their own copy of the wording.
// Whether it was on stays noted, so a restore puts it back as it was. first runs in the same transaction, before anything is read: it takes the locks a caller
// needs and throws when the template must stay.
export async function archiveTemplate(ctx: Ctx, id: string, first?: (tx: ScopedTx) => Promise<void>): Promise<WriteResult<{ id: string }>> {
  requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "delete");
  await getScopedDb(ctx).$transaction(async (tx) => {
    await first?.(tx);
    const existing = await tx.documentTemplate.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new NotFoundError("Template not found.");
    await tx.documentTemplate.update({ where: { id }, data: { deletedAt: new Date() } });
    await writeAudit(tx, ctx, {
      action: "TEMPLATE_ARCHIVED",
      resource: "templates",
      resourceId: id,
      summary: "Moved template " + existing.name + " to the recycle bin",
    });
  });
  return { kind: "done", value: { id } };
}
