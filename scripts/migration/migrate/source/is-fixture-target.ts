import type { SourceTarget } from "./source-target";

// The one database the made-up fixture lives in. It is on Oakportal's own container, so it is not real data.
export const FIXTURE_DATABASE = "oakcloud_fixture";
export const FIXTURE_PORT = 5434;

// True only for the made-up fixture database on 127.0.0.1 or localhost, port 5434.
export function isFixtureTarget(target: SourceTarget): boolean {
  const localHost = target.host === "127.0.0.1" || target.host === "localhost";
  return localHost && target.port === FIXTURE_PORT && target.database === FIXTURE_DATABASE;
}
