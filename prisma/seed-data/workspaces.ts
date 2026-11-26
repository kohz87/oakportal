import type { PrismaClient } from "../../src/generated/prisma/client";

export const WORKSPACE_SEEDS = [
  { slug: "oaktree", name: "Oaktree Solutions" },
  { slug: "demo", name: "Oaktree Demo" },
] as const;

// Upserts both workspaces by slug. Returns workspace ids keyed by slug.
export async function upsertWorkspaces(db: PrismaClient): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  for (const seed of WORKSPACE_SEEDS) {
    const workspace = await db.workspace.upsert({
      where: { slug: seed.slug },
      create: { slug: seed.slug, name: seed.name },
      update: { name: seed.name },
    });
    ids.set(seed.slug, workspace.id);
  }
  return ids;
}
