import { readFixtureUrls } from "../../../scripts/migration/fixture/lib/fixture-config";
import { openClient } from "../../../scripts/migration/fixture/lib/open-client";

// The oakcloud_fixture URL when the fixture container answers, otherwise null (the parity test is then skipped).
export async function readAvailableFixtureUrl(): Promise<string | null> {
  try {
    const url = readFixtureUrls().fixtureUrl;
    const client = await openClient(url);
    await client.end();
    return url;
  } catch {
    return null;
  }
}
