// The only query parameters a database URL may carry. "schema" is Prisma-style and ignored by pg; "sslmode" and
// "application_name" are carried into the config. Anything else (host, port, hostaddr, dbname, options, service ...)
// could redirect the connection after the URL was checked, so it is refused.
const ALLOWED = new Set(["schema", "sslmode", "application_name"]);

export interface CheckedParams {
  application_name?: string;
  ssl?: boolean | { rejectUnauthorized: boolean };
}

export function checkQueryParams(params: URLSearchParams, label: string): CheckedParams {
  const out: CheckedParams = {};
  const seen = new Set<string>();
  for (const [name, value] of params) {
    if (!ALLOWED.has(name)) throw new Error(`${label} has the query parameter "${name}", which is not allowed`);
    if (seen.has(name)) throw new Error(`${label} repeats the query parameter "${name}"`);
    seen.add(name);
    if (name === "application_name") out.application_name = value;
    if (name === "sslmode") {
      if (value === "disable") out.ssl = false;
      // "require" and "prefer" keep full certificate and host name checks (as pg-connection-string always did).
      // Skipping the check is an explicit opt-in: sslmode=no-verify.
      else if (value === "no-verify") out.ssl = { rejectUnauthorized: false };
      else if (value === "require" || value === "prefer" || value === "verify-full" || value === "verify-ca") out.ssl = true;
      else throw new Error(`${label} has an sslmode that is not supported`);
    }
  }
  return out;
}
