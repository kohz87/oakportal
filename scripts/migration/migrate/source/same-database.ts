import type { CheckedPgConfig } from "@/lib/db/checked-pg-config";

const LOOPBACK = new Set(["localhost", "127.0.0.1", "::1", "0.0.0.0"]);

// Two checked targets are the same database when host (loopback names count as one), port and database match.
export function sameDatabase(a: CheckedPgConfig, b: CheckedPgConfig): boolean {
  const host = (h: string): string => (LOOPBACK.has(h.toLowerCase()) ? "loopback" : h.toLowerCase());
  return host(a.host) === host(b.host) && a.port === b.port && a.database === b.database;
}
