import { db } from "@/lib/db/client";

// Takes one slot of a per-key allowance, atomically: an advisory lock per key makes the count and the insert one step, so
// parallel calls cannot all pass at the limit. False (and nothing recorded) when the window is already full.
export async function consumeRateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"rate:" + key}))`;
    const used = await tx.authAttempt.count({ where: { key, at: { gte: new Date(Date.now() - windowMs) } } });
    if (used >= limit) return false;
    await tx.authAttempt.create({ data: { key } });
    return true;
  });
}
