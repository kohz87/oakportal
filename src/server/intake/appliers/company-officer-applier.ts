import type { IntakeApplier } from "./intake-applier";
import { applyCompanyOfficer } from "./apply-company-officer";
import { OFFICER_CESSATION_KEY, OFFICER_ROLE_KEY } from "./agent-write-field-keys";

// An agent's officer proposal: accepted role and cessation changes apply as the approving person (never an ID number).
export const companyOfficerApplier: IntakeApplier = {
  id: "company-officer",
  claimsField: (fieldKey) => fieldKey === OFFICER_ROLE_KEY || fieldKey === OFFICER_CESSATION_KEY,
  async apply(ctx, proposal, fields) {
    await applyCompanyOfficer(ctx, proposal, fields);
  },
};
