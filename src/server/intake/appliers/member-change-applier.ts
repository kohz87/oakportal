import type { IntakeApplier } from "./intake-applier";
import { applyMemberChange } from "./apply-member-change";
import { MEMBER_INVITE_EMAIL_KEY, MEMBER_INVITE_NAME_KEY, MEMBER_ROLE_KEY, MEMBER_STATUS_KEY } from "./member-field-keys";

// An agent's team-member proposal: accepted changes apply as the approving person, after the users permission and the agent rules are checked again.
export const memberChangeApplier: IntakeApplier = {
  id: "member-change",
  claimsField: (fieldKey) =>
    fieldKey === MEMBER_INVITE_NAME_KEY || fieldKey === MEMBER_INVITE_EMAIL_KEY || fieldKey === MEMBER_ROLE_KEY || fieldKey === MEMBER_STATUS_KEY,
  async apply(ctx, proposal, fields) {
    await applyMemberChange(ctx, proposal, fields);
  },
};
