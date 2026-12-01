import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { TriggerOutcome } from "@/lib/score/parse-trigger-response";
import { assertScorePerson } from "./assert-score-person";

export type AskScorePageContext = {
  path: string;
  title: string;
  companyId: string | null;
  /** When the latest send started (ISO time). Kept once Score has taken the question. */
  sendingAt: string;
};

export interface AskScoreDeliveryUpdate {
  /** The pageContext the row was saved with; the delivery mark is written into a copy of it. */
  pageContext: AskScorePageContext;
  delivery: "sending" | "failed" | null;
  /** A short plain-English reason, kept with a "failed" mark. */
  reason?: string;
  /** What Score answered, when it took the question. A repeat that Score skipped has no job id and keeps the one already saved. */
  outcome?: Exclude<TriggerOutcome, { kind: "failed" }>;
}

// Updates where one of the person's own questions is on its way to Score. A row Score has taken loses its mark.
export async function markAskScoreDelivery(ctx: Ctx, id: string, update: AskScoreDeliveryUpdate): Promise<void> {
  const userId = assertScorePerson(ctx);
  const outcome = update.outcome;
  await getScopedDb(ctx).scoreJobLink.updateMany({
    where: { id, kind: "ASK_SCORE", createdById: userId },
    data: {
      pageContext: update.delivery
        ? { ...update.pageContext, delivery: update.delivery, ...(update.reason ? { reason: update.reason.slice(0, 200) } : {}) }
        : update.pageContext,
      ...(outcome?.kind === "queued" ? { status: "QUEUED" as const, queueId: outcome.queueId } : {}),
      ...(outcome?.kind === "started" ? { status: "SENT" as const, ...(outcome.jobId ? { jobId: outcome.jobId } : {}) } : {}),
    },
  });
}
