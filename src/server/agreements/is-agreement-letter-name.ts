const LETTER_NAME = /engagement|master\s+services?|\bmsa\b|services?\s+agreement|terms\s+of\s+(business|service)/i;
const NEVER = new Set(["RESOLUTION", "MINUTES", "NOTICE", "CERTIFICATE"]);

// A template whose name says it is an engagement letter, letter of engagement, master services agreement or service agreement, in any case. Resolutions, minutes, notices and
// certificates are never agreement letters, whatever their name.
export function isAgreementLetterName(template: { name: string; category: string }): boolean {
  return !NEVER.has(template.category) && LETTER_NAME.test(template.name);
}
