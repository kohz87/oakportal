import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { extendDayEnd } from "./extend-day-end";
import { extendDraftSchema } from "./schemas";

// The furthest a draft may be extended from today.
const MAX_EXTENSION_DAYS = 365;

// Gives a saved draft that is still live a later last day (the end of the chosen day, Singapore time) with a reason kept in the
// audit history. The new day must be later than the current one. Returns the new expiry.
export async function extendDraft(ctx: Ctx, input: unknown): Promise<Date> {
  const data = parseOrThrow(extendDraftSchema, input);
  await requirePermission(ctx, "forms", "update");
  const expiresAt = extendDayEnd(data.expiresOn);
  // By calendar day, the same rule as the date box: today (Singapore) + 365 is the last day allowed.
  if (data.expiresOn > shiftDayKey(singaporeDayKey(new Date()), MAX_EXTENSION_DAYS)) throw new ValidationError("Choose a date within a year from today.");
  await getScopedDb(ctx).$transaction(async (tx) => {
    const draft = await tx.formDraft.findFirst({ where: { id: data.draftId, formId: data.formId }, select: { expiresAt: true } });
    if (!draft) throw new NotFoundError("Draft not found");
    // An expired draft may already be cleaned up or answered by a newer one, and a form that is not live has no use for drafts.
    if (draft.expiresAt.getTime() <= Date.now()) throw new ConflictError("This draft has expired and cannot be extended.");
    if (expiresAt.getTime() <= draft.expiresAt.getTime()) throw new ValidationError("Choose a day after the draft's current last day.");
    const form = await tx.form.findFirst({ where: { id: data.formId, deletedAt: null }, select: { status: true } });
    if (!form || form.status === "ARCHIVED") throw new ConflictError("This form is archived or deleted, so its drafts cannot be extended.");
    const changed = await tx.formDraft.updateMany({ where: { id: data.draftId, formId: data.formId }, data: { expiresAt } });
    if (changed.count === 0) throw new NotFoundError("Draft not found");
    await writeAudit(tx, ctx, {
      action: "FORM_DRAFT_EXTENDED",
      resource: "forms",
      resourceId: data.formId,
      summary: "Extended a saved form draft",
      before: { draftId: data.draftId, expiresAt: draft.expiresAt.toISOString() },
      after: { draftId: data.draftId, expiresAt: expiresAt.toISOString(), reason: data.reason },
    });
  });
  return expiresAt;
}
