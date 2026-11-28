// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { NotFoundError } from "@/lib/errors";
import type { IdentityClient } from "./identity-client";

export type LoadedMember = {
  userId: string;
  name: string;
  email: string;
  accountStatus: string;
  membershipStatus: string;
  lastLoginAt: Date | null;
  hasPassword: boolean;
  roleId: string;
  roleName: string;
  roleIsSystem: boolean;
};

// The membership of one person in one workspace. The password hash itself is never read, only whether one is set.
export async function loadMember(client: IdentityClient, workspaceId: string, userId: string): Promise<LoadedMember> {
  const row = await client.membership.findUnique({
    where: { userId_workspaceId: { userId, workspaceId } },
    select: {
      roleId: true,
      status: true,
      role: { select: { name: true, isSystem: true } },
      user: { select: { name: true, email: true, status: true, lastLoginAt: true } },
    },
  });
  if (!row) throw new NotFoundError("That person is not a member of this workspace.");
  const passwordCount = await client.user.count({ where: { id: userId, passwordHash: { not: null } } });
  return {
    userId,
    name: row.user.name,
    email: row.user.email,
    accountStatus: row.user.status,
    membershipStatus: row.status,
    lastLoginAt: row.user.lastLoginAt,
    hasPassword: passwordCount > 0,
    roleId: row.roleId,
    roleName: row.role.name,
    roleIsSystem: row.role.isSystem,
  };
}
