import { openPoints } from "@/lib/live-doc/open-points";
import type { DocumentAt } from "./document-at";
import { documentStops } from "./document-stops";
import { documentProblems } from "./document-problems";
import type { OpenedCompany } from "./setup-types";
import type { WizardState } from "./wizard-types";

// What one document needs that is no orange field in its text, in words and each once: somebody to choose, an answer about a listed person, a resolution without words, and whatever
// else keeps it from being made. A list with nobody in it is named too, though the document can be made without.
export function documentNeeds(state: Pick<WizardState, "own" | "masterValues">, company: OpenedCompany, at: DocumentAt): string[] {
  const one = company.documents.find(({ templateId }) => templateId === at.templateId);
  const told = [
    ...Object.values(documentProblems(state, company, at)),
    ...documentStops(company, at.templateId),
  ];
  return [...new Set([...told, ...(one && !one.word ? openPoints(one.live, told).needs : [])])];
}
