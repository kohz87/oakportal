import type { Client } from "pg";

/**
 * The seed only writes into an empty fixture. It never truncates or deletes;
 * use create-fixture-db.ts --reset to start again.
 */
export async function assertFixtureEmpty(client: Client): Promise<void> {
  const res = await client.query<{ n: string }>('SELECT count(*)::text AS n FROM "tenants"');
  if (Number(res.rows[0].n) > 0) {
    throw new Error("oakcloud_fixture already has data; run create-fixture-db.ts --reset, then seed again");
  }
}
