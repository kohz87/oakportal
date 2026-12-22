import { auditActorType } from "@/lib/audit/audit-actor-type";
import { currentAutomationRunId } from "@/lib/automations/current-automation-run";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import type { AutomationTriggerName } from "../automation-kinds";
import { countListeningAutomations } from "./count-listening-automations";

const MAX_ACTOR_NAME = 200;

// Writes one event row for a trigger, inside the trigger's own transaction. Writes nothing when no enabled automation listens, so with
// automations off the public surface adds no row. A duplicate key adds nothing (skipDuplicates), so a retry or a second completion is harmless.
// originRunId comes from the automation run scope, not the ctx: an event written while a step runs is never matched.
// Returns "none" when nothing listens, "written" for a new row and "duplicate" when the key was already there.
export async function emitAutomationEvent(
  tx: ScopedTx,
  ctx: Ctx,
  input: { trigger: AutomationTriggerName; eventKey: string; subjectId: string; formId?: string },
): Promise<"none" | "written" | "duplicate"> {
  const listening = await countListeningAutomations(tx, ctx.workspaceId, input.trigger, input.formId);
  if (listening === 0) return "none";
  const { count } = await tx.automationEvent.createMany({
    data: [
      {
        workspaceId: ctx.workspaceId,
        trigger: input.trigger,
        eventKey: input.eventKey,
        subjectId: input.subjectId,
        formId: input.formId ?? null,
        originRunId: currentAutomationRunId(),
        actorType: auditActorType(ctx.actor),
        actorName: (ctx.actorName ?? ctx.actor).slice(0, MAX_ACTOR_NAME),
      },
    ],
    skipDuplicates: true,
  });
  return count === 0 ? "duplicate" : "written";
}
