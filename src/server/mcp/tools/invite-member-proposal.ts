import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { PermissionError } from "@/lib/errors";
import { checkAgentMemberChange } from "@/server/admin-identity/check-agent-member-change";
import { MEMBER_INVITE_EMAIL_KEY, MEMBER_INVITE_NAME_KEY, MEMBER_ROLE_KEY } from "@/server/intake/appliers/member-field-keys";
import { createAgentProposal } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";

// Proposes inviting a person by email with a role. Nothing is sent until a person approves it. The role is checked for MCP
// grants here and again when the proposal is applied.
export const inviteMemberProposalTool = defineMcpTool({
  name: "invite_member_proposal",
  inputShape: {
    name: z.string().trim().min(1).max(120),
    email: z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address.")),
    roleId: z.string().trim().min(1).max(64),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "users", "create");
    // The creator is recorded on the server, never taken from the arguments: the apply step judges the change against them.
    const requester = ctx.userId;
    if (requester === null) throw new PermissionError("Only an agent with a person behind its token can propose this.");
    const check = await checkAgentMemberChange({ workspaceId: ctx.workspaceId, requesterUserId: requester, roleId: args.roleId });
    const roleName = check.roleName ?? "the chosen role";
    return createAgentProposal(ctx, {
      resource: "users",
      title: ("Invite " + args.name).slice(0, 250),
      summary: "Proposed inviting " + args.name.slice(0, 120) + " as " + roleName,
      changes: { op: "inviteMember", requestedByUserId: requester, roleId: args.roleId },
      fields: [
        { fieldKey: MEMBER_INVITE_NAME_KEY, label: "Name", incomingValue: args.name },
        { fieldKey: MEMBER_INVITE_EMAIL_KEY, label: "Email", incomingValue: args.email },
        { fieldKey: MEMBER_ROLE_KEY, label: "Role", incomingValue: roleName },
      ],
    });
  },
});
