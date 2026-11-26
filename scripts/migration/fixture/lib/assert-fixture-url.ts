import { parseCheckedPgUrl } from "@/lib/db/parse-checked-pg-url";
import { FIXTURE_DB_NAME, FIXTURE_PORT } from "./fixture-config";

/**
 * Guard for every connection the fixture scripts make: only oakcloud_fixture on
 * port 5434 is accepted. The URL is never echoed back in messages.
 */
export function assertFixtureUrl(url: string): void {
  const config = parseCheckedPgUrl(url, "fixture connection");
  if (config.port !== FIXTURE_PORT) {
    throw new Error(`fixture connection must use port ${FIXTURE_PORT}`);
  }
  if (config.database !== FIXTURE_DB_NAME) {
    throw new Error(`fixture connection must target the ${FIXTURE_DB_NAME} database`);
  }
}
