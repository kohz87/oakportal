import { DEFAULT_POSTGRES_PORT, OAKCLOUD_PORT } from "@/lib/db/db-port-constants";
import { databaseName } from "@/lib/db/database-name";
import { FIXTURE_DATABASE, FIXTURE_PORT, isFixtureTarget } from "./is-fixture-target";
import { sameDatabase } from "./same-database";
import type { SourceTarget } from "./source-target";

export { FIXTURE_DATABASE, FIXTURE_PORT, isFixtureTarget };
export type { SourceTarget };

// Refuses the source URL unless it is safe to read. The message names the rule, never the URL (it holds the password).
// Rules: an explicit SOURCE_DATABASE_URL; never the same database as the Oakportal target; port 5433 or a name
// containing "oakcloud" only when MIGRATION_ALLOW_REAL_SOURCE=yes, except the made-up fixture on our container.
export function assertSafeSourceUrl(
  url: string | undefined,
  env: Record<string, string | undefined>,
): SourceTarget {
  if (url === undefined || url.trim() === "") {
    throw new Error("SOURCE_DATABASE_URL is not set. The migrator reads the source only from that variable.");
  }
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    throw new Error("SOURCE_DATABASE_URL is not a valid URL");
  }
  if (parsed.protocol !== "postgresql:" && parsed.protocol !== "postgres:") {
    throw new Error("SOURCE_DATABASE_URL must start with postgresql://");
  }
  const port = parsed.port === "" ? DEFAULT_POSTGRES_PORT : Number(parsed.port);
  const database = databaseName(parsed.pathname);
  const host = parsed.hostname;
  const target = { host, port, database };

  const isFixture = isFixtureTarget(target);
  const looksLikeOakcloud = port === OAKCLOUD_PORT || /oakcloud/i.test(database) || /oakcloud/i.test(host);
  if (looksLikeOakcloud && !isFixture && env.MIGRATION_ALLOW_REAL_SOURCE !== "yes") {
    throw new Error(
      "SOURCE_DATABASE_URL points at what looks like Oakcloud's database (port 5433 or a name containing 'oakcloud'). " +
        "Refused unless MIGRATION_ALLOW_REAL_SOURCE=yes is set.",
    );
  }

  const targetUrl = env.DATABASE_URL;
  if (targetUrl && sameDatabase(url, targetUrl)) {
    throw new Error("SOURCE_DATABASE_URL and DATABASE_URL are the same database. The source must never be the target.");
  }
  return target;
}
