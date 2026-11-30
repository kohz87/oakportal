import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { PermissionError, ValidationError } from "@/lib/errors";
import { checkAgentMemberChange } from "@/server/admin-identity/check-agent-member-change";
import { MEMBER_ROLE_KEY } from "@/server/intake/appliers/member-field-keys";
import { createAgentProposal } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";

// Proposes a new role for one team member. The member is keyed by userId everywhere in the app, so memberId is that userId.
export const changeMemberRoleProposalTool = defineMcpTool({
  name: "change_member_role_proposal",
  inputShape: {
    memberId: z.string().trim().min(1).max(64),
    roleId: z.string().trim().min(1).max(64),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "users", "update");
    const requester = ctx.userId;
    if (requester === null) throw new PermissionError("Only an agent with a person behind its token can propose this.");
    const check = await checkAgentMemberChange({
      workspaceId: ctx.workspaceId,
      requesterUserId: requester,
      targetUserId: args.memberId,
      roleId: args.roleId,
    });
    if (check.targetRoleId === args.roleId) throw new ValidationError("That person already has this role.");
    const name = check.targetName ?? "this person";
    const roleName = check.roleName ?? "the new role";
    return createAgentProposal(ctx, {
      resource: "users",
      title: ("Change role: " + name).slice(0, 250),
      summary: "Proposed changing " + name.slice(0, 120) + "'s role from " + (check.targetRoleName ?? "their role") + " to " + roleName,
      changes: { op: "changeMemberRole", requestedByUserId: requester, userId: args.memberId, roleId: args.roleId, fromRoleId: check.targetRoleId },
      fields: [
        { fieldKey: MEMBER_ROLE_KEY, label: "Role of " + name, incomingValue: roleName, currentValue: check.targetRoleName ?? undefined },
      ],
    });
  },
});
