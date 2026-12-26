import { countOpenPoints } from "@/lib/live-doc/count-open-points";
import type { DocumentAt } from "./document-at";
import { documentOpen } from "./document-open";
import type { OpenedCompany } from "./setup-types";
import type { WizardState } from "./wizard-types";

// How much one document still needs (documentOpen), as one number: its orange fields, or what else is missing when it has none. 0 is complete. Null while it is not known.
export function documentToDo(state: Pick<WizardState, "own" | "masterValues">, company: OpenedCompany | undefined, at: DocumentAt): number | null {
  const open = documentOpen(state, company, at);
  return open && countOpenPoints(open);
}
