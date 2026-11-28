// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { NotFoundError } from "@/lib/errors";
import type { IdentityClient } from "./identity-client";

export type LoadedRole = { id: string; name: string; description: string; isSystem: boolean };

// A role of this workspace. A role id from another workspace is simply not found.
export async function loadRole(client: IdentityClient, workspaceId: string, roleId: string): Promise<LoadedRole> {
  const role = await client.role.findFirst({
    where: { id: roleId, workspaceId },
    select: { id: true, name: true, description: true, isSystem: true },
  });
  if (!role) throw new NotFoundError("That role was not found in this workspace.");
  return role;
}
