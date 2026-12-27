import { documentOfKey } from "./document-of-key";
import type { DrawnDocuments } from "./use-setup-documents";
import type { OpenedCompany } from "./setup-types";
import type { WizardState } from "./wizard-types";

// The companies of which somebody saw a document here, or wrote in one before: what the page holds of the others was only read to say how they stand, so it is no page anybody saw. Those are made from the
// answers alone, and have no seal (docs/INVARIANTS.md).
export function companiesShown(state: Pick<WizardState, "wording">, opened: Readonly<Record<string, OpenedCompany>>, drawn: DrawnDocuments): Record<string, OpenedCompany> {
  const seen = new Set(Object.keys(drawn).map((name) => documentOfKey(name).companyId));
  return Object.fromEntries(Object.entries(opened).filter(([id]) => seen.has(id) || Object.keys(state.wording[id] ?? {}).length > 0));
}
