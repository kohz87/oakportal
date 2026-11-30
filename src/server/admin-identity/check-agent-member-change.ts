// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { countActiveAdmins } from "./count-active-admins";
import { leavesNoAdmin } from "./guard-last-admin";
import { guardLastAdminMessage } from "./last-admin-message";
import { isCountedAdmin } from "./is-counted-admin";
import { loadMember } from "./load-member";
import { loadRole } from "./load-role";
import { loadRoleGrantKeys } from "./load-role-grant-keys";

export interface AgentMemberChangeInput {
  workspaceId: string;
  // The person who made the agent's token. An agent never changes that person's access.
  requesterUserId: string;
  targetUserId?: string;
  roleId?: string;
  // True for a suspension: the target leaves the counted Admins whatever role they hold.
  leavesAdmin?: boolean;
  // True for a reactivation: the access it gives back is the target's current role, so that role is judged like a given one.
  reactivate?: boolean;
}

export interface AgentMemberChangeCheck {
  // The name of the role given, or null when no role was given.
  roleName: string | null;
  targetName: string | null;
  targetRoleId: string | null;
  targetRoleName: string | null;
  targetStatus: string | null;
}

// Refuses the member changes an agent must never make: to its own creator, and to any role that can manage MCP tools or
// agents (an agent could otherwise hand itself more power). Also keeps the last Admin in place. It runs when the proposal
// is made and again when it is applied, because roles and people can change in between.
export async function checkAgentMemberChange(input: AgentMemberChangeInput): Promise<AgentMemberChangeCheck> {
  if (input.targetUserId !== undefined && input.targetUserId === input.requesterUserId) {
    throw new PermissionError("An agent cannot propose a change to the person who made its token.");
  }
  const role = input.roleId === undefined ? null : await loadRole(db, input.workspaceId, input.roleId);
  if (role) {
    const grants = await loadRoleGrantKeys(input.workspaceId, role.id);
    if ([...grants].some((key) => key.startsWith("mcp:"))) {
      throw new PermissionError("An agent cannot propose a role that can manage MCP tools or agents.");
    }
  }
  if (input.targetUserId === undefined) {
    return { roleName: role?.name ?? null, targetName: null, targetRoleId: null, targetRoleName: null, targetStatus: null };
  }
  const member = await loadMember(db, input.workspaceId, input.targetUserId);
  if (input.reactivate) {
    // Only a suspension is lifted this way. An account that was switched off is a person's decision, never an agent's proposal.
    if (member.membershipStatus === "ACTIVE") throw new ValidationError("That person is already active.");
    if (member.membershipStatus !== "SUSPENDED" || member.accountStatus === "DISABLED") {
      throw new ConflictError("Only a suspended person can be reactivated this way. This account is not suspended, so a person has to look at it.");
    }
    const held = await loadRoleGrantKeys(input.workspaceId, member.roleId);
    if ([...held].some((key) => key.startsWith("mcp:"))) {
      throw new PermissionError("An agent cannot propose bringing back a person whose role can manage MCP tools or agents.");
    }
  }
  const countedBefore = isCountedAdmin(member);
  const countedAfter = isCountedAdmin({
    roleName: role?.name ?? member.roleName,
    roleIsSystem: role?.isSystem ?? member.roleIsSystem,
    accountStatus: member.accountStatus,
    membershipStatus: input.leavesAdmin ? "SUSPENDED" : member.membershipStatus,
    hasPassword: member.hasPassword,
  });
  // Count only when this change could remove an Admin; the service re-counts under a lock when it writes.
  const countedAdmins = countedBefore && !countedAfter ? await countActiveAdmins(db, input.workspaceId) : 0;
  if (leavesNoAdmin({ countedBefore, countedAfter, countedAdmins })) throw new ConflictError(guardLastAdminMessage);
  return {
    roleName: role?.name ?? null,
    targetName: member.name,
    targetRoleId: member.roleId,
    targetRoleName: member.roleName,
    targetStatus: member.membershipStatus,
  };
}
