import type { DocumentAt } from "./document-at";
import type { DocumentPlace } from "./document-place";
import { documentProblems } from "./document-problems";
import type { DocumentState } from "./document-state";
import type { OpenedCompany } from "./setup-types";
import type { WizardState } from "./wizard-types";

// Where a press on a document of the overview goes: to the first question or list something is wrong with, else to its first orange field, else to the document.
export function documentPlaceOf(state: Pick<WizardState, "own" | "masterValues">, company: OpenedCompany | undefined, at: DocumentAt, { kind }: DocumentState): DocumentPlace {
  if (!company || kind !== "todo") return at;
  const [key] = Object.keys(documentProblems(state, company, at));
  return key === undefined ? { ...at, blank: true } : { ...at, key };
}
