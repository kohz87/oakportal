// Returns "host:port/database" with no credentials, for log lines.
export function describeDatabaseTarget(databaseUrl: string): string {
  const parsed = new URL(databaseUrl);
  const port = parsed.port || "5432";
  return `${parsed.hostname}:${port}/${parsed.pathname.replace(/^\//, "")}`;
}
