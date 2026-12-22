import type { Ctx } from "@/lib/ctx/types";
import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import { findFormerPerson } from "../sources/find-former-person";

// A draft kept before origins were stored does not say where a person was found. An officer or shareholder always came from the company's
// list. A contact did when the company has let them go since the draft was saved; every other contact is settled by the list as it is now.
export async function settleDraftOrigins(ctx: Ctx, answers: CompanyAnswers, since: Date): Promise<CompanyAnswers> {
  const settled: CompanyAnswers = {};
  for (const [companyId, questions] of Object.entries(answers)) {
    const own: CompanyAnswers[string] = {};
    for (const [key, answer] of Object.entries(questions)) {
      const unknown = "person" in answer && !answer.origin;
      const listed = unknown && (!answer.person.startsWith("contact:") || (await findFormerPerson(ctx, { companyId, key: answer.person, since })).left);
      own[key] = listed ? { ...answer, origin: "listed" } : answer;
    }
    settled[companyId] = own;
  }
  return settled;
}
