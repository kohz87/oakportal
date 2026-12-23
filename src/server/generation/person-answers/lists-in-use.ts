import type { SectionDecision } from "@/lib/templates/sections/decide-sections";
import type { PersonQuestionSection } from "./person-question-types";

// The lists of people the documents of this batch really print: a list is asked for a company only when one of its templates has a section
// for it that is on there. A Word template always prints its lists.
export function listsInUse(lists: readonly PersonQuestionSection[], plan: readonly { companyId: string; template: { id: string }; decisions: readonly SectionDecision[] }[]): PersonQuestionSection[] {
  return lists.flatMap((list) => {
    const companies = list.companies.filter(({ companyId }) =>
      list.usedBy.some(({ templateId, sections }) => {
        if (sections === null) return true;
        const document = plan.find((one) => one.companyId === companyId && one.template.id === templateId);
        return document?.decisions.some((one) => one.on && sections.includes(one.id)) ?? false;
      }),
    );
    return companies.length > 0 ? [{ ...list, companies }] : [];
  });
}
