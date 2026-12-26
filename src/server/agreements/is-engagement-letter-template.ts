import { isAgreementLetterName } from "./is-agreement-letter-name";

// A template that can be the letter of a service agreement: a contract or letter template, or any template whose name says so (templates imported from Oakcloud are often filed
// as "Other").
const LETTER_CATEGORIES = new Set(["CONTRACT", "LETTER"]);

export function isEngagementLetterTemplate(template: { name: string; category: string }): boolean {
  return LETTER_CATEGORIES.has(template.category) || isAgreementLetterName(template);
}
