import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { PermissionError } from "@/lib/errors";
import { checkAgentMemberChange } from "@/server/admin-identity/check-agent-member-change";
import { MEMBER_STATUS_KEY } from "@/server/intake/appliers/member-field-keys";
import { createAgentProposal } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";

// Proposes lifting a suspension in this workspace. The person signs in again with the password they already have.
export const reactivateMemberProposalTool = defineMcpTool({
  name: "reactivate_member_proposal",
  inputShape: {
    memberId: z.string().trim().min(1).max(64),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "users", "update");
    const requester = ctx.userId;
    if (requester === null) throw new PermissionError("Only an agent with a person behind its token can propose this.");
    const check = await checkAgentMemberChange({ workspaceId: ctx.workspaceId, requesterUserId: requester, targetUserId: args.memberId, reactivate: true });
    const name = check.targetName ?? "this person";
    return createAgentProposal(ctx, {
      resource: "users",
      title: ("Reactivate: " + name).slice(0, 250),
      summary: "Proposed reactivating " + name.slice(0, 120) + " in this workspace",
      changes: { op: "reactivateMember", requestedByUserId: requester, userId: args.memberId },
      fields: [
        { fieldKey: MEMBER_STATUS_KEY, label: "Reactivate " + name + " (" + (check.targetRoleName ?? "no role") + ")", incomingValue: "ACTIVE", currentValue: check.targetStatus ?? undefined },
      ],
    });
  },
});
