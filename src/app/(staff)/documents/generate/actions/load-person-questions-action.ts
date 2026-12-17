"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { loadPersonQuestions } from "@/server/generation/person-answers/load-person-questions";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// The people lists the chosen Word templates ask for, their per-person questions, and who can be picked in each chosen company.
export async function loadPersonQuestionsAction(input: { templateIds: string[]; companyIds: string[] }): Promise<ActionResult<{ sections: PersonQuestionSection[] }>> {
  try {
    const ctx = await requireCtx();
    const templateIds = Array.isArray(input.templateIds) ? input.templateIds.map(String) : [];
    const companyIds = Array.isArray(input.companyIds) ? input.companyIds.map(String) : [];
    return { ok: true, sections: await loadPersonQuestions(ctx, { templateIds, companyIds }) };
  } catch (err) {
    return mapActionError(err);
  }
}
