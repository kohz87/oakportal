// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertSignedInPerson } from "./assert-signed-in-person";
import { deriveMemberStatus, type MemberStatus } from "./derive-member-status";

export type WorkspaceUserRow = {
  userId: string;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  status: MemberStatus;
  lastLoginAt: Date | null;
  /** A Microsoft account is linked (its id is never sent to the screen). */
  microsoftLinked: boolean;
};

// The people in this workspace, sorted by name. Last sign-in is the account's most recent sign-in anywhere.
export async function listWorkspaceUsers(ctx: Ctx): Promise<WorkspaceUserRow[]> {
  assertSignedInPerson(ctx);
  await requirePermission(ctx, "users", "read");
  const rows = await db.membership.findMany({
    where: { workspaceId: ctx.workspaceId },
    select: {
      userId: true,
      roleId: true,
      status: true,
      role: { select: { name: true } },
      user: { select: { name: true, email: true, status: true, lastLoginAt: true, microsoftOid: true } },
    },
  });
  const withPassword = await db.user.findMany({
    where: { id: { in: rows.map((row) => row.userId) }, passwordHash: { not: null } },
    select: { id: true },
  });
  const passwordSet = new Set(withPassword.map((user) => user.id));
  return rows
    .map((row) => ({
      userId: row.userId,
      name: row.user.name,
      email: row.user.email,
      roleId: row.roleId,
      roleName: row.role.name,
      status: deriveMemberStatus({
        accountStatus: row.user.status,
        membershipStatus: row.status,
        hasPassword: passwordSet.has(row.userId),
        lastLoginAt: row.user.lastLoginAt,
      }),
      lastLoginAt: row.user.lastLoginAt,
      microsoftLinked: row.user.microsoftOid !== null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
