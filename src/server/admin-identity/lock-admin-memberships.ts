// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import type { Prisma } from "@/generated/prisma/client";
import { ADMIN_ROLE_NAME } from "./is-admin-role";

// Locks the workspace's Admin memberships until the transaction ends (SELECT ... FOR UPDATE). Two changes that
// each count the Admins and then remove one cannot both pass the last-Admin check, because the second waits here.
// Call it first in the transaction, before countActiveAdmins.
export async function lockAdminMemberships(tx: Prisma.TransactionClient, workspaceId: string): Promise<void> {
  await tx.$queryRaw`
    SELECT m."id"
    FROM "Membership" m
    JOIN "Role" r ON r."id" = m."roleId" AND r."workspaceId" = m."workspaceId"
    WHERE m."workspaceId" = ${workspaceId}
      AND r."isSystem" = true
      AND r."name" = ${ADMIN_ROLE_NAME}
    FOR UPDATE OF m
  `;
}
