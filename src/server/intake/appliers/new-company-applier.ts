import { applyNewCompany } from "./apply-new-company";
import type { IntakeApplier } from "./intake-applier";
import { NEW_COMPANY_FIELDS, NEW_COMPANY_PREFIX } from "./onboarding-field-keys";

// New company proposals: the newCompany. fields of one proposal are written by one createCompany call.
export const newCompanyApplier: IntakeApplier = {
  id: "new-company",
  claimsField: (fieldKey) =>
    fieldKey.startsWith(NEW_COMPANY_PREFIX) &&
    (NEW_COMPANY_FIELDS as readonly string[]).includes(fieldKey.slice(NEW_COMPANY_PREFIX.length)),
  apply: applyNewCompany,
};
