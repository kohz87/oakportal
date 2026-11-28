// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertAdminRemains } from "./assert-admin-remains";
import { lockAdminMemberships } from "./lock-admin-memberships";
import { assertHoldsRoleGrants } from "./assert-holds-role-grants";
import { assertSignedInPerson } from "./assert-signed-in-person";
import { isCountedAdmin } from "./is-counted-admin";
import { loadMember } from "./load-member";
import { loadRole } from "./load-role";
import { updateMemberRoleSchema } from "./schemas";

// Moves one person to another role in this workspace. Refused when it would leave no active Admin.
export async function updateMemberRole(ctx: Ctx, input: unknown): Promise<{ changed: boolean }> {
  assertSignedInPerson(ctx);
  const values = parseOrThrow(updateMemberRoleSchema, input);
  await requirePermission(ctx, "users", "update");
  return db.$transaction(async (tx) => {
    await lockAdminMemberships(tx, ctx.workspaceId);
    const member = await loadMember(tx, ctx.workspaceId, values.userId);
    const next = await loadRole(tx, ctx.workspaceId, values.roleId);
    if (member.roleId === next.id) return { changed: false };
    await assertHoldsRoleGrants(ctx, ctx.workspaceId, member.roleId);
    await assertHoldsRoleGrants(ctx, ctx.workspaceId, next.id);
    const countedAfter = isCountedAdmin({
      roleName: next.name,
      roleIsSystem: next.isSystem,
      accountStatus: member.accountStatus,
      membershipStatus: member.membershipStatus,
      hasPassword: member.hasPassword,
    });
    await assertAdminRemains(tx, ctx.workspaceId, member, countedAfter);
    await tx.membership.update({
      where: { userId_workspaceId: { userId: member.userId, workspaceId: ctx.workspaceId } },
      data: { roleId: next.id },
    });
    await writeAudit(tx, ctx, {
      action: "ROLE_CHANGED",
      resource: "users",
      resourceId: member.userId,
      summary: "Changed " + member.name + "'s role from " + member.roleName + " to " + next.name,
      before: { roleId: member.roleId },
      after: { roleId: next.id },
    });
    return { changed: true };
  });
}
