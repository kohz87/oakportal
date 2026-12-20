import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { completionPercent } from "./completion-percent";
import { SAVED_DRAFTS_ONLY } from "./saved-drafts-only";

// Completion per form: finished responses against everyone who opened the link or saved a draft that has not expired. A form with
// nobody has no entry. Used for the percentage pill on the forms list.
export async function listFormCompletion(ctx: Ctx): Promise<Map<string, number>> {
  await requirePermission(ctx, "forms", "read");
  const scoped = getScopedDb(ctx);
  const [forms, drafts] = await Promise.all([
    scoped.form.findMany({ where: { deletedAt: null }, select: { id: true, submissionsCount: true, viewsCount: true } }),
    scoped.formDraft.findMany({ where: { expiresAt: { gt: new Date() }, ...SAVED_DRAFTS_ONLY }, select: { formId: true } }),
  ]);
  const draftCounts = new Map<string, number>();
  for (const draft of drafts) draftCounts.set(draft.formId, (draftCounts.get(draft.formId) ?? 0) + 1);
  const result = new Map<string, number>();
  for (const form of forms) {
    const percent = completionPercent(form.submissionsCount, draftCounts.get(form.id) ?? 0, form.viewsCount);
    if (percent !== null) result.set(form.id, percent);
  }
  return result;
}
