// The signed-in context the made-up forms are created under: the oaktree workspace and its Admin user, as prisma/seed.ts builds it.
import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";

const ADMIN_NAME = "Mei Ling Tan";

export async function findUxSeedCtx(db: PrismaClient): Promise<Ctx> {
  const workspace = await db.workspace.findUnique({ where: { slug: "oaktree" }, select: { id: true } });
  if (!workspace) throw new Error("The oaktree workspace is missing. Run the main seed first.");
  const membership = await db.membership.findFirst({
    where: { workspaceId: workspace.id, user: { name: ADMIN_NAME }, role: { name: "Admin" } },
    select: { userId: true, roleId: true },
  });
  if (!membership) throw new Error("The oaktree Admin user is missing. Run the main seed first.");
  return {
    userId: membership.userId,
    workspaceId: workspace.id,
    roleId: membership.roleId,
    actor: "person",
    channel: "portal",
    actorName: ADMIN_NAME,
  };
}
