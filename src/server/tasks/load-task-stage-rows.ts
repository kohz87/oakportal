import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readStoredConfig } from "@/server/pipelines/read-stored-config";
import { isStageClaim } from "./stages/is-stage-claim";

// Stages of one task in order, each with its checklist and outcome.
export async function loadTaskStageRows(ctx: Ctx, taskId: string) {
  const scoped = getScopedDb(ctx);
  const stages = await scoped.taskStage.findMany({
    where: { taskId },
    orderBy: { position: "asc" },
    select: {
      id: true,
      name: true,
      description: true,
      position: true,
      actionType: true,
      icon: true,
      isRequired: true,
      status: true,
      notes: true,
      skipReason: true,
      startedAt: true,
      completedAt: true,
      assigneeId: true,
      linkedRecordId: true,
      decision: true,
      decidedByName: true,
      decidedAt: true,
      decisionNote: true,
      actionConfig: true,
    },
  });
  const ids = stages.map((stage) => stage.id);
  const [items, outcomes] = await Promise.all([
    ids.length === 0 ? [] : scoped.taskStageChecklistItem.findMany({
      where: { taskStageId: { in: ids } },
      orderBy: { position: "asc" },
      select: { id: true, taskStageId: true, label: true, position: true, isCompleted: true, completedAt: true },
    }),
    ids.length === 0 ? [] : scoped.taskStageOutcome.findMany({
      where: { taskStageId: { in: ids } },
      select: { id: true, taskStageId: true, type: true, companyId: true, generatedDocumentId: true, esigningEnvelopeId: true },
    }),
  ]);
  return stages.map(({ actionConfig, ...stage }) => {
    const outcome = outcomes.find((row) => row.taskStageId === stage.id) ?? null;
    return {
      ...stage,
      // A claim marker (a click is still starting the action) is not a record yet.
      linkedRecordId: isStageClaim(stage.linkedRecordId) ? null : stage.linkedRecordId,
      // A Wait until stage that follows the task's due date (the card says so when the task has none).
      waitsOnDueDate: stage.actionType === "WAIT_UNTIL" && readStoredConfig(actionConfig).mode === "DUE_DATE",
      checklistItems: items
        .filter((item) => item.taskStageId === stage.id)
        .map((item) => ({ id: item.id, label: item.label, position: item.position, isCompleted: item.isCompleted, completedAt: item.completedAt })),
      outcome: outcome
        ? { id: outcome.id, type: outcome.type, companyId: outcome.companyId, generatedDocumentId: outcome.generatedDocumentId, esigningEnvelopeId: outcome.esigningEnvelopeId }
        : null,
    };
  });
}
