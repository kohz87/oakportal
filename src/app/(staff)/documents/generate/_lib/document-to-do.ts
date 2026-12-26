import { documentBlanks } from "./document-blanks";
import type { DocumentAt } from "./document-at";
import { documentNeeds } from "./document-needs";
import type { OpenedCompany } from "./setup-types";
import type { WizardState } from "./wizard-types";

// How much one document still needs: its orange fields, or what else is missing when it has none. 0 is complete. Null while it is not known.
export function documentToDo(state: Pick<WizardState, "own" | "masterValues">, company: OpenedCompany | undefined, at: DocumentAt): number | null {
  if (!company) return null;
  const one = company.documents.find(({ templateId }) => templateId === at.templateId);
  return (one ? documentBlanks(one.live) : 0) || documentNeeds(state, company, at).length || (one ? 0 : null);
}
