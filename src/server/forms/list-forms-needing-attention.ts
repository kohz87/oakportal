import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export interface FormNeedingAttention {
  id: string;
  title: string;
  /** Live responses with an unresolved AI warning (usually imported). */
  flaggedResponses: number;
  /** Published with no questions, so the form asks nothing. */
  noQuestions: boolean;
}

// The live forms with at least one reason to look: unresolved AI warnings on live responses, or published with no questions. Sorted by title.
export async function listFormsNeedingAttention(ctx: Ctx): Promise<FormNeedingAttention[]> {
  await requirePermission(ctx, "forms", "read");
  const db = getScopedDb(ctx);
  const forms = await db.form.findMany({
    where: { deletedAt: null },
    select: { id: true, title: true, status: true },
  });
  const withQuestions = new Set((await db.formField.groupBy({ by: ["formId"], _count: { _all: true } })).map((row) => row.formId));
  const flagged = await db.formSubmission.groupBy({
    by: ["formId"],
    where: { hasUnresolvedAiWarning: true, deletedAt: null },
    _count: { _all: true },
  });
  const flaggedByForm = new Map(flagged.map((row) => [row.formId, row._count._all]));
  return forms
    .map((form) => ({
      id: form.id,
      title: form.title,
      flaggedResponses: flaggedByForm.get(form.id) ?? 0,
      noQuestions: form.status === "PUBLISHED" && !withQuestions.has(form.id),
    }))
    .filter((form) => form.flaggedResponses > 0 || form.noQuestions)
    .sort((a, b) => a.title.localeCompare(b.title));
}
