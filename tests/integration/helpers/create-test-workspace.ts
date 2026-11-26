import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";

export interface TestWorkspace {
  workspaceId: string;
  ctx: Ctx;
}

// Makes a workspace with a unique name and slug so each test stands alone.
export async function createTestWorkspace(db: PrismaClient, label: string): Promise<TestWorkspace> {
  const suffix = randomBytes(6).toString("hex");
  const workspace = await db.workspace.create({
    data: { name: "Kopi Lane Test " + label + " " + suffix, slug: "test-" + label + "-" + suffix },
  });
  return {
    workspaceId: workspace.id,
    ctx: {
      userId: "test-user-" + suffix,
      workspaceId: workspace.id,
      roleId: "test-role",
      actor: "person",
      channel: "portal",
    },
  };
}
