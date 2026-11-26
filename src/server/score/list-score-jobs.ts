import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { ScoreTriggerKindName } from "@/lib/score/trigger-kinds";
import type { ScoreJobView } from "@/lib/score/score-job-view";
import { assertScorePerson } from "./assert-score-person";
import { readableJobResources } from "./readable-job-resources";
import { listScoreJobsSchema } from "./schemas";

// The latest Score jobs for a record (the "Score is working on" strip), newest first. Questions asked from Ask Score
// are shown only to the person who asked them. With no resource given, only jobs on records the person may read are returned.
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
    take: data.resource ? 10 : 50,
    select: {
      id: true, kind: true, resource: true, resourceId: true, status: true, jobId: true, queueId: true,
      question: true, createdAt: true,
    },
  });
  const readable = data.resource ? null : await readableJobResources(ctx, rows.map((row) => row.resource));
  const visible = (readable ? rows.filter((row) => readable.has(row.resource)) : rows).slice(0, 10);
  return visible.map((row) => ({
    ...row,
    kind: row.kind as ScoreTriggerKindName,
    status: row.status === "QUEUED" ? "QUEUED" : "SENT",
  }));
}
