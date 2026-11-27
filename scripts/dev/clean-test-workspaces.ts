import "dotenv/config";
import { assertOakportalDatabaseUrl } from "../../src/lib/db/assert-oakportal-db";

// Deletes the workspaces that tests left behind in the TEST database (slug "test-..." and the form tests' random slugs),
// all of them created before now. Run with: npx tsx scripts/dev/clean-test-workspaces.ts
// It refuses to run unless TEST_DATABASE_URL names a database with "test" in its name, and prints only counts.
async function main(): Promise<void> {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL is not set.");
  assertOakportalDatabaseUrl(url, "TEST_DATABASE_URL");
  if (!/test/i.test(decodeURIComponent(new URL(url).pathname))) throw new Error("TEST_DATABASE_URL must name a test database.");
  process.env.DATABASE_URL = url;
  const { db } = await import("../../src/lib/db/client");
  const { purgeOldTestWorkspaces } = await import("../../tests/integration/helpers/purge-old-test-workspaces");
  const before = await db.workspace.count();
  const removed = await purgeOldTestWorkspaces(db, new Date());
  console.log("Workspaces before: " + before + ", removed: " + removed + ", left: " + (await db.workspace.count()));
  await db.$disconnect();
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : "failed");
  process.exitCode = 1;
});
