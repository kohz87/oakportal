// A template that can be the letter of a service agreement: a contract or letter template, or any template whose name says it is an
// engagement letter, letter of engagement, master services agreement or service agreement, in any case (templates imported from Oakcloud are
// often filed as "Other"). Resolutions, minutes, notices and certificates are never agreement letters, whatever their name.
const LETTER_CATEGORIES = new Set(["CONTRACT", "LETTER"]);
const LETTER_NAME = /engagement|master\s+services?|\bmsa\b|services?\s+agreement|terms\s+of\s+(business|service)/i;
const NEVER = new Set(["RESOLUTION", "MINUTES", "NOTICE", "CERTIFICATE"]);

export function isEngagementLetterTemplate(template: { name: string; category: string }): boolean {
  if (NEVER.has(template.category)) return false;
  return LETTER_CATEGORIES.has(template.category) || LETTER_NAME.test(template.name);
}
