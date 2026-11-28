// Identity admin — raw client sanctioned by CONTRACTS §2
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

// Suspends the person in this workspace only: they lose access here and their sessions here end now. Their account
// and their other workspaces are untouched.
export async function deactivateMember(ctx: Ctx, input: unknown): Promise<void> {
  assertSignedInPerson(ctx);
  const values = parseOrThrow(memberSchema, input);
  await requirePermission(ctx, "users", "update");
  if (values.userId === ctx.userId) throw new ConflictError("You cannot suspend your own access.");
  await db.$transaction(async (tx) => {
    await lockAdminMemberships(tx, ctx.workspaceId);
    const member = await loadMember(tx, ctx.workspaceId, values.userId);
    if (member.membershipStatus === "SUSPENDED") return;
    await assertHoldsRoleGrants(ctx, ctx.workspaceId, member.roleId);
    await assertAdminRemains(tx, ctx.workspaceId, member, false);
    await tx.membership.update({
      where: { userId_workspaceId: { userId: member.userId, workspaceId: ctx.workspaceId } },
      data: { status: "SUSPENDED" },
    });
    await tx.session.updateMany({
      where: { userId: member.userId, workspaceId: ctx.workspaceId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await revokeMemberAgentTokens(tx, ctx.workspaceId, member.userId);
    await writeAudit(tx, ctx, {
      action: "USER_SUSPENDED",
      resource: "users",
      resourceId: member.userId,
      summary: "Suspended " + member.name + " in this workspace and ended their sessions and agent tokens here",
      before: { membershipStatus: member.membershipStatus },
      after: { membershipStatus: "SUSPENDED" },
    });
  });
}
