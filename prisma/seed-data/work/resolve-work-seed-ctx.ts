import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";

// Services check requirePermission, and a ctx with no role has no permissions. The work seed therefore runs
// as the workspace Admin: a ctx without a role borrows the Admin role and that role's earliest member.
export async function resolveWorkSeedCtx(db: PrismaClient, workspaceId: string, ctx: Ctx): Promise<Ctx> {
  if (ctx.workspaceId !== workspaceId) throw new Error("Seed bug: the ctx belongs to another workspace");
  if (ctx.roleId !== null) return ctx;
  const admin = await db.role.findFirst({ where: { workspaceId, name: "Admin" }, select: { id: true } });
  if (!admin) throw new Error("Seed bug: the Admin role is missing in this workspace");
  const member = await db.membership.findFirst({
    where: { workspaceId, roleId: admin.id },
    orderBy: { createdAt: "asc" },
    select: { userId: true },
  });
  if (!member) throw new Error("Seed bug: no Admin member in this workspace");
  return { ...ctx, roleId: admin.id, userId: ctx.userId ?? member.userId };
}
