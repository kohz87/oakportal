import { FIXTURE_DB_NAME, FIXTURE_PORT } from "./fixture-config";

/**
 * Guard for every connection the fixture scripts make: only oakcloud_fixture on
 * port 5434 is accepted. The URL is never echoed back in messages.
 */
export function assertFixtureUrl(url: string): void {
  const parsed = new URL(url);
  const name = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
  if (parsed.port !== String(FIXTURE_PORT)) {
    throw new Error(`fixture connection must use port ${FIXTURE_PORT}`);
  }
  if (name !== FIXTURE_DB_NAME) {
    throw new Error(`fixture connection must target the ${FIXTURE_DB_NAME} database`);
  }
}
