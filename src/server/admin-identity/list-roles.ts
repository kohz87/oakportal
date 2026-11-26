// Identity admin — raw client sanctioned by CONTRACTS §2 (pending)
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertPersonCtx } from "./assert-person";
import { ROLE_SUMMARY_SELECT, toRoleSummary, type RoleSummary } from "./role-summary";

// The workspace's roles, system roles first, with how many people hold each and how many grants it has.
export async function listRoles(ctx: Ctx): Promise<RoleSummary[]> {
  assertPersonCtx(ctx);
  await requirePermission(ctx, "roles", "read");
  const rows = await db.role.findMany({
    where: { workspaceId: ctx.workspaceId },
    orderBy: [{ isSystem: "desc" }, { createdAt: "asc" }, { name: "asc" }],
    select: ROLE_SUMMARY_SELECT,
  });
  return rows.map(toRoleSummary);
}
