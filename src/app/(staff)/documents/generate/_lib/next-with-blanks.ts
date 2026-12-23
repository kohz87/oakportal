import { documentBlanks } from "./document-blanks";
import type { DocumentAt } from "./document-at";
import type { OpenedCompany } from "./setup-types";
import type { WizardState } from "./wizard-types";

// The next document with a blank after this one: the company's other documents first, then the next companies'. A company nobody opened yet counts, because its
// blanks are not known. Null when all the others are filled in.
export function nextWithBlanks(state: Pick<WizardState, "companyIds" | "templateIds">, companies: Readonly<Record<string, OpenedCompany>>, at: DocumentAt): DocumentAt | null {
  const from = Math.max(0, state.companyIds.indexOf(at.companyId));
  const order = [...state.companyIds.slice(from), ...state.companyIds.slice(0, from)].flatMap((companyId) => {
    const first = companyId === at.companyId ? state.templateIds.indexOf(at.templateId) + 1 : 0;
    return [...state.templateIds.slice(first), ...state.templateIds.slice(0, first)].map((templateId) => ({ companyId, templateId }));
  });
  const next = order.find(({ companyId, templateId }) => {
    if (companyId === at.companyId && templateId === at.templateId) return false;
    const company = companies[companyId];
    if (!company) return true;
    const one = company.documents.find((document) => document.templateId === templateId);
    return one !== undefined && documentBlanks(one.live) > 0;
  });
  return next ?? null;
}
