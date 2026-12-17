import { db } from "@/lib/db/client";

// The account email of an active person who is an active member of the workspace, or null. User and Membership are identity
// tables, so this uses the raw client and selects only the email.
export async function loadActiveMemberEmail(workspaceId: string, userId: string): Promise<string | null> {
  const user = await db.user.findFirst({
    where: { id: userId, status: "ACTIVE", memberships: { some: { workspaceId, status: "ACTIVE" } } },
    select: { email: true },
  });
  return user?.email ?? null;
}
