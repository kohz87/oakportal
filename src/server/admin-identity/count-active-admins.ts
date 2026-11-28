// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { ADMIN_ROLE_NAME } from "./is-admin-role";
import type { IdentityClient } from "./identity-client";

// Counted the same way as isCountedAdmin: the system Admin role, an active membership and account, a password set.
export function countActiveAdmins(client: IdentityClient, workspaceId: string): Promise<number> {
  return client.membership.count({
    where: {
      workspaceId,
      status: "ACTIVE",
      role: { isSystem: true, name: ADMIN_ROLE_NAME },
      user: { status: "ACTIVE", passwordHash: { not: null } },
    },
  });
}
