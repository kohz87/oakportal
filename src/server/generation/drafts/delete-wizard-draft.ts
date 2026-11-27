import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { writeAudit } from "@/lib/audit/write-audit";
import { requirePermission } from "@/lib/permissions/require-permission";

// Removes one of the person's own drafts: by hand from the drafts list, or once the documents have been generated.
export async function deleteWizardDraft(ctx: Ctx, id: string, reason: "deleted" | "generated" = "deleted"): Promise<void> {
  if (ctx.userId === null) throw new PermissionError("Sign in to delete a draft.");
  const userId = ctx.userId;
  await requirePermission(ctx, "generation", "create");
  await getScopedDb(ctx).$transaction(async (tx) => {
    const row = await tx.generationWizardDraft.findFirst({ where: { id, userId }, select: { id: true, title: true } });
    if (!row) throw new NotFoundError("Draft not found.");
    await tx.generationWizardDraft.delete({ where: { id: row.id } });
    await writeAudit(tx, ctx, {
      action: reason === "generated" ? "WIZARD_DRAFT_COMPLETED" : "WIZARD_DRAFT_DELETED",
      resource: "generation",
      resourceId: row.id,
      summary: (reason === "generated" ? "Removed the draft after generating: " : "Deleted a generation draft: ") + row.title,
    });
  });
}
