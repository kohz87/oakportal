import type { AgreementView } from "@/server/agreements/to-agreement-view";

// What an agreement says, as Save draft stores it, in one text: another text means it was changed. Where its letter and its signing stand is not in it.
export function draftStamp({ agreementDate, effectiveDate, termMonths, representatives, signerOfficerIds, entities, items }: AgreementView): string {
  return JSON.stringify([agreementDate, effectiveDate, termMonths, representatives, signerOfficerIds, entities, items]);
}
