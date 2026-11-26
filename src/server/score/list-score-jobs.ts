import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { ScoreTriggerKindName } from "@/lib/score/trigger-kinds";
import type { ScoreJobView } from "@/lib/score/score-job-view";
import { assertScorePerson } from "./assert-score-person";
import { listScoreJobsSchema } from "./schemas";

// The latest Score jobs for a record (the "Score is working on" strip), newest first. Questions asked from Ask Score
// are shown only to the person who asked them.
export async function listScoreJobs(ctx: Ctx, input: unknown = {}): Promise<ScoreJobView[]> {
  const data = parseOrThrow(listScoreJobsSchema, input);
  const userId = assertScorePerson(ctx);
  if (data.resource && data.resource !== "ask") await requirePermission(ctx, data.resource, "read");
  const rows = await getScopedDb(ctx).scoreJobLink.findMany({
    where: {
      ...(data.resource ? { resource: data.resource } : {}),
      ...(data.resourceId ? { resourceId: data.resourceId } : {}),
      OR: [{ kind: { not: "ASK_SCORE" } }, { createdById: userId }],
    },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      id: true, kind: true, resource: true, resourceId: true, status: true, jobId: true, queueId: true,
      question: true, createdAt: true,
    },
  });
  return rows.map((row) => ({
    ...row,
    kind: row.kind as ScoreTriggerKindName,
    status: row.status === "QUEUED" ? "QUEUED" : "SENT",
  }));
}
