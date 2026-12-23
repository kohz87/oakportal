import { agreementTermText } from "./agreement-term-text";

// The fields an engagement letter reads from its batch, which carries its agreement's dates and term. An agreement without an effective date
// takes effect on its agreement date. Empty for the batch of any other document.
export function agreementFieldValues(master: Readonly<Record<string, string>>): Record<string, string> {
  const agreementDate = master["agreement.date"];
  if (!agreementDate) return {};
  const termMonths = master["agreement.termMonths"] ?? "";
  return {
    "agreement.agreementDate": agreementDate,
    "agreement.effectiveDate": master["agreement.effectiveDate"] || agreementDate,
    "agreement.termMonths": termMonths,
    "agreement.term": agreementTermText(termMonths),
  };
}
