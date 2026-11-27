import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { completionPercent } from "./completion-percent";

// Completion per form: finished responses against finished plus saved drafts that have not expired. A form with
// neither has no entry. Used for the percentage pill on the forms list.
export async function listFormCompletion(ctx: Ctx): Promise<Map<string, number>> {
  await requirePermission(ctx, "forms", "read");
  const scoped = getScopedDb(ctx);
  const [forms, drafts] = await Promise.all([
    scoped.form.findMany({ where: { deletedAt: null }, select: { id: true, submissionsCount: true } }),
    scoped.formDraft.findMany({ where: { expiresAt: { gt: new Date() } }, select: { formId: true } }),
  ]);
  const draftCounts = new Map<string, number>();
  for (const draft of drafts) draftCounts.set(draft.formId, (draftCounts.get(draft.formId) ?? 0) + 1);
  const result = new Map<string, number>();
  for (const form of forms) {
    const percent = completionPercent(form.submissionsCount, draftCounts.get(form.id) ?? 0);
    if (percent !== null) result.set(form.id, percent);
  }
  return result;
}
