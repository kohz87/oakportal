import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";

export type WorkspaceMember = { id: string; name: string; email: string; roleName: string };

// Active people with a membership in the caller's workspace, sorted by name. User is an identity table, so this
// uses the raw client and selects only the four fields below.
export async function listWorkspaceMembers(ctx: Ctx): Promise<WorkspaceMember[]> {
  const rows = await db.membership.findMany({
    where: { workspaceId: ctx.workspaceId, status: "ACTIVE", user: { status: "ACTIVE" } },
    select: {
      user: { select: { id: true, name: true, email: true } },
      role: { select: { name: true } },
    },
  });
  return rows
    .map((row) => ({ id: row.user.id, name: row.user.name, email: row.user.email, roleName: row.role.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
