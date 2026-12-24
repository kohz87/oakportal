import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { ScoreTriggerKindName } from "@/lib/score/trigger-kinds";
import type { ScoreJobView } from "@/lib/score/score-job-view";
import { askScoreRowNotSent } from "@/lib/score/ask-score-row-not-sent";
import { assertScorePerson } from "./assert-score-person";
import { readableJobResources } from "./readable-job-resources";
import { listScoreJobsSchema } from "./schemas";

// The latest Score jobs for a record or for all of them, newest first, at most 50: more than a "With Score" strip shows, because the
// ended ones are only known once Score is asked (loadOpenScoreJobs). Questions asked from Ask Score
// are shown only to the person who asked them (with openOnly, only those still unanswered and not cleared). With no resource given, only jobs on records the person may read are returned.
export async function listScoreJobs(ctx: Ctx, input: unknown = {}): Promise<ScoreJobView[]> {
  const data = parseOrThrow(listScoreJobsSchema, input);
  const userId = assertScorePerson(ctx);
  if (data.resource && data.resource !== "ask") await requirePermission(ctx, data.resource, "read");
  const rows = await getScopedDb(ctx).scoreJobLink.findMany({
    where: {
      ...(data.resource ? { resource: data.resource } : {}),
      ...(data.resourceId ? { resourceId: data.resourceId } : {}),
      OR: [{ kind: { not: "ASK_SCORE" } }, { createdById: userId, ...(data.openOnly ? { answer: null, hiddenAt: null } : {}) }],
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true, kind: true, resource: true, resourceId: true, status: true, jobId: true, queueId: true,
      question: true, createdAt: true, pageContext: true, answeredAt: true,
    },
  });
  const readable = data.resource ? null : await readableJobResources(ctx, rows.map((row) => row.resource));
  // A question that never reached Score is not with Score.
  const now = new Date();
  const sent = rows.filter((row) => !(row.kind === "ASK_SCORE" && askScoreRowNotSent({ answer: null, pageContext: row.pageContext, createdAt: row.createdAt }, now)));
  const visible = readable ? sent.filter((row) => readable.has(row.resource)) : sent;
  return visible.map((row) => ({
    id: row.id,
    resource: row.resource,
    resourceId: row.resourceId,
    jobId: row.jobId,
    queueId: row.queueId,
    question: row.question,
    createdAt: row.createdAt,
    answered: row.answeredAt !== null,
    kind: row.kind as ScoreTriggerKindName,
    status: row.status === "QUEUED" ? "QUEUED" : "SENT",
  }));
}
