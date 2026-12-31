import { randomUUID } from "node:crypto";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { finishRun } from "./finish-run";

const QUEUED_AT_MOST_MS = 60 * 60_000;

// Only for the holder of the queue's lock. A run that is still RUNNING then belongs to a worker that is gone: it is ended and never taken up again, because its last search may have been paid. So is one that waited
// for over an hour: nobody expects it to spend credits any more.
export async function endLostRuns(ctx: Ctx): Promise<number> {
  const db = getScopedDb(ctx);
  const lost = await db.screeningRun.findMany({
    where: { OR: [{ status: "RUNNING" }, { status: "QUEUED", createdAt: { lt: new Date(Date.now() - QUEUED_AT_MOST_MS) } }] },
    select: { id: true },
  });
  for (const { id } of lost) {
    const claimToken = randomUUID();
    await db.$transaction(async (tx) => {
      const { count } = await tx.screeningCheck.updateMany({ where: { runId: id, status: "NOT_RUN", submittedAt: { not: null } }, data: { status: "ERROR", errorCode: "INTERRUPTED", checkedAt: new Date() } });
      await tx.screeningRun.update({ where: { id }, data: { status: "RUNNING", claimToken, creditsUsed: { increment: count } } });
    });
    await finishRun(ctx, { id, claimToken }, "INTERRUPTED");
  }
  return lost.length;
}
