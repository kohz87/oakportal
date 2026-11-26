import type { CheckedPgConfig } from "./checked-pg-config";
import { assertNoPgEnv } from "./assert-no-pg-env";
import { checkQueryParams } from "./check-query-params";
import { decodeUrlPart } from "./decode-url-part";

const HOST_CHARS = /^[A-Za-z0-9._:-]+$/;

// Parses a connection string into explicit values. Messages name the setting and the reason, never the URL (it holds
// the password). Refused: PG* host/port/database variables, any query parameter outside a short list, a missing host,
// port, database or user (pg would fill them from the environment), a socket path, and an encoded host name.
export function parseCheckedPgUrl(
  url: string | undefined,
  label: string,
  env: Record<string, string | undefined> = process.env,
): CheckedPgConfig {
  if (url === undefined || url.trim() === "") throw new Error(`${label} is not set`);
  assertNoPgEnv(env, label);
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    throw new Error(`${label} is not a valid URL`);
  }
  if (parsed.protocol !== "postgresql:" && parsed.protocol !== "postgres:") {
    throw new Error(`${label} must start with postgresql://`);
  }
  const extras = checkQueryParams(parsed.searchParams, label);
  const host = decodeUrlPart(parsed.hostname, label).replace(/^\[(.*)\]$/, "$1");
  if (host === "") throw new Error(`${label} must name the host explicitly`);
  if (!HOST_CHARS.test(host)) throw new Error(`${label} has a host name that is not allowed (socket path or encoded characters)`);
  if (parsed.port === "") throw new Error(`${label} must give the port explicitly`);
  const port = Number(parsed.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`${label} has an invalid port`);
  const database = decodeUrlPart(parsed.pathname.replace(/^\//, ""), label);
  if (database === "" || database.includes("/")) throw new Error(`${label} must name the database explicitly`);
  const user = decodeUrlPart(parsed.username, label);
  if (user === "") throw new Error(`${label} must name the user explicitly`);
  const password = decodeUrlPart(parsed.password, label);
  return { host, port, database, user, ...(password === "" ? {} : { password }), ...extras };
}
