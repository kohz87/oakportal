import "dotenv/config";
import { assertOakportalDatabaseUrl } from "@/lib/db/assert-oakportal-db";

// Points the app's db client at TEST_DATABASE_URL and loads it. Must be called before any
// module that imports the db client is loaded, because the client reads DATABASE_URL on import.
export async function loadTestDb() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL is not set. Integration tests need the test database.");
  assertOakportalDatabaseUrl(url, "TEST_DATABASE_URL");
  if (!/test/i.test(new URL(url).pathname)) {
    throw new Error("TEST_DATABASE_URL must point at a database whose name contains 'test'.");
  }
  process.env.DATABASE_URL = url;
  const { db } = await import("@/lib/db/client");
  return db;
}
