import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isPastJobHours } from "./is-past-job-hours";
import type { ScoreTarget } from "./score-target-of-item";
import type { ScoreLinkFact } from "./score-work-types";

// The last job Score was given for exactly this record, when that is more than 24 hours ago. Null when there is none, or when the last one
// is younger: that one was read with the page (loadScoreWork), so where Score is offered again it was already answered.
export async function findOlderScoreJob(ctx: Ctx, target: ScoreTarget, now: Date): Promise<ScoreLinkFact | null> {
  const last = await getScopedDb(ctx).scoreJobLink.findFirst({
    where: { kind: target.kind, resource: target.resource, resourceId: target.resourceId },
    orderBy: { createdAt: "desc" },
    select: { id: true, jobId: true, queueId: true, kind: true, resource: true, resourceId: true, createdAt: true },
  });
  return last && isPastJobHours(last.createdAt, now) ? last : null;
}
