// The development seed must never write to the other system's database (port 5433).
const FORBIDDEN_PORT = "5433";

// Returns "host:port/database" with no credentials, for log lines.
export function describeDatabaseTarget(databaseUrl: string): string {
  const parsed = new URL(databaseUrl);
  const port = parsed.port || "5432";
  return `${parsed.hostname}:${port}/${parsed.pathname.replace(/^\//, "")}`;
}

// Throws when DATABASE_URL points at port 5433. Checks the parsed port and the raw string.
export function assertSafeSeedTarget(databaseUrl: string): void {
  let port: string;
  try {
    port = new URL(databaseUrl).port;
  } catch {
    throw new Error("DATABASE_URL is not a valid URL. Check the app .env file.");
  }
  if (port === FORBIDDEN_PORT || /[:=]5433(?!\d)/.test(databaseUrl)) {
    throw new Error(
      "Refusing to seed: DATABASE_URL points at port 5433, which is a different system's database. " +
        "The Oakportal development database is on port 5434.",
    );
  }
}
