import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";

// Email addresses for user ids, for matching a team member to the same person elsewhere (a signer). User is an identity table, so
// this uses the raw client with select {id, email} only, and only for users who are members of the caller's workspace.
export async function loadUserEmails(ctx: Ctx, userIds: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(userIds)];
  if (unique.length === 0) return new Map();
  const users = await db.user.findMany({
    where: { id: { in: unique }, memberships: { some: { workspaceId: ctx.workspaceId } } },
    select: { id: true, email: true },
  });
  return new Map(users.map((user) => [user.id, user.email]));
}
