import { db } from "@/lib/db/client";

// The role of an active member of the workspace (the member and the person must both be active), or null when the person is not a member.
// Membership is an identity table, so this uses the raw client and reads no personal fields.
export async function loadActiveMemberRoleId(workspaceId: string, userId: string): Promise<string | null> {
  const row = await db.membership.findFirst({
    where: { workspaceId, userId, status: "ACTIVE", user: { status: "ACTIVE" } },
    select: { roleId: true },
  });
  return row?.roleId ?? null;
}
