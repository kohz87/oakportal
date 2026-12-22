import type { Ctx } from "@/lib/ctx/types";
import { databaseNow } from "@/lib/db/database-now";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { AUTOMATION_LEASE_MS } from "../../run/automation-run-constants";
import type { AiReviewWrite } from "./merge-ai-review";
import type { AutomationActionInput } from "../action-adapter";
import { writeAiReviewInTx, type AiReviewOrigin } from "./write-ai-review-in-tx";

// Stores a finished review on the response in one transaction (see writeAiReviewInTx). No AI call happens here.
// With a claim, nothing is written unless that try still holds its step (a restore may have closed it while the AI answered).
export async function writeAiReview(ctx: Ctx, submissionId: string, write: AiReviewWrite, origin: AiReviewOrigin, claim?: AutomationActionInput["claim"]): Promise<void> {
  const scoped = getScopedDb(ctx);
  await scoped.$transaction(async (tx) => {
    if (claim) {
      // The update takes the step's row lock, so the claim cannot be taken away before this transaction ends.
      const held = await tx.automationStepRun.updateMany({
        where: { id: claim.stepRunId, claimToken: claim.claimToken, status: "PROCESSING" },
        data: { leaseExpiresAt: new Date((await databaseNow(tx)).getTime() + AUTOMATION_LEASE_MS) },
      });
      if (held.count !== 1) throw new ConflictError("This step is no longer held, so the review was not written.");
    }
    await writeAiReviewInTx(tx, ctx, submissionId, write, origin);
  });
}
