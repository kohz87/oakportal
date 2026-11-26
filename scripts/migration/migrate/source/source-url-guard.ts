import { OAKCLOUD_PORT } from "@/lib/db/db-port-constants";
import type { CheckedPgConfig } from "@/lib/db/checked-pg-config";
import { parseCheckedPgUrl } from "@/lib/db/parse-checked-pg-url";
import { FIXTURE_DATABASE, FIXTURE_PORT, isFixtureTarget } from "./is-fixture-target";
import { sameDatabase } from "./same-database";
import type { SourceTarget } from "./source-target";

export { FIXTURE_DATABASE, FIXTURE_PORT, isFixtureTarget };
export type { SourceTarget };

// Refuses the source URL unless it is safe to read, and returns the checked values the connection must use (never the
// raw string). The message names the rule, never the URL (it holds the password).
// Rules: an explicit SOURCE_DATABASE_URL with host, port, database and user spelled out; no PG* host/port/database
// environment variables and no query parameter that could redirect the connection (B2); never the same database as the
// Oakportal target; port 5433 or a name containing "oakcloud" only when MIGRATION_ALLOW_REAL_SOURCE=yes, except the
// made-up fixture on our container.
export function assertSafeSourceUrl(url: string | undefined, env: Record<string, string | undefined>): CheckedPgConfig {
  const config = parseCheckedPgUrl(url, "SOURCE_DATABASE_URL", env);

  const isFixture = isFixtureTarget(config);
  const looksLikeOakcloud =
    config.port === OAKCLOUD_PORT || /oakcloud/i.test(config.database) || /oakcloud/i.test(config.host);
  if (looksLikeOakcloud && !isFixture && env.MIGRATION_ALLOW_REAL_SOURCE !== "yes") {
    throw new Error(
      "SOURCE_DATABASE_URL points at what looks like Oakcloud's database (port 5433 or a name containing 'oakcloud'). " +
        "Refused unless MIGRATION_ALLOW_REAL_SOURCE=yes is set.",
    );
  }

  if (env.DATABASE_URL && sameDatabase(config, parseCheckedPgUrl(env.DATABASE_URL, "DATABASE_URL", env))) {
    throw new Error("SOURCE_DATABASE_URL and DATABASE_URL are the same database. The source must never be the target.");
  }
  return config;
}
