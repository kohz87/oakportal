import { assertFixtureUrl } from "./assert-fixture-url";
import { countPublicTables } from "./count-public-tables";
import { openClient } from "./open-client";

/** Table count of the fixture, read with a short-lived connection. */
export async function fixturePublicTables(fixtureUrl: string): Promise<number> {
  assertFixtureUrl(fixtureUrl);
  const client = await openClient(fixtureUrl);
  try {
    return await countPublicTables(client);
  } finally {
    await client.end();
  }
}
