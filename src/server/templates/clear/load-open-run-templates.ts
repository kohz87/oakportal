import type { ScopedTx } from "@/lib/db/scoped-types";
import { readRunDefinitionStep } from "@/server/automations/run/read-run-definition";
import { stepTemplateId } from "../switch/step-template-id";

// The template of each document that an automation run under way still has to make. A run keeps the steps it started with.
export async function loadOpenRunTemplates(tx: Pick<ScopedTx, "automationStepRun" | "automationRun">): Promise<{ runId: string; templateId: string }[]> {
  const open = await tx.automationStepRun.findMany({ where: { actionType: "PREPARE_DOCUMENT", status: { notIn: ["SUCCEEDED", "DISMISSED"] } }, select: { runId: true, position: true } });
  const runs = await tx.automationRun.findMany({ where: { id: { in: open.map((step) => step.runId) }, status: { in: ["RUNNING", "NEEDS_ATTENTION"] } }, select: { id: true, definition: true } });
  return open.flatMap(({ runId, position }) => {
    const templateId = stepTemplateId(readRunDefinitionStep(runs.find((run) => run.id === runId)?.definition, position)?.config);
    return templateId === null ? [] : [{ runId, templateId }];
  });
}
