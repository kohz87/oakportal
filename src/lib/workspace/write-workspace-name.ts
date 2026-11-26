import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { NotFoundError } from "@/lib/errors";

// Renames the workspace (the firm name that documents show). Workspace is an identity table, so the raw client is used
// here and nowhere else for writes. The audit entry is written in the same transaction, and an unchanged name writes nothing.
export async function writeWorkspaceName(ctx: Ctx, name: string): Promise<{ before: string; after: string }> {
  return db.$transaction(async (tx) => {
    const current = await tx.workspace.findUnique({ where: { id: ctx.workspaceId }, select: { name: true } });
    if (!current) throw new NotFoundError("Workspace not found.");
    if (current.name === name) return { before: current.name, after: name };
    await tx.workspace.update({ where: { id: ctx.workspaceId }, data: { name } });
    await writeAudit(tx, ctx, {
      action: "WORKSPACE_RENAMED",
      resource: "workspace",
      resourceId: ctx.workspaceId,
      summary: "Renamed the workspace to " + name,
      before: { name: current.name },
      after: { name },
    });
    return { before: current.name, after: name };
  });
}
