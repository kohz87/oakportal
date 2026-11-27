import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { draftExpiresAt } from "./draft-expiry";
import { draftRefSchema } from "./schemas";

// Gives a saved draft that is still live a fresh 30 days from today. Returns the new expiry.
export async function extendDraft(ctx: Ctx, input: unknown): Promise<Date> {
  const data = parseOrThrow(draftRefSchema, input);
  await requirePermission(ctx, "forms", "update");
  const expiresAt = draftExpiresAt(new Date());
  await getScopedDb(ctx).$transaction(async (tx) => {
    const draft = await tx.formDraft.findFirst({ where: { id: data.draftId, formId: data.formId }, select: { expiresAt: true } });
    if (!draft) throw new NotFoundError("Draft not found");
    // An expired draft may already be cleaned up or answered by a newer one, and a form that is not live has no use for drafts.
    if (draft.expiresAt.getTime() <= Date.now()) throw new ConflictError("This draft has expired and cannot be extended.");
    const form = await tx.form.findFirst({ where: { id: data.formId, deletedAt: null }, select: { status: true } });
    if (!form || form.status === "ARCHIVED") throw new ConflictError("This form is archived or deleted, so its drafts cannot be extended.");
    const changed = await tx.formDraft.updateMany({ where: { id: data.draftId, formId: data.formId }, data: { expiresAt } });
    if (changed.count === 0) throw new NotFoundError("Draft not found");
    await writeAudit(tx, ctx, {
      action: "FORM_DRAFT_EXTENDED",
      resource: "forms",
      resourceId: data.formId,
      summary: "Extended a saved form draft by 30 days",
    });
  });
  return expiresAt;
}
