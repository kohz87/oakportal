import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { PermissionError, ValidationError } from "@/lib/errors";
import { checkAgentMemberChange } from "@/server/admin-identity/check-agent-member-change";
import { MEMBER_STATUS_KEY } from "@/server/intake/appliers/member-field-keys";
import { createAgentProposal } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";

// Proposes suspending one team member in this workspace. Their sessions and agent tokens here end only once a person approves it.
export const suspendMemberProposalTool = defineMcpTool({
  name: "suspend_member_proposal",
  inputShape: {
    memberId: z.string().trim().min(1).max(64),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "users", "update");
    const requester = ctx.userId;
    if (requester === null) throw new PermissionError("Only an agent with a person behind its token can propose this.");
    const check = await checkAgentMemberChange({
      workspaceId: ctx.workspaceId,
      requesterUserId: requester,
      targetUserId: args.memberId,
      leavesAdmin: true,
    });
    if (check.targetStatus === "SUSPENDED") throw new ValidationError("That person is already suspended.");
    const name = check.targetName ?? "this person";
    return createAgentProposal(ctx, {
      resource: "users",
      title: ("Suspend: " + name).slice(0, 250),
      summary: "Proposed suspending " + name.slice(0, 120) + " in this workspace",
      changes: { op: "suspendMember", requestedByUserId: requester, userId: args.memberId },
      fields: [
        { fieldKey: MEMBER_STATUS_KEY, label: "Access of " + name, incomingValue: "SUSPENDED", currentValue: check.targetStatus ?? undefined },
      ],
    });
  },
});
