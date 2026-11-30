import type { Ctx } from "@/lib/ctx/types";
import { AppError, ConflictError, ValidationError } from "@/lib/errors";
import { checkAgentMemberChange } from "@/server/admin-identity/check-agent-member-change";
import { deactivateMember } from "@/server/admin-identity/deactivate-member";
import { inviteUser } from "@/server/admin-identity/invite-user";
import { reactivateMember } from "@/server/admin-identity/reactivate-member";
import { updateMemberRole } from "@/server/admin-identity/update-member-role";
import { assertApproverMay } from "./assert-approver-may";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { MEMBER_INVITE_EMAIL_KEY, MEMBER_INVITE_NAME_KEY, MEMBER_ROLE_KEY, MEMBER_STATUS_KEY } from "./member-field-keys";
import { readAcceptedValue } from "./read-accepted-value";
import { readChangeValue } from "./read-change-value";

const OPS = ["inviteMember", "changeMemberRole", "suspendMember", "reactivateMember"];
const STALE = "This person's role changed after the proposal was made. Propose the change again.";

// Applies an accepted team-member change as the approving person. The approver needs the users permission the change needs.
// The creator on record is judged again now, because roles and people can change after the proposal. A role change is refused
// when the person no longer holds the role the agent saw.
export async function applyMemberChange(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void> {
  const changes = proposal.changes;
  const op = readChangeValue(changes, "op");
  if (typeof op !== "string" || !OPS.includes(op)) throw new AppError("This team change has no details to apply.", "CHANGES_INVALID", 422);
  const invite = op === "inviteMember";
  await assertApproverMay(ctx, "users", invite ? "create" : "update", invite ? "the users create permission" : "the users update permission");
  // Without a creator on record there is nobody to judge the change against, so it is refused rather than guessed.
  const requester = readChangeValue(changes, "requestedByUserId");
  if (typeof requester !== "string" || requester === "") {
    throw new AppError("This team change has no requester on record, so it cannot be applied.", "CHANGES_INVALID", 422);
  }
  const accepted = (key: string) => readAcceptedValue(fields, key);
  const roleId = readChangeValue(changes, "roleId");

  if (op === "inviteMember") {
    const name = accepted(MEMBER_INVITE_NAME_KEY);
    const email = accepted(MEMBER_INVITE_EMAIL_KEY);
    if (typeof name !== "string" || typeof email !== "string" || accepted(MEMBER_ROLE_KEY) === undefined || typeof roleId !== "string") {
      throw new ValidationError("Accept the name, email and role to invite this person.");
    }
    await checkAgentMemberChange({ workspaceId: ctx.workspaceId, requesterUserId: requester, roleId });
    await inviteUser(ctx, { name, email, roleId });
    return;
  }

  const userId = readChangeValue(changes, "userId");
  if (typeof userId !== "string") throw new AppError("This team change has no details to apply.", "CHANGES_INVALID", 422);

  if (op === "changeMemberRole") {
    const fromRoleId = readChangeValue(changes, "fromRoleId");
    if (accepted(MEMBER_ROLE_KEY) === undefined || typeof roleId !== "string") throw new ValidationError("Accept the role change to apply it.");
    const check = await checkAgentMemberChange({ workspaceId: ctx.workspaceId, requesterUserId: requester, targetUserId: userId, roleId });
    if (check.targetRoleId !== fromRoleId) throw new ConflictError(STALE);
    await updateMemberRole(ctx, { userId, roleId });
    return;
  }

  // A suspension or a reactivation: the access status is the one field.
  if (accepted(MEMBER_STATUS_KEY) === undefined) throw new ValidationError("Accept the access change to apply it.");
  const suspend = op === "suspendMember";
  await checkAgentMemberChange({ workspaceId: ctx.workspaceId, requesterUserId: requester, targetUserId: userId, leavesAdmin: suspend, reactivate: !suspend });
  if (suspend) await deactivateMember(ctx, { userId });
  else await reactivateMember(ctx, { userId });
}
