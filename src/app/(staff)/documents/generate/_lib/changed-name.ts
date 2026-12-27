// What changed, as a sentence names it: "Company name" is the company name and "UEN" the UEN; what is a phrase already stays.
export function changedName(label: string): string {
  if (/^(the|a|an) /i.test(label)) return label;
  return "the " + (/^[A-Z][a-z]/.test(label) ? label.charAt(0).toLowerCase() + label.slice(1) : label);
}
