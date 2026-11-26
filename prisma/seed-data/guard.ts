import { assertOakportalDatabaseUrl } from "../../src/lib/db/assert-oakportal-db";

// The development seed must never write to another system's database (Oakcloud, port 5433).
export function assertSafeSeedTarget(databaseUrl: string): void {
  assertOakportalDatabaseUrl(databaseUrl);
}
