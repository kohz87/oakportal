import type { CheckedPgConfig } from "@/lib/db/checked-pg-config";
import { parseCheckedPgUrl } from "@/lib/db/parse-checked-pg-url";
import { FIXTURE_DATABASE, FIXTURE_PORT, isFixtureTarget } from "./is-fixture-target";
import { sameDatabase } from "./same-database";
import type { SourceTarget } from "./source-target";

export { FIXTURE_DATABASE, FIXTURE_PORT, isFixtureTarget };
export type { SourceTarget };

// Refuses the source URL unless it is the made-up fixture, and returns the checked values the connection must use (never the
// raw string). The message names the rule, never the URL (it holds the password).
// Rules: an explicit SOURCE_DATABASE_URL with host, port, database and user spelled out; no PG* host/port/database
// environment variables and no query parameter that could redirect the connection (B2); and then an allow-list of one: the
// database oakcloud_fixture on 127.0.0.1 or localhost, port 5434. There is no override, so the migrator can never open a
// connection to a real Oakcloud database. Real data comes in through an .oakbackup.
export function assertSafeSourceUrl(url: string | undefined, env: Record<string, string | undefined>): CheckedPgConfig {
  const config = parseCheckedPgUrl(url, "SOURCE_DATABASE_URL", env);
  if (!isFixtureTarget(config)) {
    throw new Error(
      "SOURCE_DATABASE_URL is refused: the migrator connects only to the made-up fixture database (" +
        FIXTURE_DATABASE + " on 127.0.0.1 or localhost, port " + FIXTURE_PORT + "). Import real Oakcloud data from an .oakbackup file.",
    );
  }
  if (env.DATABASE_URL && sameDatabase(config, parseCheckedPgUrl(env.DATABASE_URL, "DATABASE_URL", env))) {
    throw new Error("SOURCE_DATABASE_URL and DATABASE_URL are the same database. The source must never be the target.");
  }
  return config;
}
