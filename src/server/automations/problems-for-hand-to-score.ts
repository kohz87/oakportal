import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { assertNoSensitiveText } from "@/lib/score/assert-no-sensitive-text";
import { SCORE_TRIGGER_LABELS } from "@/lib/score/trigger-kinds";
import { clientActToolsOn } from "@/server/mcp/client-act-tools-on";
import { clientActToolsText } from "./actions/score/client-act-tools-text";
import { handToScoreConfigSchema } from "./actions/score/hand-to-score-config-schema";
import { scoreKindForWhat } from "./actions/score/score-kind-for-what";
import { taskStepNumberOfWhat } from "./actions/score/task-step-number-of-what";
import type { AutomationActionName, AutomationTriggerName } from "./automation-kinds";

const PROPOSAL_STEPS: readonly AutomationActionName[] = ["UPDATE_RECORDS_FROM_RESPONSE", "PROPOSE_COMPANY_UPDATE"];

// Why a "Hand to Score" step cannot be turned on yet, in plain words (none when it can). Checked at turn-on: the settings are valid, the instruction
// holds no ID number or secret, the choice fits the trigger, an earlier step makes the record it names, the Score trigger for it is on,
// and no tool that lets Score contact a client without approval is on.
// steps are the automation's steps in order; position is this step's place among them (0-based, as stored).
export async function problemsForHandToScore(
  ctx: Ctx,
  input: { trigger: AutomationTriggerName; config: unknown; position: number; steps: { actionType: AutomationActionName; config: unknown }[] },
): Promise<string[]> {
  const parsed = handToScoreConfigSchema.safeParse(input.config ?? {});
  if (!parsed.success) return ["The Score step is not complete. Choose what to hand to Score, and say what Score should do."];
  const { what, instruction } = parsed.data;
  const earlier = input.steps.slice(0, input.position);
  const problems: string[] = [];
  try {
    assertNoSensitiveText(instruction);
  } catch {
    problems.push("The instruction for Score would show an ID number or a secret. Change it.");
  }
  if (what === "finalised_vault_copy" && input.trigger !== "DOCUMENT_FINALISED") {
    problems.push("Only a finalised document has a vault copy to hand to Score. Choose another, or use the document-finalised trigger.");
  }
  const stepNumber = taskStepNumberOfWhat(what);
  if (stepNumber !== null && earlier[stepNumber - 1]?.actionType !== "START_TASK") {
    problems.push("The task to hand to Score must come from an earlier Start a task step. Choose another step.");
  }
  if (what === "intake_item" && input.trigger !== "FORM_SUBMITTED" && !earlier.some((step) => PROPOSAL_STEPS.includes(step.actionType))) {
    problems.push("An intake item needs a response, or an earlier step that makes one (Update records from the response, or Suggest company changes).");
  }
  const kind = scoreKindForWhat(what);
  if (kind) {
    const trigger = await getScopedDb(ctx).scoreTrigger.findFirst({ where: { kind }, select: { enabled: true } });
    if (!trigger || !trigger.enabled) {
      problems.push(SCORE_TRIGGER_LABELS[kind] + " is not switched on for Score. Switch it on in Setup › MCP and agents, then try again.");
    }
  }
  const actTools = await clientActToolsOn(ctx);
  if (actTools.length > 0) problems.push(clientActToolsText(actTools));
  return problems;
}
