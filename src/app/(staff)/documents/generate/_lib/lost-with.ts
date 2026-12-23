import type { DocumentAt } from "./document-at";
import type { WizardState } from "./wizard-types";

// The documents somebody wrote in that would go with these, by name ("Consent to act for ZZ Kopi Lane"), so that taking a template or a company out asks first.
export function lostWith(state: Pick<WizardState, "wording">, goes: (at: DocumentAt) => boolean, nameOf: (at: DocumentAt) => string): string[] {
  return Object.entries(state.wording).flatMap(([companyId, list]) => Object.keys(list).filter((templateId) => goes({ companyId, templateId })).map((templateId) => nameOf({ companyId, templateId })));
}
