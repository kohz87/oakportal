import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScoreTriggerKindName } from "@/lib/score/trigger-kinds";

// Keeps when a trigger was last called and what came back (started, queued, or a short failure code). No payload, no secret.
export async function recordTriggerStatus(ctx: Ctx, kind: ScoreTriggerKindName, status: string): Promise<void> {
  await getScopedDb(ctx).scoreTrigger.updateMany({
    where: { kind },
    data: { lastCalledAt: new Date(), lastStatus: status.slice(0, 80) },
  });
}
