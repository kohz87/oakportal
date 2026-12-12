import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { NotFoundError } from "@/lib/errors";

// Saves the "Always send a copy to" list. The audit entry is written in the same transaction; an unchanged list writes nothing.
export async function writeEsigningCcEmails(ctx: Ctx, next: string[]): Promise<string[]> {
  return db.$transaction(async (tx) => {
    const current = await tx.workspace.findUnique({ where: { id: ctx.workspaceId }, select: { esigningCcEmails: true } });
    if (!current) throw new NotFoundError("Workspace not found.");
    if (JSON.stringify(current.esigningCcEmails) === JSON.stringify(next)) return next;
    await tx.workspace.update({ where: { id: ctx.workspaceId }, data: { esigningCcEmails: next } });
    await writeAudit(tx, ctx, {
      action: "WORKSPACE_ESIGNING_CC_UPDATED",
      resource: "workspace",
      resourceId: ctx.workspaceId,
      summary: "Changed who always gets a copy of envelopes",
      before: { emails: current.esigningCcEmails },
      after: { emails: next },
    });
    return next;
  });
}
