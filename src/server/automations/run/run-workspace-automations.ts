import type { Ctx } from "@/lib/ctx/types";
import { checkLoopGuard } from "../actions/check-loop-guard";
import { RUN_BUDGET_MS, RUN_PASSES, STEP_BATCH_SIZE } from "./automation-run-constants";
import { claimAutomationEvents } from "./claim-automation-events";
import { claimStepRuns } from "./claim-step-runs";
import { classifyStepError } from "./classify-step-error";
import { matchAutomationEvent } from "./match-automation-event";
import { recordEventFailure } from "./record-event-failure";
import { recordStepFailure } from "./record-step-failure";
import { releaseStep } from "./release-step";
import { runClaimedStep } from "./run-claimed-step";
import type { StepOutcome } from "./step-outcome";

export interface WorkspaceAutomationCounts {
  matched: number;
  ran: number;
  failed: number;
  needsAttention: number;
}

// One pass for one workspace: match the due events into runs, then run the due steps (a few passes, so a short chain finishes in one minute).
// A failure matching one event is recorded on that event; the rest carry on.
// Events are always matched. Past the deadline each workspace still runs one step, so a slow provider in one workspace cannot keep
// another from ever running; the other claimed steps are given back untouched.
export async function runWorkspaceAutomations(ctx: Ctx, now: Date = new Date(), deadline: number = Date.now() + RUN_BUDGET_MS): Promise<WorkspaceAutomationCounts> {
  checkLoopGuard();
  const counts: WorkspaceAutomationCounts = { matched: 0, ran: 0, failed: 0, needsAttention: 0 };
  for (const event of await claimAutomationEvents(ctx, now)) {
    try {
      if ((await matchAutomationEvent(ctx, event, now)) === "matched") counts.matched += 1;
    } catch {
      // If even that write fails, the event's lease runs out and it is taken again.
      await recordEventFailure(ctx, event, now).catch(() => undefined);
    }
  }
  let tried = 0;
  const timeUsedUp = () => tried > 0 && Date.now() >= deadline;
  for (let pass = 0; pass < RUN_PASSES && !timeUsedUp(); pass += 1) {
    const steps = await claimStepRuns(ctx, now, Date.now() >= deadline ? 1 : STEP_BATCH_SIZE);
    if (steps.length === 0) break;
    for (const step of steps) {
      if (timeUsedUp()) {
        // A failure to give it back is harmless: its lease runs out and it is taken again.
        if (step.claimToken) await releaseStep(ctx, step, step.claimToken, now).catch(() => undefined);
        continue;
      }
      tried += 1;
      let outcome: StepOutcome;
      try {
        outcome = await runClaimedStep(ctx, step, now);
      } catch (err) {
        // Something broke outside the action itself. Record it on this step and carry on with the others, which are already claimed.
        // If even that write fails, the step's lease runs out and it is taken again.
        const held = { id: step.id, runId: step.runId, claimToken: step.claimToken, attempts: step.attempts };
        outcome = step.claimToken ? await recordStepFailure(ctx, held, step.claimToken, classifyStepError(err), now).catch(() => "retry" as const) : "lost";
      }
      if (outcome === "succeeded") counts.ran += 1;
      else if (outcome === "retry") counts.failed += 1;
      else if (outcome === "attention") {
        counts.failed += 1;
        counts.needsAttention += 1;
      }
    }
  }
  return counts;
}
