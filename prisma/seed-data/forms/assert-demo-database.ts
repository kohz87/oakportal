// Refuses to seed unless the database is not named fresh, live or prod, and both the oaktree and demo workspaces exist with
// their seed names. The message names the database only, never the URL.
import type { PrismaClient } from "../../../src/generated/prisma/client";
import { WORKSPACE_SEEDS } from "../workspaces";

const REFUSED_NAME = /fresh|live|prod/i;

export async function assertDemoDatabase(db: PrismaClient): Promise<void> {
  const rows = await db.$queryRaw<{ name: string }[]>`select current_database() as name`;
  const name = rows[0]?.name ?? "";
  if (name === "" || REFUSED_NAME.test(name)) {
    throw new Error(`Refusing to seed database "${name}": the name must not be empty or match fresh, live or prod.`);
  }
  const found = await db.workspace.findMany({
    where: { slug: { in: WORKSPACE_SEEDS.map((seed) => seed.slug) } },
    select: { slug: true, name: true },
  });
  for (const seed of WORKSPACE_SEEDS) {
    const row = found.find((candidate) => candidate.slug === seed.slug);
    if (!row || row.name !== seed.name) {
      throw new Error(`Refusing to seed database "${name}": the "${seed.slug}" workspace with its seed name is missing.`);
    }
  }
}
