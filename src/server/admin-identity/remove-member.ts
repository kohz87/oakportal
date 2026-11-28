// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertAdminRemains } from "./assert-admin-remains";
import { lockAdminMemberships } from "./lock-admin-memberships";
import { assertHoldsRoleGrants } from "./assert-holds-role-grants";
import { assertSignedInPerson } from "./assert-signed-in-person";
import { revokeMemberAgentTokens } from "./revoke-member-agent-tokens";
import { loadMember } from "./load-member";
import { memberSchema } from "./schemas";

// Takes the person out of this workspace and ends their sessions here. Their account and other workspaces are untouched.
export async function removeMember(ctx: Ctx, input: unknown): Promise<void> {
  assertSignedInPerson(ctx);
  const values = parseOrThrow(memberSchema, input);
  await requirePermission(ctx, "users", "delete");
  if (values.userId === ctx.userId) throw new ConflictError("You cannot remove yourself from this workspace.");
  await db.$transaction(async (tx) => {
    await lockAdminMemberships(tx, ctx.workspaceId);
    const member = await loadMember(tx, ctx.workspaceId, values.userId);
    await assertHoldsRoleGrants(ctx, ctx.workspaceId, member.roleId);
    await assertAdminRemains(tx, ctx.workspaceId, member, false);
    await tx.membership.delete({
      where: { userId_workspaceId: { userId: member.userId, workspaceId: ctx.workspaceId } },
    });
    await tx.session.updateMany({
      where: { userId: member.userId, workspaceId: ctx.workspaceId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await revokeMemberAgentTokens(tx, ctx.workspaceId, member.userId);
    await writeAudit(tx, ctx, {
      action: "USER_REMOVED",
      resource: "users",
      resourceId: member.userId,
      summary: "Removed " + member.name + " from this workspace",
      before: { roleId: member.roleId, roleName: member.roleName },
    });
  });
}
