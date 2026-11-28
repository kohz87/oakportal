// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { ConflictError } from "@/lib/errors";
import type { IdentityClient } from "./identity-client";

// Role names are unique per workspace. exceptId lets a rename keep its own name.
export async function assertRoleNameFree(
  client: IdentityClient,
  workspaceId: string,
  name: string,
  exceptId?: string,
): Promise<void> {
  const clash = await client.role.findFirst({
    where: { workspaceId, name, ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { id: true },
  });
  if (clash) throw new ConflictError("A role with this name already exists.");
}
