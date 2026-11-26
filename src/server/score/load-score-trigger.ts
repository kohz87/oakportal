import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { SCORE_TRIGGER_LABELS, type ScoreTriggerKindName } from "@/lib/score/trigger-kinds";

// The saved trigger of one kind in this workspace. Refuses when it is not set up or switched off.
export async function loadScoreTrigger(ctx: Ctx, kind: ScoreTriggerKindName) {
  const trigger = await getScopedDb(ctx).scoreTrigger.findFirst({ where: { kind } });
  if (!trigger || !trigger.enabled) {
    throw new ValidationError(
      SCORE_TRIGGER_LABELS[kind] + " is not switched on for Score. Set it up in Setup › MCP.",
    );
  }
  return trigger;
}
