import type { WizardDocument } from "./wizard-types";

// The documents that belong to a company other than the one given. Uploads and SharePoint copies have no company and are never listed.
export function documentsOfOtherCompanies(documents: readonly WizardDocument[], companyId: string | null): WizardDocument[] {
  return documents.filter((doc) => doc.companyId !== null && doc.companyId !== companyId);
}
