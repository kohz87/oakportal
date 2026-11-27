import type { Prisma } from "../../../src/generated/prisma/client";
import { MembershipStatus } from "../../../src/generated/prisma/client";

export interface AdminMembership {
  userId: string;
  workspaceId: string;
  roleId: string;
}

export async function createAdminMembership(tx: Prisma.TransactionClient, input: AdminMembership): Promise<void> {
  await tx.membership.create({
    data: { userId: input.userId, workspaceId: input.workspaceId, roleId: input.roleId, status: MembershipStatus.ACTIVE },
  });
}
