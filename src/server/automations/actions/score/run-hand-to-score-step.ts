import { assertAutomationCtx } from "@/lib/ctx/assert-automation-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { loadScoreTrigger } from "@/server/score/load-score-trigger";
import { clientActToolsOn } from "@/server/mcp/client-act-tools-on";
import { handAutomationToScore, type AutomationHandOutcome } from "@/server/score/hand-automation-to-score";
import { recordAutomationScoreLink } from "@/server/score/record-automation-score-link";
import { idForEffect } from "../../run/id-for-effect";
import type { AutomationActionInput, AutomationActionOutput } from "../action-adapter";
import { clientActToolsText } from "./client-act-tools-text";
import { handToScoreConfigSchema } from "./hand-to-score-config-schema";
import { rethrowScoreFailure } from "./rethrow-score-failure";
import { resolveHandRecord } from "./resolve-hand-record";
import { scoreKindForWhat } from "./score-kind-for-what";

// HAND_TO_SCORE (DESIGN 3.9). Hands one record to Score under the automation's own ctx. The link id and the webhook id both come from the step's
// effect key, so a step that already has its link does nothing more. The trigger is checked before any record is read, so a switched-off trigger
// refuses the step with nothing sent. So does a switched-on tool that lets Score contact a client without approval. That is checked as the call is
// made: a tool switched on while Score is still working on the job is not stopped here.
export async function runHandToScoreStep(input: AutomationActionInput): Promise<AutomationActionOutput> {
  assertAutomationCtx(input.ctx);
  const parsed = handToScoreConfigSchema.safeParse(input.config ?? {});
  if (!parsed.success) throw new ValidationError("These settings are not valid. Edit the step and save it again.");
  const { ctx, claim, effectKey } = input;
  const config = parsed.data;
  const linkId = idForEffect(effectKey, "scoreJobLink");
  const made = await getScopedDb(ctx).scoreJobLink.findFirst({ where: { id: linkId }, select: { id: true } });
  if (made) return { outputKind: "scoreJobLink", outputRef: made.id };

  const kind = scoreKindForWhat(config.what);
  if (!kind) throw new ValidationError("Choose what to hand to Score, then try again.");
  await loadScoreTrigger(ctx, kind);
  const actTools = await clientActToolsOn(ctx);
  if (actTools.length > 0) throw new ValidationError(clientActToolsText(actTools));
  const resourceId = await resolveHandRecord(ctx, { config, kind, subject: input.subject, runId: input.runId, position: input.position, effectKey, claim });

  let outcome: AutomationHandOutcome;
  try {
    outcome = await handAutomationToScore(ctx, { kind, resourceId, effectKey, instruction: config.instruction });
  } catch (err) {
    rethrowScoreFailure(err);
  }
  const id = await recordAutomationScoreLink(ctx, { claim, effectKey, kind, resourceId, outcome });
  return { outputKind: "scoreJobLink", outputRef: id };
}
