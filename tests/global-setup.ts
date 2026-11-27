// Vitest global setup: notes when the run began and, when everything has finished, deletes the test workspaces that
// earlier runs left behind (created before this run began). Skipped quietly when there is no test database.
export default function setup(): () => Promise<void> {
  const startedAt = new Date();
  return async () => {
    await import("dotenv/config");
    const url = process.env.TEST_DATABASE_URL;
    if (!url || !/test/i.test(decodeURIComponent(new URL(url).pathname))) return;
    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = url;
    try {
      const { assertOakportalDatabaseUrl } = await import("../src/lib/db/assert-oakportal-db");
      assertOakportalDatabaseUrl(url, "TEST_DATABASE_URL");
      const { db } = await import("../src/lib/db/client");
      const { purgeOldTestWorkspaces } = await import("./integration/helpers/purge-old-test-workspaces");
      try {
        // Two hours of slack, so a teardown never removes workspaces of another test run still going on this machine.
        await purgeOldTestWorkspaces(db, new Date(startedAt.getTime() - 2 * 60 * 60 * 1000));
      } finally {
        await db.$disconnect();
      }
    } catch {
      // Clean-up is a courtesy; it never fails a test run.
    } finally {
      if (previous === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = previous;
    }
  };
}
