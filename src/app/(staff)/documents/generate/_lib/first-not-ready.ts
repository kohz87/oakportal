import { documentBlanks } from "./document-blanks";
import type { DocumentAt } from "./document-at";
import type { OpenedCompany } from "./setup-types";
import type { WizardState } from "./wizard-types";

// The first document of the batch that cannot go for signing: it could not be read or made (made: false), or it has a blank. Null when all of them can go.
export function firstNotReady(state: Pick<WizardState, "companyIds" | "templateIds">, companies: Readonly<Record<string, OpenedCompany>>): { at: DocumentAt; made: boolean } | null {
  for (const companyId of state.companyIds) {
    for (const templateId of state.templateIds) {
      const one = companies[companyId]?.documents.find((document) => document.templateId === templateId);
      if (!one || documentBlanks(one.live) > 0) return { at: { companyId, templateId }, made: one !== undefined };
    }
  }
  return null;
}
