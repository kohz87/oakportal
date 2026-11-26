import { allowedPorts } from "./allowed-ports";
import { databaseName } from "./database-name";
import { DEFAULT_POSTGRES_PORT, OAKCLOUD_PORT } from "./db-port-constants";

// Refuses any connection string that could reach Oakcloud's database.
// Messages name the setting and the reason, never the URL (it holds the password).
export function assertOakportalDatabaseUrl(url: string | undefined, label = "DATABASE_URL"): void {
  if (url === undefined || url.trim() === "") {
    throw new Error(`${label} is not set`);
  }

  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    throw new Error(`${label} is not a valid URL`);
  }

  if (parsed.protocol !== "postgresql:" && parsed.protocol !== "postgres:") {
    throw new Error(`${label} must start with postgresql://`);
  }

  const port = parsed.port === "" ? DEFAULT_POSTGRES_PORT : Number(parsed.port);

  if (port === OAKCLOUD_PORT) {
    throw new Error(`${label} uses port 5433, which belongs to Oakcloud. Oakportal must use its own database.`);
  }

  const name = databaseName(parsed.pathname);
  if (/oakcloud/i.test(name) || /oakcloud/i.test(parsed.hostname)) {
    throw new Error(`${label} names an Oakcloud database (database name or host contains "oakcloud")`);
  }

  const allowed = allowedPorts();
  if (!allowed.includes(port)) {
    throw new Error(`${label} port ${port} is not in OAKPORTAL_DB_PORTS (allowed: ${allowed.join(", ")})`);
  }
}
