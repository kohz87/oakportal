import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { makeMembership } from "./make-membership";
import { makeRole } from "./make-role";
import { makeUser } from "./make-user";
import { makeWorkspace } from "./make-workspace";
import { personCtx } from "./person-ctx";

// A workspace with one signed-in member whose role has the given grants, and a made-up company to file under.
export async function makeVaultUser(label: string, grants: [string, PermissionAction][]) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const company = await db.company.create({
    data: { workspaceId: ws.id, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." },
  });
  return { workspaceId: ws.id, userId: user.id, company, ctx: personCtx(user.id, ws.id, role.id) };
}
