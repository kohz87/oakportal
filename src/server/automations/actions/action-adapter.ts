import type { Ctx } from "@/lib/ctx/types";
import type { AutomationTriggerName } from "../automation-kinds";

// What an action step is given. ctx is the automation's system ctx (makeAutomationCtx), already inside the run scope.
export interface AutomationActionInput {
  ctx: Ctx;
  runId: string;
  automationId: string;
  // The member the automation acts for.
  ownerUserId: string | null;
  position: number;
  // The step's config as it was when the run was matched (read from the run snapshot, not the live step).
  config: unknown;
  subject: { id: string; trigger: AutomationTriggerName; formId: string | null };
  // Use this for every outside id, so a repeat of the step finds the same thing.
  effectKey: string;
  // The claim this try holds. A write made after slow work checks it, so a step closed or taken over meanwhile writes nothing.
  claim: { stepRunId: string; claimToken: string };
}

export interface AutomationActionOutput {
  outputKind: string;
  outputRef: string;
}

export type AutomationActionAdapter = (input: AutomationActionInput) => Promise<AutomationActionOutput>;
