import type { PrismaClient } from "@/generated/prisma/client";
import { purgeAddCount } from "./purge-add-count";
import { purgeStepSql } from "./purge-step-sql";
import type { PurgeCounts, PurgeStep } from "./purge-types";

// Dry run: counts what each step would touch, in the same order and with the same conditions as the real run. Writes nothing.
export async function purgeCountSteps(db: PrismaClient, steps: PurgeStep[], workspaceId: string, userIds: string[]): Promise<PurgeCounts> {
  const counts: PurgeCounts = { deleted: [], cleared: 0 };
  for (const step of steps) {
    if (step.param === "users" && userIds.length === 0) continue;
    const rows = await db.$queryRawUnsafe<{ n: number }[]>(purgeStepSql(step, "count"), step.param === "users" ? userIds : workspaceId);
    purgeAddCount(counts, step, rows[0]?.n ?? 0);
  }
  return counts;
}
