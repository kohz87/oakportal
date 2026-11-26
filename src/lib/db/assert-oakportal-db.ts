import { allowedPorts } from "./allowed-ports";
import type { CheckedPgConfig } from "./checked-pg-config";
import { OAKCLOUD_PORT } from "./db-port-constants";
import { parseCheckedPgUrl } from "./parse-checked-pg-url";

// Refuses any connection string that could reach Oakcloud's database, and returns the checked values for pg to connect
// with (never the raw string). Messages name the setting and the reason, never the URL (it holds the password).
export function assertOakportalDatabaseUrl(
  url: string | undefined,
  label = "DATABASE_URL",
  env: Record<string, string | undefined> = process.env,
): CheckedPgConfig {
  const config = parseCheckedPgUrl(url, label, env);

  if (config.port === OAKCLOUD_PORT) {
    throw new Error(`${label} uses port 5433, which belongs to Oakcloud. Oakportal must use its own database.`);
  }

  if (/oakcloud/i.test(config.database) || /oakcloud/i.test(config.host)) {
    throw new Error(`${label} names an Oakcloud database (database name or host contains "oakcloud")`);
  }

  const allowed = allowedPorts();
  if (!allowed.includes(config.port)) {
    throw new Error(`${label} port ${config.port} is not in OAKPORTAL_DB_PORTS (allowed: ${allowed.join(", ")})`);
  }
  return config;
}
