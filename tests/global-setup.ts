// Vitest global setup: notes when the run began and, when everything has finished, deletes the test workspaces that
// earlier runs left behind (created before this run began). Skipped quietly when there is no test database.
export default function setup(): () => Promise<void> {
  const startedAt = new Date();
  return async () => {
    await import("dotenv/config");
    const url = process.env.TEST_DATABASE_URL;
    if (!url || !/test/i.test(decodeURIComponent(new URL(url).pathname))) return;
    try {
      const { assertOakportalDatabaseUrl } = await import("../src/lib/db/assert-oakportal-db");
      const { PrismaPg } = await import("@prisma/adapter-pg");
      const { Pool } = await import("pg");
      const { PrismaClient } = await import("../src/generated/prisma/client");
      const { purgeOldTestUsers } = await import("./integration/helpers/purge-old-test-users");
      const { purgeOldTestWorkspaces } = await import("./integration/helpers/purge-old-test-workspaces");
      // Own pool, ended below: the app's shared client keeps its idle pg connections for 10 s, which held every vitest
      // run open for 10 s at the end ("close timed out after 10000ms").
      const pool = new Pool({ ...assertOakportalDatabaseUrl(url, "TEST_DATABASE_URL"), max: 2 });
      const db = new PrismaClient({ adapter: new PrismaPg(pool) });
      try {
        // Two hours of slack, so a teardown never removes workspaces of another test run still going on this machine.
        const cutoff = new Date(startedAt.getTime() - 2 * 60 * 60 * 1000);
        await purgeOldTestWorkspaces(db, cutoff);
        await purgeOldTestUsers(db, cutoff);
      } finally {
        await db.$disconnect();
        await pool.end().catch(() => undefined);
      }
    } catch {
      // Clean-up is a courtesy; it never fails a test run.
    }
  };
}
