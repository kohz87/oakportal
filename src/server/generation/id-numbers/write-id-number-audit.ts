import { writeAudit } from "@/lib/audit/write-audit";
import type { AuditClient } from "@/lib/audit/audit-client";
import type { Ctx } from "@/lib/ctx/types";

export const ID_NUMBERS_INCLUDED_ACTION = "GENERATION_ID_NUMBERS_INCLUDED";

// One audit entry per generation run that printed full ID numbers. It names the fields and the count, never the values. A retry or a
// first run that already has its entry adds nothing; a regeneration (regenerated) writes another. Nothing is written when count is 0.
export async function writeIdNumberAudit(
  tx: AuditClient & { auditLog: { findFirst(args: { where: Record<string, unknown>; select: { id: true } }): PromiseLike<{ id: string } | null> } },
  ctx: Ctx,
  input: { batchId: string; fields: string[]; count: number; regenerated: boolean },
): Promise<void> {
  if (input.count === 0) return;
  if (!input.regenerated) {
    const existing = await tx.auditLog.findFirst({
      where: { workspaceId: ctx.workspaceId, action: ID_NUMBERS_INCLUDED_ACTION, resourceId: input.batchId },
      select: { id: true },
    });
    if (existing) return;
  }
  await writeAudit(tx, ctx, {
    action: ID_NUMBERS_INCLUDED_ACTION,
    resource: "generation",
    resourceId: input.batchId,
    summary: "Included " + input.count + " ID number" + (input.count === 1 ? "" : "s") + " in the documents",
    after: { fields: [...input.fields].sort(), count: input.count },
  });
}
