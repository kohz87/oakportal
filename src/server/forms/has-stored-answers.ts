import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// True when the form has any response or saved draft. Answers are stored under each question's key and type, so the key and
// the answer shape cannot change once there are any.
export async function hasStoredAnswers(ctx: Ctx, formId: string): Promise<boolean> {
  const scoped = getScopedDb(ctx);
  const [responses, drafts] = await Promise.all([
    scoped.formSubmission.count({ where: { formId } }),
    scoped.formDraft.count({ where: { formId } }),
  ]);
  return responses + drafts > 0;
}
