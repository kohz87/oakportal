import { changedTemplates } from "./changed-templates";
import type { OpenedCompany } from "./setup-types";
import type { WizardState } from "./wizard-types";

// Whether no document can be made from the text of this template the batch was started with, while Setup has a newer one: that is the way on, said and offered above the document (SetupNotices) and nowhere else.
export function isStuckTemplate(state: Pick<WizardState, "templateIds" | "versions">, company: Pick<OpenedCompany, "versions" | "problems">, templateId: string): boolean {
  return company.problems.some(({ text, templateId: of }) => text && of === templateId) && changedTemplates(state, { one: company }).includes(templateId);
}
