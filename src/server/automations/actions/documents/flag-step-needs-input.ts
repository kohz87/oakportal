import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { holdStepClaim, type StepClaim } from "../../run/hold-step-claim";

// Marks the step as waiting for a company or another template, under its claim, before the step is sent to Needs attention. The run detail then offers the choice.
// markStepNeedsAttention does not touch this column, so the mark stays.
export async function flagStepNeedsInput(ctx: Ctx, claim: StepClaim, needsInput: "company" | "template"): Promise<void> {
  await getScopedDb(ctx).$transaction(async (tx) => {
    await holdStepClaim(tx, claim);
    await tx.automationStepRun.updateMany({
      where: { id: claim.stepRunId, claimToken: claim.claimToken, status: "PROCESSING" },
      data: { needsInput },
    });
  });
}
