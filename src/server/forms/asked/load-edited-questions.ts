import type { FormField } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { questionsTouchedSince } from "./questions-touched-since";

export interface EditedQuestions {
  /** Questions known to have been reworded after the response was sent: the audit log says so. */
  edited: Set<string>;
  /** Something else on the form changed since, and nobody can say whether it was wording. */
  maybeEdited: boolean;
}

// For a response with no stored wording: what is known about edits made after it. A question's updatedAt also moves when questions are
// reordered or a rule changes, so by itself it only gives "maybe". Audit entries written since 25 Dec 2026 name the question that was reworded
// (see saveFormField), so those are certain; older entries name nothing.
export async function loadEditedQuestions(ctx: Ctx, input: { formId: string; submittedAt: Date; answers: Record<string, unknown>; today: readonly FormField[] }): Promise<EditedQuestions> {
  const { submittedAt, today } = input;
  const touched = await questionsTouchedSince(ctx, { questions: today, since: submittedAt, answers: input.answers });
  if (touched.length === 0) return { edited: new Set(), maybeEdited: false };
  const entries = await getScopedDb(ctx).auditLog.findMany({
    where: { resource: "forms", resourceId: input.formId, action: "FORM_FIELD_UPDATED", at: { gt: submittedAt } },
    select: { before: true },
  });
  const edited = new Set(entries.flatMap((entry) => { const key = asJsonRecord(entry.before).question; return typeof key === "string" ? [key] : []; }));
  return { edited, maybeEdited: touched.some((field) => !edited.has(field.key)) };
}
