import "dotenv/config";
import { afterAll, beforeAll } from "vitest";
import { Client } from "pg";

// Test files that import the Oakcloud fixture backup, purge the fixture workspaces, or take the install import lock all
// touch the same fixed rows of the test database, so they must not run at the same time. Call holdFixtureLock() once at
// the top of such a file: it takes a Postgres session advisory lock on its own connection in beforeAll and releases it
// in afterAll. Files hold the lock for the whole file, one at a time; every other test file still runs in parallel.
const LOCK_NAME = "oakportal-test:oakcloud-fixture";
const WAIT_MS = 10 * 60_000;

export function holdFixtureLock(): void {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) return;
  let client: Client | null = null;
  beforeAll(async () => {
    client = new Client({ connectionString: url });
    await client.connect();
    await client.query("SELECT pg_advisory_lock(hashtext($1))", [LOCK_NAME]);
  }, WAIT_MS);
  afterAll(async () => {
    if (!client) return;
    try {
      await client.query("SELECT pg_advisory_unlock(hashtext($1))", [LOCK_NAME]);
    } finally {
      await client.end();
      client = null;
    }
  }, 30_000);
}
