// The filing-type chips of the Deadlines page: the short label the mockup shows, the rule code behind it, and the readable word
// used for it in the address (?rules=eci,form-c).
export const FILING_CHIPS = [
  { code: "SG_ECI", label: "ECI", slug: "eci" },
  { code: "SG_FORM_C", label: "Form C", slug: "form-c" },
  { code: "SG_AGM_DUE", label: "AGM", slug: "agm" },
  { code: "SG_ANNUAL_RETURN", label: "AR", slug: "annual-return" },
] as const;
