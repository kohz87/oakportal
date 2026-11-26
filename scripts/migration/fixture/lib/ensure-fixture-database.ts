import { FIXTURE_DB_NAME } from "./fixture-config";
import { openClient } from "./open-client";

/**
 * Creates oakcloud_fixture if missing. With reset, drops it first.
 * Only the literal fixture name is ever dropped.
 */
export async function ensureFixtureDatabase(serverUrl: string, reset: boolean): Promise<void> {
  const admin = await openClient(serverUrl);
  try {
    if (reset) {
      await admin.query(`DROP DATABASE IF EXISTS "${FIXTURE_DB_NAME}" WITH (FORCE)`);
      console.log(`dropped ${FIXTURE_DB_NAME}`);
    }
    const found = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [FIXTURE_DB_NAME]);
    if (found.rowCount === 0) {
      await admin.query(`CREATE DATABASE "${FIXTURE_DB_NAME}"`);
      console.log(`created ${FIXTURE_DB_NAME}`);
    }
  } finally {
    await admin.end();
  }
}
