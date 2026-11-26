import { assertFixtureUrl } from "./assert-fixture-url";
import { openClient } from "./open-client";

/** Applies the generated DDL to oakcloud_fixture in one transaction. */
export async function applyFixtureSchema(fixtureUrl: string, sql: string): Promise<void> {
  assertFixtureUrl(fixtureUrl);
  const client = await openClient(fixtureUrl);
  try {
    await client.query("BEGIN");
    await client.query(sql);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`applying the schema failed: ${message}`);
  } finally {
    await client.end();
  }
}
