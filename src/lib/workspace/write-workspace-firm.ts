import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { NotFoundError } from "@/lib/errors";

export type FirmDetails = { firmAddress: string | null; firmUen: string | null };

// Saves the firm address and UEN that documents show. Workspace is an identity table, so the raw client is used here
// (like write-workspace-name.ts). The audit entry is written in the same transaction; unchanged details write nothing.
export async function writeWorkspaceFirm(ctx: Ctx, next: FirmDetails): Promise<FirmDetails> {
  return db.$transaction(async (tx) => {
    const current = await tx.workspace.findUnique({ where: { id: ctx.workspaceId }, select: { firmAddress: true, firmUen: true } });
    if (!current) throw new NotFoundError("Workspace not found.");
    if (current.firmAddress === next.firmAddress && current.firmUen === next.firmUen) return next;
    await tx.workspace.update({ where: { id: ctx.workspaceId }, data: next });
    await writeAudit(tx, ctx, {
      action: "WORKSPACE_FIRM_UPDATED",
      resource: "workspace",
      resourceId: ctx.workspaceId,
      summary: "Changed the firm address and UEN",
      before: current,
      after: next,
    });
    return next;
  });
}
