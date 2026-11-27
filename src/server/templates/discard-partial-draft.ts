import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { requirePersonWriter } from "./require-person-writer";

// Drops the unpublished draft. The published partial is untouched.
export async function discardPartialDraft(ctx: Ctx, partialId: string): Promise<void> {
  requirePersonWriter(ctx);
  await requirePermission(ctx, "partials", "update");
  await getScopedDb(ctx).$transaction(async (tx) => {
    const draft = await tx.templatePartialDraft.findFirst({ where: { partialId }, select: { id: true, name: true } });
    if (!draft) throw new NotFoundError("There is no draft to discard.");
    await tx.templatePartialDraft.delete({ where: { id: draft.id } });
    await writeAudit(tx, ctx, {
      action: "PARTIAL_DRAFT_DISCARDED",
      resource: "partials",
      resourceId: partialId,
      summary: "Discarded the draft of partial " + draft.name,
    });
  });
}
