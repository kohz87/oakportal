import type { Prisma } from "@/generated/prisma/client";
import { purgeAddCount } from "./purge-add-count";
import { purgeStepSql } from "./purge-step-sql";
import type { PurgeCounts, PurgeStep } from "./purge-types";

// Real run, inside the caller's transaction: every step in order. One failure aborts the whole transaction, so nothing is
// left half-deleted. Counts come from the database's own row counts.
export async function purgeRunSteps(tx: Prisma.TransactionClient, steps: PurgeStep[], workspaceId: string, userIds: string[]): Promise<PurgeCounts> {
  const counts: PurgeCounts = { deleted: [], cleared: 0 };
  for (const step of steps) {
    if (step.param === "users" && userIds.length === 0) continue;
    const n = await tx.$executeRawUnsafe(purgeStepSql(step, "run"), step.param === "users" ? userIds : workspaceId);
    purgeAddCount(counts, step, n);
  }
  return counts;
}
