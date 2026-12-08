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

// Forgets the Microsoft account stored for a member (for example after their Entra account was deleted and made again, which gives a new
// account id). Their next Microsoft sign-in links again by their Microsoft sign-in name. Passwords are untouched, and so are the session rows (a session row does not say how it was opened, so only the Microsoft ones cannot be picked out and ended); a session opened with Microsoft stops working at once because it needs a linked account (see loadSessionByToken). Like the other member actions, only for someone whose role holds no more than the person acting does. The account
// id itself is not written to the audit log. Nothing happens when none is stored.
export async function unlinkMicrosoftAccount(ctx: Ctx, input: unknown): Promise<void> {
  assertSignedInPerson(ctx);
  const values = parseOrThrow(memberSchema, input);
  await requirePermission(ctx, "users", "update");
  await db.$transaction(async (tx) => {
    const member = await loadMember(tx, ctx.workspaceId, values.userId);
    await assertHoldsRoleGrants(ctx, ctx.workspaceId, member.roleId);
    const unlinked = await tx.user.updateMany({ where: { id: member.userId, microsoftOid: { not: null } }, data: { microsoftOid: null } });
    if (unlinked.count !== 1) return;
    await writeAudit(tx, ctx, {
      action: "MICROSOFT_ACCOUNT_UNLINKED",
      resource: "users",
      resourceId: member.userId,
      summary: "Unlinked the Microsoft account of " + member.name,
      before: { microsoftLinked: true },
      after: { microsoftLinked: false },
    });
  });
}
