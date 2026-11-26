import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { draftRefSchema } from "./schemas";

// Deletes a saved draft and its resume link. Uploads it held are removed with it.
export async function deleteDraft(ctx: Ctx, input: unknown): Promise<void> {
  const data = parseOrThrow(draftRefSchema, input);
  await requirePermission(ctx, "forms", "delete");
  const scoped = getScopedDb(ctx);
  await scoped.$transaction(async (tx) => {
    const removed = await tx.formDraft.deleteMany({ where: { id: data.draftId, formId: data.formId } });
    if (removed.count === 0) throw new NotFoundError("Draft not found");
    await writeAudit(tx, ctx, {
      action: "FORM_DRAFT_DELETED",
      resource: "forms",
      resourceId: data.formId,
      summary: "Deleted a saved form draft",
    });
  });
}
