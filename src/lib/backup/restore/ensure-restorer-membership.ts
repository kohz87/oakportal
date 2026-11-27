import type { Prisma } from "@/generated/prisma/client";

export interface MembershipState {
  roleId: string;
  status: "ACTIVE" | "SUSPENDED";
}

// Memberships are never part of a restore, so the person restoring stays a member with the same role. This reads their
// membership before the restore and, afterwards, puts it back if anything changed it, so nobody can lock themselves out.
// Call it with before = null first to read, then with the value it returned to check.
export async function ensureRestorerMembership(
  tx: Prisma.TransactionClient,
  workspaceId: string,
  userId: string,
  before: MembershipState | null,
): Promise<MembershipState | null> {
  const where = { userId_workspaceId: { userId, workspaceId } };
  const now = await tx.membership.findUnique({ where, select: { roleId: true, status: true } });
  if (before === null) return now;
  if (now === null) {
    await tx.membership.create({ data: { userId, workspaceId, roleId: before.roleId, status: before.status } });
  } else if (now.roleId !== before.roleId || now.status !== before.status) {
    await tx.membership.update({ where, data: { roleId: before.roleId, status: before.status } });
  }
  return before;
}
