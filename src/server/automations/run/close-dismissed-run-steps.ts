import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// A dismissed run takes no more steps (DECISIONS 18). A step a worker held when it was dismissed is left alone; once that worker
// has let go (it failed, or its lease ran out) the step is closed here, so none stays open. A step that finished is left as it ended.
export async function closeDismissedRunSteps(ctx: Ctx, now: Date): Promise<void> {
  const scoped = getScopedDb(ctx);
  // Only the open steps of dismissed runs are read, a batch at a time (the job runs every minute).
  const open = await scoped.automationStepRun.findMany({
    where: {
      run: { status: "DISMISSED" },
      OR: [{ status: { in: ["PENDING", "FAILED_RETRYABLE", "NEEDS_ATTENTION"] } }, { status: "PROCESSING", leaseExpiresAt: { lt: now } }],
    },
    select: { id: true },
    take: 200,
  });
  if (open.length === 0) return;
  await scoped.automationStepRun.updateMany({
    where: { id: { in: open.map((step) => step.id) }, OR: [{ status: { not: "PROCESSING" } }, { leaseExpiresAt: { lt: now } }], status: { notIn: ["SUCCEEDED", "DISMISSED"] } },
    data: { status: "DISMISSED", finishedAt: now, claimToken: null, leaseExpiresAt: null },
  });
}
