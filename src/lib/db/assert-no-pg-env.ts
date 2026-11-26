// Environment variables that libpq-style clients use to pick a host, port or database. pg reads them for any value the
// config leaves out, so a run with one of them set is refused instead of trusted.
const PG_ENV_NAMES = ["PGHOST", "PGHOSTADDR", "PGPORT", "PGDATABASE", "PGSERVICE", "PGSERVICEFILE"] as const;

export function assertNoPgEnv(env: Record<string, string | undefined>, label: string): void {
  for (const name of PG_ENV_NAMES) {
    const value = env[name];
    if (value !== undefined && value !== "") {
      throw new Error(`${name} is set in the environment, which could redirect the ${label} connection. Unset it and run again.`);
    }
  }
}
