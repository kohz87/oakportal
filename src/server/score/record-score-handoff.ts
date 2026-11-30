import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { writeAudit } from "@/lib/audit/write-audit";
import type { ScoreTriggerKindName } from "@/lib/score/trigger-kinds";
import type { Prisma } from "@/generated/prisma/client";

export interface ScoreHandoffInput {
  /** A pre-generated row id, when the id had to go out in the trigger body before the row existed (Ask Score). A row with this id already there is reused, not written twice. */
  id?: string;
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

// Writes the job link and its audit row in one transaction. The audit row carries channel "score". A row that already has
// the given id is the same question sent again (a retry, a second tab): it is kept as it is and no second audit row is written.
export async function recordScoreHandoff(ctx: Ctx, input: ScoreHandoffInput): Promise<void> {
  const scoreCtx: Ctx = { ...ctx, channel: "score" };
  try {
    await getScopedDb(ctx).$transaction(async (tx) => {
      if (input.id && (await tx.scoreJobLink.findFirst({ where: { id: input.id }, select: { id: true } }))) return;
      const link = await tx.scoreJobLink.create({
        data: {
          ...(input.id ? { id: input.id } : {}),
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
  } catch (err) {
    // Two tabs can both pass the lookup; the unique id lets one win, and the loser is the same question already recorded.
    if (!(input.id && (err as { code?: string } | null)?.code === "P2002")) throw err;
  }
}
