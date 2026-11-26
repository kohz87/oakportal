import { assertOakportalDatabaseUrl } from "../../src/lib/db/assert-oakportal-db";

// Returns "host:port/database" with no credentials, for log lines.
export function describeDatabaseTarget(databaseUrl: string): string {
  const parsed = new URL(databaseUrl);
  const port = parsed.port || "5432";
  return `${parsed.hostname}:${port}/${parsed.pathname.replace(/^\//, "")}`;
}

// The development seed must never write to another system's database (Oakcloud, port 5433).
export function assertSafeSeedTarget(databaseUrl: string): void {
  assertOakportalDatabaseUrl(databaseUrl);
}
