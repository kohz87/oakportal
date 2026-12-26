import { countDeadRefs } from "@/lib/live-doc/count-dead-refs";
import { countOpenPoints } from "@/lib/live-doc/count-open-points";
import { documentBlanks } from "./document-blanks";
import type { DocumentAt } from "./document-at";
import { documentNeeds } from "./document-needs";
import type { OpenedCompany } from "./setup-types";
import type { WizardState } from "./wizard-types";

// How much one document still needs: its orange fields, or what else is missing when it has none. 0 is complete. Null while it is not known.
export function documentToDo(state: Pick<WizardState, "own" | "masterValues">, company: OpenedCompany | undefined, at: DocumentAt): number | null {
  if (!company) return null;
  const one = company.documents.find(({ templateId }) => templateId === at.templateId);
  const blanks = one ? documentBlanks(one.live) : 0;
  return countOpenPoints(blanks > 0 ? { blanks, deadRefs: 0, needs: [] } : { blanks, deadRefs: one && !one.word ? countDeadRefs(one.live) : 0, needs: documentNeeds(state, company, at) }) || (one ? 0 : null);
}
