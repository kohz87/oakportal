import { Pool } from "pg";
import { assertOakportalDatabaseUrl } from "@/lib/db/assert-oakportal-db";

// Microsoft sign-in reads the connectors of every workspace, so two test files that each switch it on would see each other's connectors
// (a "mismatch") when vitest runs them side by side. A file that switches sign-in on takes this lock in beforeAll and gives it back in afterAll,
// so such files run one after the other. It is a Postgres advisory lock on a connection of its own, and goes with it if the process dies.
const SIGN_IN_TEST_LOCK = 7_090_501;

export async function holdSignInLock(): Promise<() => Promise<void>> {
  const pool = new Pool({ ...assertOakportalDatabaseUrl(process.env.DATABASE_URL ?? ""), max: 1 });
  const client = await pool.connect();
  await client.query("select pg_advisory_lock($1)", [SIGN_IN_TEST_LOCK]);
  return async () => {
    await client.query("select pg_advisory_unlock($1)", [SIGN_IN_TEST_LOCK]);
    client.release();
    await pool.end();
  };
}
