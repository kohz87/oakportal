import type { Ctx } from "@/lib/ctx/types";
import { isUniqueViolation } from "@/server/admin-identity/is-unique-violation";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import type { StepClaim } from "../../run/hold-step-claim";

// The one place an automation step starts a generation batch. The batch takes the step's own id, so a repeat of the step (after a crash
// that came after the batch was saved) meets a unique violation and makes nothing new. The batch and its documents are one transaction,
// so a failed start leaves nothing behind.
export async function startBatchOnce(
  ctx: Ctx,
  input: { batchId: string; claim: StepClaim; templateIds: string[]; companyId: string; masterValues: Record<string, string> },
): Promise<"made" | "existed"> {
  try {
    await startGenerationBatch(ctx, { templateIds: input.templateIds, companyIds: [input.companyId], masterValues: input.masterValues }, { batchId: input.batchId, claim: input.claim });
    return "made";
  } catch (err) {
    if (isUniqueViolation(err)) return "existed";
    throw err;
  }
}
