import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { writeAudit } from "@/lib/audit/write-audit";
import type { ScoreTriggerKindName } from "@/lib/score/trigger-kinds";
import type { Prisma } from "@/generated/prisma/client";

export interface ScoreHandoffInput {
  kind: ScoreTriggerKindName;
  resource: string;
  resourceId: string | null;
  started: { jobId: string | null } | null;
  queued: { queueId: string } | null;
  question?: string;
  pageContext?: Prisma.InputJsonValue;
  auditAction: "HANDED_TO_SCORE" | "ASKED_SCORE";
  summary: string;
}

// Writes the job link and its audit row in one transaction. The audit row carries channel "score".
export async function recordScoreHandoff(ctx: Ctx, input: ScoreHandoffInput): Promise<void> {
  const scoreCtx: Ctx = { ...ctx, channel: "score" };
  await getScopedDb(ctx).$transaction(async (tx) => {
    const link = await tx.scoreJobLink.create({
      data: {
        workspaceId: ctx.workspaceId,
        kind: input.kind,
        resource: input.resource,
        resourceId: input.resourceId,
        jobId: input.started?.jobId ?? null,
        queueId: input.queued?.queueId ?? null,
        status: input.queued ? "QUEUED" : "SENT",
        createdById: ctx.userId ?? "",
        question: input.question ?? null,
        pageContext: input.pageContext,
      },
    });
    await writeAudit(tx, scoreCtx, {
      action: input.auditAction,
      resource: input.resource,
      resourceId: input.resourceId ?? undefined,
      summary: input.summary,
      after: { jobLinkId: link.id, kind: input.kind, jobId: link.jobId, queueId: link.queueId },
    });
  });
}
