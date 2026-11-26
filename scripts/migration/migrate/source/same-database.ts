import { DEFAULT_POSTGRES_PORT } from "@/lib/db/db-port-constants";
import { databaseName } from "@/lib/db/database-name";

export function sameDatabase(a: string, b: string): boolean {
  try {
    const x = new URL(a.trim());
    const y = new URL(b.trim());
    const portX = x.port === "" ? DEFAULT_POSTGRES_PORT : Number(x.port);
    const portY = y.port === "" ? DEFAULT_POSTGRES_PORT : Number(y.port);
    return x.hostname === y.hostname && portX === portY && databaseName(x.pathname) === databaseName(y.pathname);
  } catch {
    return false;
  }
}
