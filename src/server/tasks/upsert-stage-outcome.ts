import type { ScopedTx } from "@/server/pipelines/scoped-tx";
import type { NormalizedOutcome } from "./stage-outcome-rules";

// Stores the one outcome of a stage. A stage that completes again replaces its outcome.
export async function upsertStageOutcome(tx: ScopedTx, workspaceId: string, taskStageId: string, outcome: NormalizedOutcome) {
  const data = {
    type: outcome.type,
    companyId: outcome.companyId,
    generatedDocumentId: outcome.generatedDocumentId,
    esigningEnvelopeId: outcome.esigningEnvelopeId,
  };
  await tx.taskStageOutcome.upsert({
    where: { taskStageId },
    create: { workspaceId, taskStageId, ...data },
    update: data,
  });
}
