import { EFFECTIVE_DATE_KEY, EFFECTIVE_SAYS_KEY, ON_SIGNING } from "@/lib/templates/agreement/is-signing-words";
import { agreementTermText } from "./agreement-term-text";

// The fields an engagement letter reads from its batch, which carries its agreement's dates and term. An agreement without an effective date
// takes effect on signing: that is no day anybody gave, so the document asks for one. Empty for the batch of any other document.
export function agreementFieldValues(master: Readonly<Record<string, string>>): Record<string, string> {
  const agreementDate = master["agreement.date"];
  if (!agreementDate) return {};
  const effectiveDate = master[EFFECTIVE_DATE_KEY]?.trim() ?? "";
  const termMonths = master["agreement.termMonths"] ?? "";
  return {
    "agreement.agreementDate": agreementDate,
    [EFFECTIVE_DATE_KEY]: effectiveDate,
    [EFFECTIVE_SAYS_KEY]: effectiveDate === "" ? ON_SIGNING : (master[EFFECTIVE_SAYS_KEY] ?? ""),
    "agreement.termMonths": termMonths,
    "agreement.term": agreementTermText(termMonths),
  };
}
