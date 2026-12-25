import { db } from "@/lib/db/client";

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

// Resolves once another connection waits for a lock this open transaction holds. Fails after 4 seconds.
export async function waitForLock(tx: Tx): Promise<void> {
  const [me] = await tx.$queryRaw<{ pid: number }[]>`SELECT pg_backend_pid() AS pid`;
  for (let tries = 0; tries < 80; tries += 1) {
    const [row] = await db.$queryRaw<{ waiting: number }[]>`
      SELECT count(*)::int AS waiting FROM pg_stat_activity WHERE datname = current_database() AND ${me!.pid}::int = ANY(pg_blocking_pids(pid))`;
    if ((row?.waiting ?? 0) > 0) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error("Nobody waits for this transaction.");
}
