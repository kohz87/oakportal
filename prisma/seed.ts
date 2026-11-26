import "dotenv/config";
import { assertSafeSeedTarget, describeDatabaseTarget } from "./seed-data/guard";
import { requireEnv } from "./seed-data/env";
import { createSeedClient } from "./seed-data/client";
import { upsertWorkspaces } from "./seed-data/workspaces";
import { upsertRoles } from "./seed-data/roles";
import { upsertUsers } from "./seed-data/users";
import { countSeededRows } from "./seed-data/counts";

// Fills the development database with made-up sample data. Safe to run repeatedly.
// Usage: SEED_PASSWORD=... npx tsx prisma/seed.ts
async function main(): Promise<void> {
  const databaseUrl = requireEnv("DATABASE_URL");
  assertSafeSeedTarget(databaseUrl);
  const seedPassword = requireEnv("SEED_PASSWORD");

  console.log(`Seeding ${describeDatabaseTarget(databaseUrl)}`);
  const { db, pool } = createSeedClient(databaseUrl);
  try {
    const workspaceIds = await upsertWorkspaces(db);
    const roleIds = await upsertRoles(db, workspaceIds);
    await upsertUsers(db, seedPassword, workspaceIds, roleIds);

    const counts = await countSeededRows(db);
    console.log("Row counts after seed:");
    console.log(`  Workspace        ${counts.workspaces}`);
    console.log(`  Role             ${counts.roles}`);
    console.log(`  RolePermission   ${counts.rolePermissions}`);
    console.log(`  User             ${counts.users}`);
    console.log(`  Membership       ${counts.memberships}`);
    for (const [slug, n] of Object.entries(counts.permissionsByWorkspace)) {
      console.log(`  permissions in ${slug}: ${n}`);
    }
  } finally {
    await db.$disconnect();
    await pool.end();
  }
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`Seed failed: ${message}`);
  process.exitCode = 1;
});
