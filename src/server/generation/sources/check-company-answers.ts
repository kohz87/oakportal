import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { CompanyAnswers, CompanyQuestion, StoredCompanyAnswer } from "@/lib/templates/company-answers/company-answer-types";
import { fieldValueProblem } from "@/lib/templates/fields/field-value-problem";
import { formatFieldValue } from "@/lib/templates/fields/format-field-value";
import { typedCodeProblem } from "@/lib/templates/gone/typed-code-problem";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { recordChangeProblem } from "@/lib/templates/record-fields/record-change-problem";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { findAnswerPerson } from "./find-answer-person";
import { listCompanyFees } from "./list-company-fees";
import { loadCompanyPeople, type CompanyPeople } from "./load-company-people";

// Checks the person and fee answers of a batch and turns them into what each item keeps. A picked person stays a key, with where they were
// found (their details are read when the document is made); a fee becomes the amount it is now, so making the document again needs no permission to see fees and prints
// the same. Refuses a company outside the batch, a question the templates do not ask, a person or fee that is not that company's, a
// contact when contacts may not be read, and a fee when fees may not be seen. A value of the company record is changed under its own key, as
// typed text, and only one of recordKeys: the fields the templates print that may be changed. The record itself is never written.
export async function checkCompanyAnswers(
  ctx: Ctx,
  input: { answers: CompanyAnswers; companyIds: readonly string[]; questions: readonly CompanyQuestion[]; recordKeys?: ReadonlySet<string>; place?: string },
): Promise<Record<string, Record<string, StoredCompanyAnswer>>> {
  const checked: Record<string, Record<string, StoredCompanyAnswer>> = {};
  for (const [companyId, answers] of Object.entries(input.answers)) {
    if (!input.companyIds.includes(companyId)) throw new ValidationError("A chosen company is not in this batch.");
    const kept: Record<string, StoredCompanyAnswer> = {};
    let company: CompanyPeople | null = null;
    for (const [key, answer] of Object.entries(answers)) {
      if (isCompanyDerivedKey(key)) {
        if (!input.recordKeys?.has(key) || !("text" in answer) || answer.details) throw new ValidationError(ruleFieldLabel(key) + ": this value can't be changed for these documents.");
        const problem = recordChangeProblem(key, answer.text);
        if (problem) throw new ValidationError(ruleFieldLabel(key) + ": " + problem);
        if (answer.text) kept[key] = { text: answer.text };
        continue;
      }
      const question = input.questions.find((item) => item.key === key);
      if (!question) throw new ValidationError("An answer is not for a question the templates ask.");
      if ("none" in answer) continue;
      if ("person" in answer) {
        if (question.type !== "person") throw new ValidationError(question.label + ": choose a fee or type an amount.");
        company ??= await loadCompanyPeople(ctx, companyId);
        // Without a word on where the pick came from, anyone who ever left this company is refused: the page always says.
        const { origin, contactsNeeded } = await findAnswerPerson(ctx, { question, answer, company, since: new Date(0), place: input.place });
        if (contactsNeeded) await requirePermission(ctx, "contacts", "read");
        kept[key] = { person: answer.person, origin };
        continue;
      }
      if ("fee" in answer) {
        if (question.type !== "fee") throw new ValidationError(question.label + ": choose a person or type a name.");
        await requirePermission(ctx, "billing", "read");
        const fee = (await listCompanyFees(ctx, companyId))?.find((item) => item.id === answer.fee);
        if (!fee?.amount) throw new ValidationError(question.label + ": the chosen fee is no longer available. Choose again.");
        kept[key] = { text: fee.amount };
        continue;
      }
      if (question.type === "fee") {
        const problem = fieldValueProblem({ key, label: question.label, type: "fee", choices: [], source: "set" }, answer.text);
        if (problem) throw new ValidationError(question.label + ": " + problem);
        if (answer.text) kept[key] = { text: formatFieldValue(answer.text, "fee").text };
        continue;
      }
      const code = typedCodeProblem(answer.text);
      if (code) throw new ValidationError(question.label + ": " + code);
      const details = Object.entries(answer.details ?? {}).filter(([name, value]) => value !== "" && question.details.some((detail) => detail.key === name));
      for (const [name, value] of details) {
        const detail = question.details.find((item) => item.key === name);
        const problem = detail && fieldValueProblem(detail, value);
        if (problem) throw new ValidationError(detail.label + ": " + problem);
      }
      if (answer.text) kept[key] = { text: answer.text, ...(details.length > 0 ? { details: Object.fromEntries(details) } : {}) };
    }
    if (Object.keys(kept).length > 0) checked[companyId] = kept;
  }
  return checked;
}
