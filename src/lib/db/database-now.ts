import type { ScopedTx } from "./scoped-types";

// The time now by the database clock, as UTC. Step leases are set, renewed and checked by this one clock, so an app server whose clock
// is out cannot make a lease look live to one reader and over to another. clock_timestamp is the time now, not when the transaction began.
export async function databaseNow(tx: Pick<ScopedTx, "$queryRaw">): Promise<Date> {
  // The columns hold UTC without a zone.
  const [clock] = await tx.$queryRaw<{ now: Date }[]>`SELECT clock_timestamp() AT TIME ZONE 'UTC' AS "now"`;
  return clock!.now;
}
