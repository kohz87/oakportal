const OAKCLOUD_PORT = 5433;
const DEFAULT_POSTGRES_PORT = 5432;
const DEFAULT_ALLOWED_PORTS = "5434";

// Ports from OAKPORTAL_DB_PORTS (comma-separated). Empty or unset falls back to the default.
function allowedPorts(): number[] {
  const raw = (process.env.OAKPORTAL_DB_PORTS ?? "").trim() || DEFAULT_ALLOWED_PORTS;
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part !== "")
    .map(Number);
}

// The database name from the URL path, percent-decoded when possible.
function databaseName(pathname: string): string {
  const raw = pathname.replace(/^\//, "");
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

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
