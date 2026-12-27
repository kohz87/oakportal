import type { OpenedCompany } from "./setup-types";

// Whether a document waits for a service agreement its company does not have: one has to be started, there is none to choose.
export function lacksAgreement(company: Pick<OpenedCompany, "agreements">, templateId: string): boolean {
  const pick = Object.hasOwn(company.agreements, templateId) ? company.agreements[templateId]! : null;
  return pick !== null && pick.readable && pick.options.length === 0;
}
