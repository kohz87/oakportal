import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScoreTriggerKindName } from "@/lib/score/trigger-kinds";

const SHORT_CODE = /^[a-z_]{1,40}$/;

// Keeps when a trigger was last called and what came back (started, queued, or a short failure code). No payload, no
// secret, and nothing but a short lower-case code is stored: anything else becomes "unexpected".
export async function recordTriggerStatus(ctx: Ctx, kind: ScoreTriggerKindName, status: string): Promise<void> {
  await getScopedDb(ctx).scoreTrigger.updateMany({
    where: { kind },
    data: { lastCalledAt: new Date(), lastStatus: SHORT_CODE.test(status) ? status : "unexpected" },
  });
}
