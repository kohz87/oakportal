import { createHash } from "node:crypto";
import { Client } from "pg";
import { assertOakportalDatabaseUrl } from "@/lib/db/assert-oakportal-db";
import { logger } from "@/lib/log/logger";

export type AdvisoryLockResult<T> = { ran: true; value: T } | { ran: false };

// The lock is session-level, so the try and the unlock must use the same connection. That connection is a dedicated pg client
// outside the pool (same checked host, port, database and user), so a long job does not take one of the pool's connections
// from page loads. If the connection drops, Postgres releases the lock and the job carries on unprotected; that is logged.
export async function withAdvisoryLock<T>(
  name: string,
  fn: () => Promise<T>,
): Promise<AdvisoryLockResult<T>> {
  const key = createHash("sha256").update(name).digest().readInt32BE(0);
  const client = new Client({ ...assertOakportalDatabaseUrl(process.env.DATABASE_URL), keepAlive: true });
  client.on("error", (err) => {
    logger.warn("The advisory lock connection failed; the lock is released", { lock: name, error: err.message });
  });
  await client.connect();
  try {
    const res = await client.query<{ locked: boolean }>("SELECT pg_try_advisory_lock($1::integer) AS locked", [key]);
    if (!res.rows[0]?.locked) return { ran: false };
    try {
      const value = await fn();
      return { ran: true, value };
    } finally {
      await client.query("SELECT pg_advisory_unlock($1::integer)", [key]).catch(() => undefined);
    }
  } finally {
    await client.end().catch(() => undefined);
  }
}
