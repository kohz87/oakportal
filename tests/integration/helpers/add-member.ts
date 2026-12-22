import type { PermissionAction } from "@/generated/prisma/client";
import { makeMembership } from "./make-membership";
import { makeRole } from "./make-role";
import { makeUser } from "./make-user";
import { personCtx } from "./person-ctx";

// Another signed-in member of an existing workspace, whose role has only the given grants.
export async function addMember(workspaceId: string, grants: [string, PermissionAction][]) {
  const role = await makeRole(workspaceId, grants);
  const user = await makeUser({ name: "ZZ UX TEST member" });
  await makeMembership(user.id, workspaceId, role.id);
  return { userId: user.id, ctx: personCtx(user.id, workspaceId, role.id) };
}
