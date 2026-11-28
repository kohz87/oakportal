// Identity admin — raw client sanctioned by CONTRACTS §2
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertHoldsRoleGrants } from "./assert-holds-role-grants";
import { assertSignedInPerson } from "./assert-signed-in-person";
import { loadMember } from "./load-member";
import { memberSchema } from "./schemas";

// Lifts a suspension in this workspace. The person can sign in again with the password they already have. An account
// disabled before per-workspace suspension existed is switched back on too.
export async function reactivateMember(ctx: Ctx, input: unknown): Promise<void> {
  assertSignedInPerson(ctx);
  const values = parseOrThrow(memberSchema, input);
  await requirePermission(ctx, "users", "update");
  await db.$transaction(async (tx) => {
    const member = await loadMember(tx, ctx.workspaceId, values.userId);
    if (member.membershipStatus !== "SUSPENDED" && member.accountStatus !== "DISABLED") return;
    await assertHoldsRoleGrants(ctx, ctx.workspaceId, member.roleId);
    await tx.membership.update({
      where: { userId_workspaceId: { userId: member.userId, workspaceId: ctx.workspaceId } },
      data: { status: "ACTIVE" },
    });
    if (member.accountStatus === "DISABLED") await tx.user.update({ where: { id: member.userId }, data: { status: "ACTIVE" } });
    await writeAudit(tx, ctx, {
      action: "USER_REACTIVATED",
      resource: "users",
      resourceId: member.userId,
      summary: "Reactivated " + member.name + " in this workspace",
      before: { membershipStatus: member.membershipStatus },
      after: { membershipStatus: "ACTIVE" },
    });
  });
}
