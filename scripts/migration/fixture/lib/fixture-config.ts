import { join } from "node:path";
import { config } from "dotenv";
import { parseCheckedPgUrl } from "@/lib/db/parse-checked-pg-url";
import { APP_DIR } from "./fixture-paths";

export const FIXTURE_DB_NAME = "oakcloud_fixture";
export const FIXTURE_PORT = 5434;

export interface FixtureUrls {
  /** Oakportal's own connection (used only to create or drop the fixture database). */
  serverUrl: string;
  /** Connection to oakcloud_fixture on the same container. */
  fixtureUrl: string;
}

/**
 * Reads Oakportal's DATABASE_URL from the app's .env. The value is never printed.
 * Refuses anything that is not our container on port 5434.
 */
export function readFixtureUrls(): FixtureUrls {
  config({ path: join(APP_DIR, ".env"), quiet: true });
  const raw = process.env.DATABASE_URL;
  if (!raw || raw.trim() === "") {
    throw new Error("DATABASE_URL is not set in the Oakportal app .env");
  }
  const server = new URL(raw.trim());
  // Refuses query parameters and PG* variables that could redirect the connection.
  const checked = parseCheckedPgUrl(raw, "DATABASE_URL");
  if (checked.port !== FIXTURE_PORT) {
    throw new Error(`DATABASE_URL must use port ${FIXTURE_PORT} (the Oakportal container); refusing to continue`);
  }
  const fixture = new URL(server.toString());
  fixture.pathname = `/${FIXTURE_DB_NAME}`;
  return { serverUrl: server.toString(), fixtureUrl: fixture.toString() };
}
