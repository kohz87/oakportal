import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { requirePersonActor } from "./require-person-actor";

// Clears the logo. The stored file stays in storage (it may still be referenced by an older document).
export async function removeWorkspaceLogo(ctx: Ctx): Promise<{ removed: boolean }> {
  requirePersonActor(ctx);
  await requirePermission(ctx, "workspace", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const current = await tx.workspaceLetterhead.findFirst({ select: { logoFileId: true } });
    if (!current?.logoFileId) return { removed: false };
    await tx.workspaceLetterhead.updateMany({ where: {}, data: { logoFileId: null } });
    await writeAudit(tx, ctx, {
      action: "WORKSPACE_LOGO_REMOVED",
      resource: "workspace",
      summary: "Removed the workspace logo",
      before: { logoFileId: current.logoFileId },
      after: { logoFileId: null },
    });
    return { removed: true };
  });
}
